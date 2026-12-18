---
title: "Runbook incident"
description: "Réflexes simples pour diagnostiquer et résoudre une panne de l'espace ICEKEY : URL, base, scheduler, files d'envoi, logs, sauvegardes et restauration."
icon: "siren-on"
---

<Tip>
**Le réflexe unique : ouvrir `/api/ops/health`.** Le rapport donne l'état de chaque contrôle (`ok`, `warn`, `fail`) et la liste des alertes actives. Une sauvegarde de plus de 26 h, une restauration non vérifiée, une file bloquée, un job en échec ou une URL morte y apparaissent en clair.
</Tip>

## 1. Vérifier l'état en 30 secondes

```sh
APP=https://votre-domaine
curl -sS "$APP/api/health"
# {"status":"ok","checkedAt":"...","version":"...","latencyMs":12}

curl -sS -H "Authorization: Bearer $OPS_SECRET" "$APP/api/ops/health" | jq '{status, checks: [.checks[] | {id, status, detail}], activeAlerts: [.alerts.active[] | {key, title, message}]}'
```

- HTTP 200 sur `/api/health` : l'application et la base répondent. HTTP 503 : base injoignable ou processus arrêté.
- HTTP 401/503 sur `/api/ops/health` : `OPS_SECRET` absent ou faux côté requête, ou contrôle critique en échec (le JSON reste lisible avec 503).
- Sans jq : lire le JSON brut ou `bun run ops:monitor` (voir plus bas).

**Canaux d'alerte.** Les alertes partent vers `OPS_ALERT_WEBHOOK_URL` (Slack, Discord, ou tout webhook JSON) et/ou `OPS_ALERT_EMAIL` via Resend (`RESEND_API_KEY` + `AUTH_EMAIL_FROM`). Sans canal configuré, elles restent visibles dans `/api/ops/health` et dans `ops_alert_state` / `ops_alert_events`. Le webhook externe `scripts/ops/uptime-monitor.mjs` alerte même si l'application est complètement arrêtée.

## 2. Réflexes des 5 premières minutes

1. **Noter l'heure UTC et le symptôme** (dernière action, dernier déploiement, fournisseur concerné).
2. **Ouvrir `/api/health` puis `/api/ops/health`** et identifier le contrôle `fail`.
3. **Protéger les envois** : en cas de doublons, de boucle ou d'erreur fournisseur, activer le commutateur PAUSE concerné (`PAUSE_EMAIL_OUTBOUND`, `PAUSE_LINKEDIN_OUTBOUND`, `PAUSE_WHATSAPP_OUTBOUND`) et redémarrer l'application. Cela arrête les envois sans toucher aux données.
4. **Ne pas supprimer de données** et ne pas relancer une restauration avant d'avoir une copie de la base actuelle.
5. **Prévenir** l'équipe et le client selon le SLA ; pour une opération planifiée, `OPS_MAINTENANCE=true` suspend les alertes le temps de l'intervention (à retirer ensuite).

## 3. Diagnostic par symptôme

| Contrôle en échec | Vérifier d'abord | Action |
|---|---|---|
| `url` ou `/api/health` répond 503 | `docker compose ps`, `docker compose logs app --tail=100`, certificat et proxy | Redémarrer l'app (`docker compose restart app`). Si la base est en cause, voir ci-dessous. |
| `database` | `docker compose ps db`, espace disque (`df -h`), nombre de connexions (`select count(*) from pg_stat_activity`) | Libérer l'espace ou les connexions, redémarrer la base si nécessaire. Réduire `DB_POOL_MAX` si le serveur est saturé. |
| `scheduler` | Dernier passage dans `scheduled_job_runs`, logs `[scheduler]`, variable `INTERNAL_SCHEDULER` | Corriger l'erreur du job (alerte `scheduler:<job>`), relancer le contrôle. Un job sans historique les premières heures est un avertissement, pas une panne. |
| `queues` (email, LinkedIn, CRM, grid, WhatsApp, appels IA) | Files citées dans `detail` (libellés français), table correspondante, erreur fournisseur | Mettre en pause l'envoi concerné, corriger l'erreur (quota, jeton, compte déconnecté), remettre en route. Les éléments bloqués se reconduisent au tick suivant. |
| `logs` | `select created_at, source, left(message, 200) from ops_error_logs order by created_at desc limit 20;` | Corriger l'erreur qui répète. Les secrets sont masqués à l'écriture ; seuils : `OPS_LOG_WARN_COUNT` (5) et `OPS_LOG_FAIL_COUNT` (20) sur 15 min. |
| `backups` | `select status, filename, verified_at, error, verification_error from ops_backup_runs order by started_at desc limit 5;` et `ls -lh backups/ops` | Voir §4. Une sauvegarde non vérifiée est considérée comme invalide. |
| `rollover` | Heure de début de journée et fuseau de l'organisation, dernier `daily-rollover` | Vérifier la configuration de l'organisation, puis attendre le prochain passage ou relancer le rollover. |

### Boucle d'envoi ou file bloquée

- **E-mail** : `outreach_mailbox_queue` et `outreach_emails`. Vérifier le mailbox et le quota Gmail ; pause via `PAUSE_EMAIL_OUTBOUND=true`.
- **LinkedIn** : `linkedin_jobs` / `LinkedInAccount` ; vérifier la connexion Unipile et les limites quotidiennes ; pause via `PAUSE_LINKEDIN_OUTBOUND=true`.
- **WhatsApp** : `station_message_jobs`, `whatsapp_campaign_sends` ; pause via `PAUSE_WHATSAPP_OUTBOUND=true`.
- **Appels IA** : `call_campaign_contacts` (statuts ouverts `queued`, `reaching`, `callback`, `chasing`) ; vérifier le fournisseur d'appel.

Après correction, lancer un contrôle immédiat :

```sh
curl -sS -X POST "$APP/api/ops/run" \
  -H "Authorization: Bearer $OPS_SECRET" -H "Content-Type: application/json" \
  -d '{"action":"monitor"}'
```

L'alerte `check:<contrôle>` se résout automatiquement dès que le contrôle repasse au vert.

## 4. Sauvegarde en échec ou à vérifier

1. Consulter le dernier passage : `bun run ops:backup` (ou `POST /api/ops/run` avec `{"action":"backup"}`).
2. Causes fréquentes :
   - **`pg_dump`/`pg_restore` introuvable** : utiliser l'image Docker (elle installe `postgresql18-client`) ou définir `PG_DUMP_BIN` / `PG_RESTORE_BIN`.
   - **`CREATEDB` refusé** : donner le privilège au rôle, ou définir `RESTORE_TEST_DATABASE_URL` vers une base vide dédiée (nom contenant `test`, `restore`, `scratch` ou `tmp`).
   - **Espace disque plein** : libérer `BACKUP_DIR` ; la rétention supprime les fichiers de plus de `BACKUP_RETENTION_DAYS` (30) jours.
   - **Restauration en échec** (`verification_error`) : sauvegarde invalide. Corriger la cause, refaire une sauvegarde, puis `bun run ops:restore-test`.
3. Vérifier à la main le dernier manifeste : `BACKUP_DIR` contient `icekey-AAAAAMMJJ-HHMMSS.dump` et `.manifest.json` (SHA-256, nombre de tables, compteurs des tables critiques).
4. Le contrôle `backups` repasse au vert quand une sauvegarde de moins de 26 h (`BACKUP_MAX_AGE_HOURS`) est vérifiée sans erreur.

## 5. Restaurer la base (procédure testée)

> Le test automatique de chaque sauvegarde restaure déjà le dump dans une base temporaire et compare le nombre de tables et les compteurs critiques au manifeste. La procédure ci-dessous sert à une vraie restauration après incident.

1. **Geler les écritures** : `docker compose stop app` (ou `PAUSE_*` + retrait du trafic). Préserver la base actuelle : copier son dump avant toute manipulation.
2. **Choisir la sauvegarde** : la plus récente dont `verified_at` est non nul dans `ops_backup_runs`. Vérifier son empreinte :
   ```sh
   shasum -a 256 backups/ops/icekey-AAAAMMJJ-HHMMSS.dump
   # comparer au champ sha256 du fichier .manifest.json
   ```
3. **Créer une base vide de restauration** (jamais la base de production directement).
   Depuis un poste qui a les outils PostgreSQL et accès à la base :
   ```sh
   createdb -h "$PGHOST" -U "$PGUSER" icekey_restore_incident
   pg_restore --no-owner --no-privileges --exit-on-error --single-transaction \
     --dbname "postgres://$PGUSER:$PGPASSWORD@$PGHOST:5432/icekey_restore_incident" \
     backups/ops/icekey-AAAAMMJJ-HHMMSS.dump
   ```
   En Docker Compose (le service `db` n'expose pas de port et les dumps sont dans le volume `backup-data` monté sur `/app/backups` dans l'app) :
   ```sh
   docker compose exec app ls -lh /app/backups
   docker compose cp app:/app/backups/icekey-AAAAMMJJ-HHMMSS.dump /tmp/restore.dump
   docker compose cp /tmp/restore.dump db:/tmp/restore.dump
   docker compose exec db sh -c 'createdb -U "$POSTGRES_USER" icekey_restore_incident'
   docker compose exec db sh -c 'pg_restore --no-owner --no-privileges --exit-on-error --single-transaction \
     -U "$POSTGRES_USER" -d icekey_restore_incident /tmp/restore.dump'
   ```
4. **Contrôler** : le nombre de tables doit égaler `tableCount` du manifeste, et les compteurs de `organizations`, `users`, `people`, `companies`, `crm_records`, `outreach_mailbox_queue`, `outreach_emails`, `crm_jobs`, `grid_jobs`, `scheduled_job_runs` doivent égaler `rowCounts`. Tester l'app pointée sur cette base (`/api/health`).
5. **Basculer** : mettre `DATABASE_URL` sur la base restaurée, redémarrer l'application, lancer `POST /api/ops/run {"action":"backup"}` pour valider une nouvelle sauvegarde, puis `{"action":"monitor"}` pour vérifier tous les contrôles. Conserver l'ancienne base pour un retour arrière jusqu'à validation.
6. **Nettoyer** : supprimer la base temporaire et les dumps de travail, retirer `OPS_MAINTENANCE`, consigner l'incident.

Restauration de contrôle sans toucher à la production : `bun run ops:restore-test` (dernière sauvegarde de `BACKUP_DIR`), ou depuis l'image Docker via `POST /api/ops/run` avec `{"action":"restore-test"}`.

## 6. Commandes utiles

| Besoin | Commande |
|---|---|
| Créer / mettre à jour les tables d'exploitation | `bun run ops:migrate` (ou `docker compose exec app agentsdr-entrypoint bun scripts/create-ops-tables.ts`) |
| Sauvegarde immédiate + test de restauration | `bun run ops:backup` (option `--no-verify` déconseillée) |
| Tester la restauration de la dernière sauvegarde | `bun run ops:restore-test` |
| Contrôle complet immédiat | `bun run ops:monitor` (ou `POST /api/ops/run {"action":"monitor"}`) |
| Surveillance externe autonome | `docker compose -f docker-compose.yml -f docker-compose.ops.yml up -d watcher` ou `OPS_PUBLIC_URL=https://… bun run ops:watch -- --loop` |
| Voir les logs applicatifs | `docker compose logs app --tail=200 -f` |
| Voir les derniers contrôles | `select checked_at, overall, failures, warnings from ops_monitor_runs order by checked_at desc limit 10;` |
| Voir les alertes | `select key, severity, notify_count, resolved_at from ops_alert_state order by updated_at desc;` |

Variables clés : `OPS_SECRET` (obligatoire pour l'API ops), `OPS_PUBLIC_URL`, `OPS_ALERT_WEBHOOK_URL`, `OPS_ALERT_EMAIL`, `OPS_ALERT_COOLDOWN_MINUTES` (30), `OPS_MONITOR_INTERVAL_MINUTES` (5), `BACKUP_AT` (02:30 UTC), `BACKUP_RETENTION_DAYS` (30), `BACKUP_DIR` (`backups/ops`), `BACKUP_VERIFY` (true), `OPS_MAINTENANCE`.

**Installation locale actuelle (Mac)** : binaires PostgreSQL 16.16 dans `/usr/local/opt/icekey-pg16/pgsql/bin` (`PG_DUMP_BIN`/`PG_RESTORE_BIN`), sauvegardes dans `backups/ops/`, veille externe `com.icekey.uptime-monitor` (`scripts/run-uptime-monitor.sh`, journal `~/Library/Logs/icekey-uptime-monitor.log`). Le Mac doit rester allumé et ne pas se mettre en veille (le LaunchAgent `com.icekey.app` lance `caffeinate` ; fermer le capot peut encore l'endormir).

## 7. Après l'incident

- Noter la chronologie UTC, la cause racine, les données éventuellement perdues et les actions correctives.
- Vérifier qu'une sauvegarde récente est `succeeded` avec `verified_at` non nul.
- Mettre à jour ce runbook si une étape a manqué.
