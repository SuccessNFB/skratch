import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { getDbStore, isCloudflareWorkers } from "./db-context";

// Credentials come from DATABASE_URL — never hardcode them here. The
// scripts/ migrations read the same variable, so the app and the schema
// tooling always point at the same database.
//
// The client is created on first use, not when this module loads: `next
// build` loads every route to collect page data, and a build must not need
// database credentials (the Docker build context carries no .env). A
// missing DATABASE_URL still fails loudly — at the first query.

/** Workers cannot reuse a TCP socket across requests; the custom worker entry wraps each request in this store. */

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set — copy .env.example to .env.local and fill it in");
  }
  const workers = isCloudflareWorkers();

  /**
   * Pool size is deliberately small and configurable.
   *
   * This is now the app's ONLY pool — the LinkedIn half used to run a second
   * one through Prisma, which is what made the 50-connection ceiling on the
   * Azure server easy to hit. When it is exhausted every query in the app
   * fails at once with "remaining connection slots are reserved for roles with
   * the SUPERUSER attribute", so keep DB_POOL_MAX well under 50 across all
   * running instances — a rolling deploy briefly runs two containers.
   */
  const client = postgres(connectionString, {
    ssl: process.env.DATABASE_SSL === "disable" ? false : "require",
    max: workers ? 1 : Number(process.env.DB_POOL_MAX ?? 8),
    idle_timeout: workers ? 5 : 20,
    connect_timeout: workers ? 10 : 30,
  });
  return {
    db: drizzle(client, { schema }),
    /** Ends this request's postgres client; runWithDb calls it in its finally. */
    close: () => client.end({ timeout: 5 }),
  };
}

type Db = ReturnType<typeof createDb>["db"];
let instance: Db | undefined;

/** The one Drizzle instance, created on first property access (per request on Workers). */
export const db: Db = new Proxy({} as Db, {
  get(_, prop) {
    let current: Db;
    if (isCloudflareWorkers()) {
      const store = getDbStore();
      if (!store) {
        throw new Error("The database is only available inside a request store on Cloudflare Workers (use runWithDbStore)");
      }
      if (!store.db) {
        const created = createDb();
        store.db = created.db;
        store.close = created.close;
      }
      current = store.db as Db;
    } else {
      instance ??= createDb().db;
      current = instance;
    }
    const value = Reflect.get(current, prop, current);
    return typeof value === "function" ? value.bind(current) : value;
  },
});
