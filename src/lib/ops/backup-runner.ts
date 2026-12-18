/**
 * Database backup and restore verification.
 *
 * - `runBackup`: pg_dump custom-format archive + SHA-256 manifest + retention
 *   + optional off-site-free local storage, recorded in `ops_backup_runs`.
 * - `restoreAndVerify`: restores the archive into a throw-away database on the
 *   same server (or RESTORE_TEST_DATABASE_URL, a dedicated empty test DB),
 *   compares table count and critical row counts with the manifest, then drops
 *   the throw-away database.
 *
 * No app-only dependency here: scripts/ops/* and the in-app scheduler both
 * import this module. PostgreSQL client tools (pg_dump / pg_restore) must be
 * installed (the Docker image installs postgresql18-client); PG_DUMP_BIN and
 * PG_RESTORE_BIN override their paths.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { chmod, mkdir, open, readdir, readFile, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Client, type ClientConfig } from "pg";
import type { BackupResult, RestoreVerification } from "./contract";
import { backupDir, backupRetentionDays, backupVerify } from "./config";
import { redactSensitive, truncateText } from "./redact";

export const BACKUP_FILE_RE = /^icekey-\d{8}-\d{6}\.dump$/;
const CRITICAL_TABLES = [
  "organizations",
  "users",
  "people",
  "companies",
  "crm_records",
  "outreach_mailbox_queue",
  "outreach_emails",
  "crm_jobs",
  "grid_jobs",
  "scheduled_job_runs",
] as const;

export type BackupManifest = {
  version: 1;
  createdAt: string;
  filename: string;
  sizeBytes: number;
  sha256: string;
  database: string;
  serverVersion: string;
  pgDumpVersion: string;
  tableCount: number;
  rowCounts: Record<string, number>;
};

type DbConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  sslMode: string;
};

type ToolEnv = NodeJS.ProcessEnv;

function parseDatabaseUrl(raw: string): DbConfig {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("DATABASE_URL n'est pas une URL PostgreSQL valide");
  }
  if (!/^postgres(?:ql)?:$/.test(url.protocol)) {
    throw new Error("DATABASE_URL doit commencer par postgres:// ou postgresql://");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database) throw new Error("DATABASE_URL ne contient pas de nom de base");
  const sslDisabled = process.env.DATABASE_SSL === "disable";
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    sslMode: sslDisabled ? "disable" : url.searchParams.get("sslmode") || "require",
  };
}

function sourceConfig(): DbConfig {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set — check .env.local");
  return parseDatabaseUrl(raw);
}

function clientConfig(config: DbConfig, database = config.database): ClientConfig {
  return {
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password || undefined,
    database,
    ssl: config.sslMode === "disable" ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
    application_name: "icekey-ops",
  };
}

function toolEnv(config: DbConfig, database = config.database): ToolEnv {
  const env: ToolEnv = {
    ...process.env,
    PGHOST: config.host,
    PGPORT: String(config.port),
    PGUSER: config.user,
    PGDATABASE: database,
    PGSSLMODE: config.sslMode,
    PGCONNECT_TIMEOUT: "15",
    PGAPPNAME: "icekey-ops",
  };
  if (config.password) env.PGPASSWORD = config.password;
  else delete env.PGPASSWORD;
  return env;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function runTool(bin: string, args: string[], env: ToolEnv, timeoutMs: number): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(bin, args, { env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    timer.unref?.();
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      if (stdout.length < 20_000) stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      if (stderr.length < 20_000) stderr += chunk;
    });
    child.on("error", (error: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      if (error.code === "ENOENT") {
        reject(
          new Error(
            `${bin} est introuvable. Installez postgresql18-client (présent dans l'image Docker) ou définissez ${bin === "pg_restore" ? "PG_RESTORE_BIN" : "PG_DUMP_BIN"}.`,
          ),
        );
      } else {
        reject(new Error(`${bin} n'a pas pu démarrer : ${error.message}`));
      }
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`${bin} a dépassé le délai de ${Math.round(timeoutMs / 1000)} s`));
      } else if (code === 0) {
        resolvePromise({ stdout: stdout.trim(), stderr: stderr.trim() });
      } else {
        const detail = truncateText(redactSensitive(stderr.trim() || stdout.trim() || "sans sortie"), 1500);
        reject(new Error(`${bin} a échoué (code ${code}) : ${detail}`));
      }
    });
  });
}

async function sha256File(path: string): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(/*turbopackIgnore: true*/ path);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolvePromise(hash.digest("hex")));
  });
}

function isMissingTable(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined, depth = 0; e && depth < 5; e = e.cause as typeof e, depth++) {
    if (e.code === "42P01") return true;
  }
  return false;
}

async function inspectSource(client: Client): Promise<{
  database: string;
  serverVersion: string;
  tableCount: number;
  rowCounts: Record<string, number>;
}> {
  const config = sourceConfig();
  const [{ version }] = (await client.query("select version() as version")).rows as { version: string }[];
  const [{ n }] = (
    await client.query(
      `select count(*)::int as n from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
       where ns.nspname = 'public' and c.relkind in ('r', 'p')`,
    )
  ).rows as { n: number }[];
  const rowCounts: Record<string, number> = {};
  for (const table of CRITICAL_TABLES) {
    const exists = (await client.query("select to_regclass($1) is not null as present", [`public.${table}`])).rows[0] as { present: boolean };
    if (!exists.present) continue;
    const counted = (await client.query(`select count(*)::bigint as n from "${table}"`)).rows[0] as { n: string };
    rowCounts[table] = Number(counted.n);
  }
  return { database: config.database, serverVersion: String(version).slice(0, 120), tableCount: Number(n), rowCounts };
}

async function recordRunStart(triggeredBy: string): Promise<string | null> {
  const client = new Client(clientConfig(sourceConfig()));
  await client.connect();
  try {
    const result = await client.query(
      "insert into ops_backup_runs (triggered_by, status) values ($1, 'running') returning id",
      [triggeredBy.slice(0, 40)],
    );
    return String(result.rows[0].id);
  } catch (error) {
    if (isMissingTable(error)) {
      console.warn("[ops/backup] table ops_backup_runs absente : le résultat ne sera pas journalisé (bun run ops:migrate).");
      return null;
    }
    throw error;
  } finally {
    await client.end().catch(() => {});
  }
}

async function recordRunFinish(input: {
  runId: string | null;
  status: "succeeded" | "failed";
  startedAtMs: number;
  filename: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  tableCount: number | null;
  rowCounts: Record<string, number> | null;
  verifiedAt: Date | null;
  verificationError: string | null;
  verifiedDatabase: string | null;
  error: string | null;
}): Promise<void> {
  if (!input.runId) return;
  const client = new Client(clientConfig(sourceConfig()));
  try {
    await client.connect();
    await client.query(
      `update ops_backup_runs set
         status = $2, finished_at = now(), duration_ms = $3, filename = $4, size_bytes = $5,
         sha256 = $6, table_count = $7, row_counts = $8::jsonb, verified_at = $9,
         verification_error = $10, verified_database = $11, error = $12
       where id = $1`,
      [
        input.runId,
        input.status,
        Date.now() - input.startedAtMs,
        input.filename,
        input.sizeBytes,
        input.sha256,
        input.tableCount,
        input.rowCounts ? JSON.stringify(input.rowCounts) : null,
        input.verifiedAt,
        input.verificationError ? truncateText(redactSensitive(input.verificationError), 2000) : null,
        input.verifiedDatabase,
        input.error ? truncateText(redactSensitive(input.error), 2000) : null,
      ],
    );
  } catch (error) {
    console.warn(`[ops/backup] impossible de journaliser la fin de sauvegarde : ${errorMessage(error)}`);
  } finally {
    await client.end().catch(() => {});
  }
}

async function readTableCount(client: Client): Promise<number> {
  const [{ n }] = (
    await client.query(
      `select count(*)::int as n from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
       where ns.nspname = 'public' and c.relkind in ('r', 'p')`,
    )
  ).rows as { n: number }[];
  return Number(n);
}

/**
 * Restore a dump into an ephemeral database and compare its contents with the
 * manifest. Never throws: returns ok=false with a readable reason.
 */
export async function restoreAndVerify(
  dumpPath: string,
  manifest: BackupManifest,
  options: { log?: (line: string) => void } = {},
): Promise<RestoreVerification> {
  const log = options.log ?? (() => {});
  const started = Date.now();
  const source = sourceConfig();
  const checkedTables: string[] = [];
  let tempDatabase: string | null = null;
  let admin: Client | null = null;
  let target: Client | null = null;
  let explicitTarget = false;
  let restored = false;
  let targetConfig: DbConfig | null = null;

  try {
    const file = await stat(/*turbopackIgnore: true*/ dumpPath);
    if (file.size !== manifest.sizeBytes) {
      throw new Error("taille du fichier différente du manifeste");
    }
    const actualHash = await sha256File(dumpPath);
    if (actualHash !== manifest.sha256) throw new Error("empreinte SHA-256 différente du manifeste");

    const explicit = process.env.RESTORE_TEST_DATABASE_URL?.trim();
    if (explicit) {
      targetConfig = parseDatabaseUrl(explicit);
      if (targetConfig.host === source.host && targetConfig.port === source.port && targetConfig.database === source.database) {
        throw new Error("RESTORE_TEST_DATABASE_URL pointe vers la base source : refusé");
      }
      if (!/test|restore|scratch|tmp/i.test(targetConfig.database) && process.env.RESTORE_TEST_ALLOW_ANY_DATABASE !== "1") {
        throw new Error("RESTORE_TEST_DATABASE_URL doit viser une base de test (nom contenant test, restore, scratch ou tmp)");
      }
      explicitTarget = true;
      tempDatabase = targetConfig.database;
      target = new Client(clientConfig(targetConfig));
      await target.connect();
      const existingTables = await readTableCount(target);
      if (existingTables > 0) throw new Error("RESTORE_TEST_DATABASE_URL doit pointer vers une base vide");
      await target.end();
      target = null;
    } else {
      const adminDb = source.database === "postgres" ? "template1" : "postgres";
      admin = new Client(clientConfig(source, adminDb));
      await admin.connect();
      tempDatabase = `icekey_restore_test_${Date.now().toString(36)}_${process.pid}`;
      try {
        await admin.query(`create database "${tempDatabase}"`);
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "42501") {
          throw new Error("le rôle PostgreSQL ne peut pas créer de base temporaire (privilège CREATEDB requis pour tester la restauration)");
        }
        throw error;
      }
      targetConfig = { ...source, database: tempDatabase };
    }

    log(`Restauration de contrôle dans ${tempDatabase}…`);
    await runTool(
      process.env.PG_RESTORE_BIN || "pg_restore",
      ["--no-owner", "--no-privileges", "--exit-on-error", "--single-transaction", "--dbname", tempDatabase, dumpPath],
      toolEnv(source, tempDatabase),
      15 * 60_000,
    );
    restored = true;

    target = new Client(clientConfig(targetConfig));
    await target.connect();
    const restoredTables = await readTableCount(target);
    if (restoredTables !== manifest.tableCount) {
      throw new Error(`nombre de tables restaurées ${restoredTables} différent du manifeste`);
    }
    for (const [table, expected] of Object.entries(manifest.rowCounts)) {
      if (!/^[a-z_][a-z0-9_]*$/.test(table)) throw new Error("nom de table invalide dans le manifeste");
      const exists = (await target.query("select to_regclass($1) is not null as present", [`public.${table}`])).rows[0] as { present: boolean };
      if (!exists.present) throw new Error("table du manifeste absente de la restauration");
      const counted = (await target.query(`select count(*)::bigint as n from "${table}"`)).rows[0] as { n: string };
      const actual = Number(counted.n);
      checkedTables.push(table);
      if (actual !== expected) throw new Error("nombre de lignes différent du manifeste");
    }
    await target.end();
    target = null;
    return { ok: true, database: tempDatabase, durationMs: Date.now() - started, tableCount: restoredTables, checkedTables, error: null };
  } catch (error) {
    const detail = truncateText(redactSensitive(errorMessage(error)), 2000);
    log(`Restauration de contrôle échouée : ${detail}`);
    return {
      ok: false,
      database: tempDatabase ?? "inconnue",
      durationMs: Date.now() - started,
      tableCount: null,
      checkedTables,
      error: "échec de la restauration de contrôle",
    };
  } finally {
    if (target) await target.end().catch(() => {});
    if (restored && explicitTarget && targetConfig) {
      // A dedicated test database is left empty again so the next run can use it.
      try {
        const cleanup = new Client(clientConfig(targetConfig));
        await cleanup.connect();
        await cleanup.query("drop schema if exists public cascade; create schema public");
        await cleanup.end();
      } catch {
        // Non-fatal: the next restore test will report the database is not empty.
      }
    }
    if (admin) {
      if (tempDatabase) await admin.query(`drop database if exists "${tempDatabase}" with (force)`).catch(() => {});
      await admin.end().catch(() => {});
    }
  }
}

async function acquireLock(dir: string): Promise<() => Promise<void>> {
  await mkdir(/*turbopackIgnore: true*/ dir, { recursive: true });
  const lockPath = join(/*turbopackIgnore: true*/ dir, ".backup.lock");
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const handle = await open(/*turbopackIgnore: true*/ lockPath, "wx", 0o600);
      await handle.writeFile(`${process.pid} ${new Date().toISOString()}\n`);
      await handle.close();
      return async () => {
        await unlink(/*turbopackIgnore: true*/ lockPath).catch(() => {});
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const info = await stat(/*turbopackIgnore: true*/ lockPath).catch(() => null);
      if (info && Date.now() - info.mtimeMs > 6 * 3_600_000) {
        await unlink(/*turbopackIgnore: true*/ lockPath).catch(() => {});
        continue;
      }
      throw new Error(`Un autre backup est déjà en cours (verrou ${lockPath})`);
    }
  }
  throw new Error(`Impossible d'acquérir le verrou de sauvegarde ${lockPath}`);
}

async function pruneOldBackups(dir: string, retentionDays: number, keepFilename: string): Promise<number> {
  const cutoff = Date.now() - retentionDays * 86_400_000;
  let pruned = 0;
  let names: string[] = [];
  try {
    names = await readdir(/*turbopackIgnore: true*/ dir);
  } catch {
    return 0;
  }
  for (const name of names) {
    if (name === keepFilename) continue;
    const isDump = BACKUP_FILE_RE.test(name);
    const isManifest = /^icekey-\d{8}-\d{6}\.manifest\.json$/.test(name);
    const isOldTmp = name.startsWith(".icekey-") && name.endsWith(".tmp");
    if (!isDump && !isManifest && !isOldTmp) continue;
    const info = await stat(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ dir, name)).catch(() => null);
    if (!info) continue;
    if (info.mtimeMs < cutoff) {
      await unlink(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ dir, name)).catch(() => {});
      if (isDump) pruned += 1;
    }
  }
  return pruned;
}

export async function readManifest(path: string): Promise<BackupManifest> {
  const parsed = JSON.parse(await readFile(/*turbopackIgnore: true*/ path, "utf8")) as BackupManifest;
  if (parsed.version !== 1 || !parsed.filename || !parsed.sha256 || typeof parsed.tableCount !== "number" || !parsed.rowCounts) {
    throw new Error(`Manifeste de sauvegarde invalide : ${path}`);
  }
  return parsed;
}

/** Newest backup dump + manifest in a directory, or null. */
export async function latestBackupFile(dir = backupDir()): Promise<{ dumpPath: string; manifestPath: string; manifest: BackupManifest } | null> {
  const absolute = resolve(/*turbopackIgnore: true*/ dir);
  let names: string[] = [];
  try {
    names = (await readdir(/*turbopackIgnore: true*/ absolute)).filter((name) => BACKUP_FILE_RE.test(name)).sort().reverse();
  } catch {
    return null;
  }
  for (const name of names) {
    const dumpPath = join(/*turbopackIgnore: true*/ absolute, name);
    const manifestPath = join(/*turbopackIgnore: true*/ absolute, name.replace(/\.dump$/, ".manifest.json"));
    try {
      const manifest = await readManifest(manifestPath);
      return { dumpPath, manifestPath, manifest };
    } catch {
      // Try an older backup when a manifest is unreadable.
    }
  }
  return null;
}

export async function runBackup(options: {
  triggeredBy?: string;
  verify?: boolean;
  dir?: string;
  retentionDays?: number;
  log?: (line: string) => void;
} = {}): Promise<BackupResult> {
  const log = options.log ?? ((line: string) => console.log(line));
  const dir = resolve(/*turbopackIgnore: true*/ options.dir ?? backupDir());
  const retentionDays = options.retentionDays ?? backupRetentionDays();
  const verify = options.verify ?? backupVerify();
  const triggeredBy = options.triggeredBy ?? "scheduler";
  const startedMs = Date.now();
  const release = await acquireLock(dir);
  let runId: string | null = null;
  let tmpPath: string | null = null;
  let filename: string | null = null;
  let manifestPath: string | null = null;
  let sizeBytes: number | null = null;
  let sha256: string | null = null;
  let tableCount: number | null = null;
  let rowCounts: Record<string, number> | null = null;
  let verificationError: string | null = null;
  let verifiedDatabase: string | null = null;
  let snapshotClient: Client | null = null;

  try {
    runId = await recordRunStart(triggeredBy);
    // Count tables and critical rows inside the same REPEATABLE READ snapshot
    // that pg_dump exports. Live writes (workers, scheduler jobs) then cannot
    // make the restored copy differ from the manifest.
    snapshotClient = new Client(clientConfig(sourceConfig()));
    await snapshotClient.connect();
    await snapshotClient.query("begin transaction isolation level repeatable read read only");
    const snapshotRow = await snapshotClient.query("select pg_export_snapshot() as snapshot");
    const snapshotId = String((snapshotRow.rows[0] as { snapshot: string }).snapshot);
    const source = await inspectSource(snapshotClient);
    tableCount = source.tableCount;
    rowCounts = source.rowCounts;

    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
    filename = `icekey-${stamp}.dump`;
    manifestPath = join(/*turbopackIgnore: true*/ dir, `icekey-${stamp}.manifest.json`);
    const finalPath = join(/*turbopackIgnore: true*/ dir, filename);
    tmpPath = join(/*turbopackIgnore: true*/ dir, `.${filename}.tmp`);
    const config = sourceConfig();
    const pgDump = process.env.PG_DUMP_BIN || "pg_dump";
    const versionResult = await runTool(pgDump, ["--version"], toolEnv(config), 15_000).catch(() => ({ stdout: "inconnue", stderr: "" }));
    log(`Sauvegarde de ${source.database} (${source.tableCount} tables) vers ${filename}…`);
    await runTool(
      pgDump,
      ["--format=custom", "--compress=6", "--no-owner", "--no-privileges", "--lock-wait-timeout=30000", `--snapshot=${snapshotId}`, "--file", tmpPath],
      toolEnv(config),
      30 * 60_000,
    );
    await snapshotClient.query("rollback").catch(() => {});
    await snapshotClient.end().catch(() => {});
    snapshotClient = null;
    await rename(/*turbopackIgnore: true*/ tmpPath, finalPath);
    tmpPath = null;
    await chmod(/*turbopackIgnore: true*/ finalPath, 0o600);
    const info = await stat(/*turbopackIgnore: true*/ finalPath);
    sizeBytes = info.size;
    sha256 = await sha256File(finalPath);
    const manifest: BackupManifest = {
      version: 1,
      createdAt: new Date().toISOString(),
      filename,
      sizeBytes,
      sha256,
      database: source.database,
      serverVersion: source.serverVersion,
      pgDumpVersion: versionResult.stdout || "inconnue",
      tableCount: source.tableCount,
      rowCounts: source.rowCounts,
    };
    await writeFile(/*turbopackIgnore: true*/ manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });

    let verified = false;
    if (verify) {
      const verification = await restoreAndVerify(finalPath, manifest, { log });
      verified = verification.ok;
      if (verification.ok) {
        verifiedDatabase = verification.database;
        log(`Restauration vérifiée : ${verification.tableCount} tables, ${verification.checkedTables.length} compteurs contrôlés en ${verification.durationMs} ms.`);
      } else {
        verificationError = verification.error;
        throw new Error(`Restauration de contrôle échouée : ${verification.error}`);
      }
    } else {
      log("Vérification de restauration désactivée (BACKUP_VERIFY=false).");
    }

    const pruned = await pruneOldBackups(dir, retentionDays, filename);
    await recordRunFinish({
      runId,
      status: "succeeded",
      startedAtMs: startedMs,
      filename,
      sizeBytes,
      sha256,
      tableCount,
      rowCounts,
      verifiedAt: verified ? new Date() : null,
      verificationError: null,
      verifiedDatabase,
      error: null,
    });
    return {
      filename,
      manifestPath,
      sizeBytes,
      sha256,
      tableCount,
      verified,
      verificationError: null,
      durationMs: Date.now() - startedMs,
      pruned,
      runId,
    };
  } catch (error) {
    const message = truncateText(redactSensitive(errorMessage(error)), 2000);
    if (!verificationError && message.startsWith("Restauration de contrôle échouée")) {
      verificationError = message.replace(/^Restauration de contrôle échouée : /, "");
    }
    if (tmpPath) await rm(/*turbopackIgnore: true*/ tmpPath, { force: true }).catch(() => {});
    await recordRunFinish({
      runId,
      status: "failed",
      startedAtMs: startedMs,
      filename,
      sizeBytes,
      sha256,
      tableCount,
      rowCounts,
      verifiedAt: null,
      verificationError,
      verifiedDatabase,
      error: message,
    });
    throw error instanceof Error ? error : new Error(message);
  } finally {
    if (snapshotClient) {
      await snapshotClient.query("rollback").catch(() => {});
      await snapshotClient.end().catch(() => {});
    }
    await release();
  }
}

async function recordVerificationResult(filename: string, result: RestoreVerification): Promise<void> {
  const client = new Client(clientConfig(sourceConfig()));
  try {
    await client.connect();
    await client.query(
      `update ops_backup_runs
       set verified_at = case when $2 then now() else null end,
           verification_error = $3,
           verified_database = $4
       where filename = $1 and status = 'succeeded'`,
      [filename, result.ok, result.ok ? null : truncateText(redactSensitive(result.error ?? "vérification échouée"), 2000), result.database],
    );
  } catch (error) {
    console.warn(`[ops/backup] impossible de journaliser la vérification de ${filename} : ${errorMessage(error)}`);
  } finally {
    await client.end().catch(() => {});
  }
}

/** Restore the newest backup in BACKUP_DIR and record the verification result. */
export async function verifyLatestBackup(options: { dir?: string; log?: (line: string) => void } = {}): Promise<{ filename: string; verification: RestoreVerification }> {
  const latest = await latestBackupFile(options.dir ?? backupDir());
  if (!latest) throw new Error(`Aucune sauvegarde trouvée dans ${resolve(/*turbopackIgnore: true*/ options.dir ?? backupDir())}`);
  const verification = await restoreAndVerify(latest.dumpPath, latest.manifest, { log: options.log });
  await recordVerificationResult(latest.manifest.filename, verification);
  if (!verification.ok) throw new Error(`Restauration de contrôle échouée : ${verification.error}`);
  return { filename: latest.manifest.filename, verification };
}
