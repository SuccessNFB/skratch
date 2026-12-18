#!/usr/bin/env bash
# ICEKEY — un seul déploiement, plusieurs clients.
#
#   ./lancer.sh                 déploie (ou met à jour) l'instance sur Railway
#   ./lancer.sh --check         vérifie les outils, ne déploie rien
#   ./lancer.sh --sans-stripe   instance gratuite, sans paywall (explicite)
#   ./lancer.sh --demo          démo publique, lecture seule, sans Stripe
#   ./lancer.sh --force-stripe  recrée le webhook Stripe (nouveau secret)
#
# La première fois, la commande ouvre le navigateur pour créer ou connecter
# le compte Railway. C'est la seule action qui ne peut pas être automatisée.
# Ensuite elle crée l'administrateur et son organisation, et affiche le mot
# de passe une seule fois. Guide court : SIMPLE.md
set -euo pipefail
cd "$(dirname "$0")"

STATE=.env.production.local
PROJECT_NAME="${PROJECT_NAME:-icekey}"
ORGANIZATION_NAME="${ORGANIZATION_NAME:-ICEKEY}"
CHECK=0
SANS_STRIPE=0
DEMO=0
FORCE_STRIPE=0
STRIPE_KEY="${STRIPE_SECRET_KEY:-}"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
note() { printf '  %s\n' "$*"; }
fail() { printf '\nErreur : %s\n' "$*" >&2; exit 1; }

for arg in "$@"; do
  case "$arg" in
    --check) CHECK=1 ;;
    --demo) DEMO=1 ;;
    --sans-stripe) SANS_STRIPE=1 ;;
    --stripe) : ;;
    --force-stripe) FORCE_STRIPE=1 ;;
    -h|--help)
      sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) fail "option inconnue : $arg (essaie --help)" ;;
  esac
done

if [ "$DEMO" = 1 ]; then
  # A demo is its own project, with its own state: never the client instance's secrets.
  STATE=.env.demo.local
  SANS_STRIPE=1
  # Always the demo project: DEMO_MODE must never land on the client instance.
  PROJECT_NAME="skratch-demo"
fi

# ── State from a previous run ───────────────────────────────────────────────
if [ -f "$STATE" ]; then
  # shellcheck disable=SC1090
  . "$STATE"
fi

PAYMENT_LINK="${STRIPE_PAYMENT_LINK:-}"
DEPOSIT_LINK="${STRIPE_DEPOSIT_LINK:-}"
BALANCE_LINK="${STRIPE_BALANCE_LINK:-}"
QUARTERLY_LINK="${STRIPE_QUARTERLY_LINK:-}"

need() { command -v "$1" >/dev/null 2>&1 || fail "$2"; }
need curl "curl est nécessaire (macOS l'a déjà)."
need python3 "python3 est nécessaire (macOS l'a déjà)."
need openssl "openssl est nécessaire (macOS l'a déjà)."
# The demo is built by Railway; only the client path runs Bun locally (Stripe setup).
if [ "$DEMO" = 0 ]; then need bun "bun est nécessaire : https://bun.sh"; fi

RAILWAY_BIN=""
if command -v railway >/dev/null 2>&1; then
  RAILWAY_BIN="$(command -v railway)"
else
  need npx "npx est nécessaire pour lancer la CLI Railway (installe Node.js)."
fi
railway() {
  if [ -n "$RAILWAY_BIN" ]; then
    "$RAILWAY_BIN" "$@"
  else
    npm_config_loglevel=error npx --yes @railway/cli@5.80.5 "$@"
  fi
}

random_secret() { openssl rand -hex 32; }

# State file, single-quoted for safe re-sourcing. 600: it holds every secret.
save_state() {
  umask 077
  {
    for name in EMAIL DOMAIN PROJECT_ID BETTER_AUTH_SECRET INTEGRATION_CREDENTIALS_KEY UNSUBSCRIBE_SECRET STRIPE_WEBHOOK_SECRET STRIPE_PAYMENT_LINK STRIPE_DEPOSIT_LINK STRIPE_BALANCE_LINK STRIPE_QUARTERLY_LINK SETUP_TOKEN AUTH_EMAIL_FROM RESEND_API_KEY; do
      eval "value=\${$name:-}"
      [ -n "$value" ] || continue
      printf "%s='%s'\n" "$name" "$(printf '%s' "$value" | sed "s/'/'\\\\''/g")"
    done
  } > "$STATE"
  chmod 600 "$STATE"
}

# ── Questions ───────────────────────────────────────────────────────────────
if [ -z "${EMAIL:-}" ] && [ "$DEMO" = 0 ] && [ -t 0 ]; then
  printf 'Ton email (administrateur ICEKEY) : '
  read -r EMAIL
fi
if [ "$DEMO" = 0 ]; then
  [ -n "${EMAIL:-}" ] || fail "Renseigne EMAIL=ton@email.fr ./lancer.sh (ou lance la commande dans un terminal)."
fi

FORCE_FLAG=""
[ "$FORCE_STRIPE" = 1 ] && FORCE_FLAG="--force"

if [ "$DEMO" = 0 ] && [ "$SANS_STRIPE" = 0 ] && [ -z "$STRIPE_KEY" ] && [ -z "${STRIPE_WEBHOOK_SECRET:-}" ] && [ -t 0 ] && [ "$CHECK" = 0 ]; then
  printf 'Clé secrète Stripe (sk_live_…) : '
  read -rs STRIPE_KEY
  printf '\n'
fi

if [ "$DEMO" = 0 ] && [ -z "${RESEND_API_KEY:-}" ] && [ -t 0 ] && [ "$CHECK" = 0 ]; then
  printf 'Clé Resend pour les emails (re_…, Entrée pour ignorer) : '
  read -rs RESEND_API_KEY
  printf '\n'
fi
if [ -z "${AUTH_EMAIL_FROM:-}" ] && [ -n "${EMAIL:-}" ]; then
  AUTH_EMAIL_FROM="ICEKEY <auth@${EMAIL#*@}>"
fi

if [ "$CHECK" = 0 ] && [ "$SANS_STRIPE" = 0 ] && [ -z "$STRIPE_KEY" ] && [ -z "${STRIPE_WEBHOOK_SECRET:-}" ]; then
  fail "Sans clé Stripe, l'instance serait gratuite et ouverte. Colle ta clé (Stripe → Developers → API keys), ou relance avec --sans-stripe pour l'assumer."
fi
if [ "$CHECK" = 0 ] && [ "$DEMO" = 0 ] && [ "$SANS_STRIPE" = 0 ] && [ -z "$PAYMENT_LINK" ] && { [ -n "$STRIPE_KEY" ] || [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; }; then
  fail "Renseigne STRIPE_PAYMENT_LINK (lien d'abonnement Stripe) : sans lui, /billing n'affiche pas de bouton de paiement."
fi

say "Plan"
note "Projet Railway : $PROJECT_NAME"
if [ "$DEMO" = 1 ]; then
  note "Démo publique, lecture seule : chaque visiteur entre sans compte"
  note "Données Northwind créées par l'image, reconstruites à chaque mise à jour"
  note "Stripe et emails : non"
else
  note "Admin : $EMAIL"
  note "Abonnement : ${PAYMENT_LINK:-non configuré (STRIPE_PAYMENT_LINK)}"
  if [ -n "$STRIPE_KEY" ] || [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; then
    note "Stripe : webhook configuré automatiquement"
  elif [ "$SANS_STRIPE" = 1 ]; then
    note "Stripe : désactivé (--sans-stripe) : instance gratuite"
  else
    note "Stripe : aucune clé fournie (obligatoire pour déployer)"
  fi
  if [ -z "${RESEND_API_KEY:-}" ]; then
    note "Emails : désactivés (inscription sans confirmation)"
  fi
fi

if [ "$CHECK" = 1 ]; then
  say "Outils et configuration locale vérifiés. Cette commande ne contacte ni Railway ni Stripe. Lance ./lancer.sh pour déployer."
  exit 0
fi

# ── Railway ─────────────────────────────────────────────────────────────────
if ! railway whoami >/dev/null 2>&1; then
  say "Connexion à Railway (le navigateur va s'ouvrir)"
  railway login || fail "Connexion Railway annulée."
fi

linked() { railway status --json >/dev/null 2>&1; }

if ! linked && [ -n "${PROJECT_ID:-}" ]; then
  say "Retrouver le projet Railway"
  railway link -p "$PROJECT_ID" >/dev/null || fail "Le projet Railway $PROJECT_ID n'est plus accessible avec ce compte."
fi
if ! linked; then
  say "Création du projet Railway"
  railway init -n "$PROJECT_NAME" --json >/dev/null || fail "Création du projet Railway impossible."
fi
PROJECT_ID="$(railway status --json | python3 -c 'import json,sys
data = json.load(sys.stdin)
project = data.get("project") if isinstance(data, dict) else None
if isinstance(project, dict) and isinstance(project.get("id"), str):
    print(project["id"])' 2>/dev/null || true)"

service_names() {
  railway service list --json 2>/dev/null | python3 -c 'import json,sys
names = []
def walk(value):
    if isinstance(value, dict):
        if isinstance(value.get("name"), str):
            names.append(value["name"])
        for item in value.values():
            walk(item)
    elif isinstance(value, list):
        for item in value:
            walk(item)
try:
    walk(json.load(sys.stdin))
except Exception:
    pass
print("\n".join(names))' 2>/dev/null || true
}
has_service() {
  service_names | grep -qx "$1"
}

if ! has_service app; then
  say "Création du service app"
  railway add --service app --json >/dev/null
fi
if ! service_names | grep -qi postgres; then
  say "Création de la base PostgreSQL"
  railway add --database postgres --json >/dev/null
fi
PG_NAME="$(service_names | grep -i postgres | head -n 1 || true)"
[ -n "$PG_NAME" ] || PG_NAME="Postgres"
DATABASE_REF="\${{${PG_NAME}.DATABASE_URL}}"

say "Adresse publique"
DOMAIN="$(railway domain list --service app --json 2>/dev/null | python3 -c 'import re,sys; m=re.search(r"[a-z0-9-]+\.up\.railway\.app", sys.stdin.read()); print(m.group(0) if m else "")' || true)"
if [ -z "$DOMAIN" ]; then
  DOMAIN="$(railway domain --service app --json | python3 -c 'import re,sys; m=re.search(r"[a-z0-9-]+\.up\.railway\.app", sys.stdin.read()); print(m.group(0) if m else "")')"
fi
[ -n "$DOMAIN" ] || fail "Railway n'a pas donné d'adresse. Ouvre le tableau de bord Railway et réessaie."
APP_URL="https://$DOMAIN"
note "$APP_URL"

# ── Secrets (kept across runs) ──────────────────────────────────────────────
[ -n "${BETTER_AUTH_SECRET:-}" ] || BETTER_AUTH_SECRET="$(random_secret)"
[ -n "${INTEGRATION_CREDENTIALS_KEY:-}" ] || INTEGRATION_CREDENTIALS_KEY="$(random_secret)"
[ -n "${UNSUBSCRIBE_SECRET:-}" ] || UNSUBSCRIBE_SECRET="$(random_secret)"
[ -n "${SETUP_TOKEN:-}" ] || SETUP_TOKEN="$(random_secret)"

# ── Stripe webhook ──────────────────────────────────────────────────────────
if [ -n "$STRIPE_KEY" ]; then
  say "Configuration du webhook Stripe"
  set +e
  WEBHOOK_OUTPUT="$(STRIPE_SECRET_KEY="$STRIPE_KEY" bun scripts/stripe/setup.ts --url "$APP_URL/api/stripe/webhook" $FORCE_FLAG 2>/tmp/icekey-stripe.err)"
  STRIPE_STATUS=$?
  set -e
  if [ "$STRIPE_STATUS" -ne 0 ]; then
    cat /tmp/icekey-stripe.err >&2
    fail "Stripe a refusé la configuration. Vérifie la clé (sk_live_… ou sk_test_…)."
  fi
  if [ -n "$WEBHOOK_OUTPUT" ]; then
    STRIPE_WEBHOOK_SECRET="$WEBHOOK_OUTPUT"
    note "Webhook créé."
  elif [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; then
    note "Un webhook existe déjà ; le secret enregistré reste valable."
  else
    fail "Un webhook existe déjà mais son secret n'est pas connu. Relance avec --force-stripe (l'ancien secret cessera de marcher)."
  fi
  case "$STRIPE_KEY" in
    sk_test_*|rk_test_*)
      case "$PAYMENT_LINK" in
        ""|https://buy.stripe.com/test_*) ;;
        *) note "Clé de test avec un lien non test : un paiement encaissera de l'argent réel. Utilise un lien test_… pour tester." ;;
      esac
      ;;
  esac
  rm -f /tmp/icekey-stripe.err
fi

PAYWALL="false"
if [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; then
  PAYWALL="true"
fi

if [ -n "${RESEND_API_KEY:-}" ]; then
  VERIFY_EMAIL="true"
else
  VERIFY_EMAIL="false"
fi

save_state

# ── Variables and deploy ────────────────────────────────────────────────────
say "Envoi de la configuration"
if [ "$DEMO" = 1 ]; then
  railway variable set \
    "APP_URL=$APP_URL" \
    "DATABASE_URL=$DATABASE_REF" \
    "DATABASE_SSL=disable" \
    "DEMO_MODE=true" \
    "AUTH_SIGNUP=invite-only" \
    "AUTH_REQUIRE_EMAIL_VERIFICATION=false" \
    "PAYWALL_ENABLED=false" \
    --service app --skip-deploys >/dev/null
else
  # Payment Links come only from the environment (no live link in the code).
  # STRIPE_PAYMENT_LINK is required above; the other links are passed when set.
  RAILWAY_VARS=(
    "APP_URL=$APP_URL"
    "DATABASE_URL=$DATABASE_REF"
    "DATABASE_SSL=disable"
    "AUTH_SIGNUP=open"
    "AUTH_REQUIRE_EMAIL_VERIFICATION=$VERIFY_EMAIL"
    "ICEKEY_PLATFORM_ADMINS=$EMAIL"
    "ICEKEY_MAX_MEMBERS_PER_ORG=26"
    "ICEKEY_MAX_PEOPLE_PER_ORG=50000"
    "ICEKEY_MAX_ORGS_PER_USER=1"
    "PAYWALL_ENABLED=$PAYWALL"
    "AUTH_EMAIL_FROM=$AUTH_EMAIL_FROM"
  )
  if [ -n "$PAYMENT_LINK" ]; then RAILWAY_VARS+=("STRIPE_PAYMENT_LINK=$PAYMENT_LINK"); fi
  if [ -n "$DEPOSIT_LINK" ]; then RAILWAY_VARS+=("STRIPE_DEPOSIT_LINK=$DEPOSIT_LINK"); fi
  if [ -n "$BALANCE_LINK" ]; then RAILWAY_VARS+=("STRIPE_BALANCE_LINK=$BALANCE_LINK"); fi
  if [ -n "$QUARTERLY_LINK" ]; then RAILWAY_VARS+=("STRIPE_QUARTERLY_LINK=$QUARTERLY_LINK"); fi
  railway variable set "${RAILWAY_VARS[@]}" --service app --skip-deploys >/dev/null
fi

# Secrets go through stdin, never the process list.
set_secret() {
  printf '%s' "$2" | railway variable set "$1" --stdin --service app --skip-deploys >/dev/null
}
set_secret BETTER_AUTH_SECRET "$BETTER_AUTH_SECRET"
set_secret INTEGRATION_CREDENTIALS_KEY "$INTEGRATION_CREDENTIALS_KEY"
set_secret UNSUBSCRIBE_SECRET "$UNSUBSCRIBE_SECRET"
set_secret ICEKEY_SETUP_TOKEN "$SETUP_TOKEN"
if [ -n "${SALES_ORDER_TOKEN:-}" ]; then set_secret SALES_ORDER_TOKEN "$SALES_ORDER_TOKEN"; fi
if [ -n "${STRIPE_WEBHOOK_SECRET:-}" ]; then set_secret STRIPE_WEBHOOK_SECRET "$STRIPE_WEBHOOK_SECRET"; fi
if [ -n "${RESEND_API_KEY:-}" ]; then set_secret RESEND_API_KEY "$RESEND_API_KEY"; fi

say "Construction et démarrage (10 à 40 minutes la première fois)"
railway up --service app --ci || fail "Le déploiement a échoué. Regarde les logs : railway logs --service app"

say "Attente de l'application (une première construction peut prendre 40 minutes)"
CODE=""
for i in $(seq 1 240); do
  CODE="$(curl -s -o /dev/null -w '%{http_code}' "$APP_URL/sign-in" || true)"
  case "$CODE" in 2*|3*) break ;; esac
  [ $((i % 12)) -eq 0 ] && note "Toujours en construction… ($((i * 10 / 60)) min)"
  sleep 10
done
case "$CODE" in
  2*|3*) ;;
  *)
    say "L'adresse ne répond pas encore (code ${CODE:-aucun})."
    note "Ouvre le tableau de bord Railway, puis relance : ./lancer.sh$([ "$DEMO" = 1 ] && echo " --demo")"
    exit 1
    ;;
esac

# ── Demo: verify the seeded workspace, then stop here ──────────────────────
if [ "$DEMO" = 1 ]; then
  say "Vérification de la démo (la première construction crée les données)"
  COOKIES=/tmp/skratch-demo-cookies.txt
  DEMO_CODE=""
  for i in $(seq 1 120); do
    rm -f "$COOKIES"
    DEMO_CODE="$(curl -sL -c "$COOKIES" -b "$COOKIES" -o /tmp/skratch-demo.html -w '%{http_code}' "$APP_URL/analytics" --max-time 30 || true)"
    [ "$DEMO_CODE" = "200" ] && grep -q 'Analytics' /tmp/skratch-demo.html && break
    [ $((i % 6)) -eq 0 ] && note "La base de démonstration se prépare… ($((i * 10 / 60)) min)"
    sleep 10
  done
  rm -f "$COOKIES" /tmp/skratch-demo.html
  if [ "$DEMO_CODE" != "200" ]; then
    fail "La démo ne répond pas encore (code ${DEMO_CODE:-aucun}). Regarde les logs : railway logs --service app"
  fi
  say "Démo en ligne : $APP_URL"
  note "Envoie ce lien : il ne change pas, même après une mise à jour."
  note "Lecture seule. Les données de démonstration se reconstruisent seules à chaque déploiement."
  note "Secrets locaux : $STATE — garde une copie."
  exit 0
fi

# ── First admin (the setup page is locked by SETUP_TOKEN) ───────────────────
ADMIN_PASSWORD="$(openssl rand -hex 16)"
SETUP_CODE="$(curl -s -o /tmp/icekey-setup.json -w '%{http_code}' -X POST "$APP_URL/api/setup" \
  -H 'content-type: application/json' \
  -H "x-setup-token: $SETUP_TOKEN" \
  -d "$(python3 -c 'import json,sys; print(json.dumps({"name": "Admin", "organizationName": sys.argv[1], "email": sys.argv[2], "password": sys.argv[3]}))' "$ORGANIZATION_NAME" "$EMAIL" "$ADMIN_PASSWORD")" \
  --max-time 90 || true)"
rm -f /tmp/icekey-setup.json

say "C'est en ligne : $APP_URL"
case "$SETUP_CODE" in
  200)
    note "Connexion : $EMAIL"
    note "Mot de passe : $ADMIN_PASSWORD"
    note "Note-le maintenant : il ne s'affiche plus."
    ;;
  409)
    note "Un administrateur existe déjà. Connecte-toi avec ton compte."
    ;;
  *)
    note "L'administrateur n'a pas pu être créé (code ${SETUP_CODE:-aucun})."
    note "Relance ./lancer.sh : la configuration est conservée."
    exit 1
    ;;
esac

if [ "$PAYWALL" = "true" ]; then
  note "Paywall actif : les clients paient sur /billing, l'accès s'ouvre seul."
else
  note "Paywall inactif (--sans-stripe) : les espaces sont gratuits."
fi
if [ "$VERIFY_EMAIL" = "false" ]; then
  note "Emails désactivés : les inscriptions ne demandent pas de confirmation."
fi
note "Secrets locaux : $STATE — garde une copie, il déchiffre les intégrations."
