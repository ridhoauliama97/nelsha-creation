#!/usr/bin/env bash
# deploy.sh — build & run the dockerized Nelsha Creations stack
# Usage:
#   ./deploy.sh               full deploy: validate env, build, up, wait healthy
#   ./deploy.sh --seed        same, plus db:seed --force. Runs the SEEDERS (permissions,
#                             roles, settings, PUSAT warehouse) — it does NOT copy your
#                             local data across. For that, see migrate-sqlite below.
#   ./deploy.sh --no-build    start stack without rebuilding images
#   ./deploy.sh migrate-sqlite  copy database/database.sqlite INTO the Docker database.
#                             This is the one that carries your local data across. It
#                             TRUNCATES every table it imports first, so the Docker copy
#                             is replaced wholesale, not merged.
#   ./deploy.sh pdf-check     verify the bundled Gotenberg PDF engine (health + conversion)
#   ./deploy.sh gotenberg     start/ensure a local Gotenberg engine for the dev server (:8000)
#   ./deploy.sh --help       print this usage
#   ./deploy.sh logs|status|down|shell|tinker
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ENV_FILE=".env.production"
COMPOSE=(docker compose --env-file "$ENV_FILE")

info() { printf '\033[36m==>\033[0m %s\n' "$*"; }
ok()   { printf '\033[32m ✓ \033[0m %s\n' "$*"; }
warn() { printf '\033[33m ! \033[0m %s\n' "$*"; }
die()  { printf '\033[31m ✗ \033[0m %s\n' "$*" >&2; exit 1; }

# The block comment at the top of this file documents usage, which helps nobody
# who has to open the file to go looking for it — and "--seed runs the seeders
# while migrate-sqlite carries your data across" is precisely the distinction
# people get wrong. Print it on demand instead.
usage() {
  sed -n '2,/^set -euo/p' "${BASH_SOURCE[0]}" | sed 's/^#\{0,1\} \{0,1\}//; $d'
  exit 0
}

# Read one key out of .env.production.
#
# Trailing ` # comment` is stripped before the quotes are, because this file is
# parsed by three different readers and only one of them ignores an inline
# comment: docker compose's --env-file drops it, Laravel's Dotenv keeps it, and
# a bare `cut -d= -f2-` keeps it too. A value like
# `GOTENBERG_URL=http://localhost:3000  # bundled` therefore reached Laravel as
# a string with the sentence attached. Comments now live on their own line, and
# this strips them anyway so a hand-edited file cannot drift back.
env_value() {
  grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -n 1 | cut -d'=' -f2- \
    | sed -e 's/[[:space:]]*#.*$//' -e 's/[[:space:]]*$//' \
          -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}

SEED=0
BUILD=1
CMD=deploy
for arg in "$@"; do
  case "$arg" in
    --seed) SEED=1 ;;
    --no-build) BUILD=0 ;;
    -h|--help|help) usage ;;
    *) CMD="$arg" ;;
  esac
done
case "$CMD" in
  deploy) ;;
  logs) exec "${COMPOSE[@]}" logs -f --tail=100 ;;
  status) exec "${COMPOSE[@]}" ps ;;
  down) exec "${COMPOSE[@]}" down ;;
  shell) exec "${COMPOSE[@]}" exec app sh ;;
  tinker) exec "${COMPOSE[@]}" exec app php artisan tinker ;;
  migrate-sqlite) ;;
  pdf-check) ;;
  gotenberg) ;;
  *) die "Unknown command '$CMD'. Try: ./deploy.sh --help" ;;
esac

# ---------- local Gotenberg engine for dev (localhost:8000 has no bundled engine) ----------
if [ "$CMD" = "gotenberg" ]; then
  if docker ps --format '{{.Names}}' | grep -qx gotenberg-local; then
    ok "gotenberg-local already running on :3000"
  else
    if docker ps -a --format '{{.Names}}' | grep -qx gotenberg-local; then
      docker start gotenberg-local >/dev/null
    else
      docker run --rm -d --name gotenberg-local -p 3000:3000 gotenberg/gotenberg:8 >/dev/null
    fi
    sleep 2
    ok "gotenberg-local started (dev server on :8000 can now render PDFs). Stop it later with: docker stop gotenberg-local"
  fi
  exit 0
fi

# ---------- prerequisites ----------
command -v docker >/dev/null 2>&1 || die "docker not found in PATH"
docker compose version >/dev/null 2>&1 || die "docker compose v2 required (not docker-compose v1)"

if [ ! -f "$ENV_FILE" ]; then
  warn "$ENV_FILE not found — creating it from .env.production.example"
  cp .env.production.example "$ENV_FILE"
  die "Fill in secrets in $ENV_FILE (APP_KEY, POSTGRES_PASSWORD, APP_URL), then run ./deploy.sh again"
fi

# ---------- required secrets ----------
if [ -z "$(env_value APP_KEY)" ]; then
  if command -v openssl >/dev/null 2>&1; then
    key="base64:$(openssl rand -base64 32)"
    printf '\nAPP_KEY=%s\n' "$key" >>"$ENV_FILE"
    info "APP_KEY was empty — generated one and appended to $ENV_FILE"
  else
    die "APP_KEY is empty in $ENV_FILE and openssl is unavailable. Generate it with: ${COMPOSE[*]} run --rm app php artisan key:generate --show"
  fi
fi

[ -n "$(env_value POSTGRES_PASSWORD)" ] || die "POSTGRES_PASSWORD is empty in $ENV_FILE"

APP_URL="$(env_value APP_URL)"
[ -n "$APP_URL" ] || die "APP_URL is empty in $ENV_FILE"

# 0.0.0.0 is a bind address, not a destination. Laravel builds every absolute
# URL from APP_URL, so a wildcard here lands in password-reset emails, in the
# callback URLs handed to Midtrans/Xendit, and in the public share-invoice link.
case "$APP_URL" in
  *//0.0.0.0*)
    die "APP_URL is $APP_URL. 0.0.0.0 is the address the server binds to, not one a browser can reach — every generated link would point at it. Use http://localhost, or your real hostname."
    ;;
esac

case "$APP_URL" in
  http://*)
    if [ "$(env_value SECURITY_BASELINE_ALLOW_HTTP)" != "true" ]; then
      warn "APP_URL is HTTP ($APP_URL). Payment webhooks (Midtrans/Xendit) need a public HTTPS URL."
      warn "For local HTTP testing, set SECURITY_BASELINE_ALLOW_HTTP=true in $ENV_FILE to silence the warning."
    fi

    # Refused, not warned. With a Secure session cookie over plain HTTP, browsers
    # refuse to store the cookie at all, so the XSRF-TOKEN never comes back and
    # every Inertia POST — login included — answers 419. The one exception is
    # http://localhost, which Chrome treats as a secure context, so this looks
    # completely healthy from the machine running the stack and is unusable from
    # a tablet on the LAN. Verified against this repo: same build, 200 on
    # /dashboard from localhost, 302 back to /login from the LAN address.
    if [ "$(env_value SESSION_SECURE_COOKIE)" = "true" ]; then
      die "APP_URL is HTTP ($APP_URL) but SESSION_SECURE_COOKIE=true. Browsers drop Secure cookies over plain HTTP, so nothing outside localhost can log in — set SESSION_SECURE_COOKIE=false in $ENV_FILE, or serve over HTTPS."
    fi
    ;;
esac

# ---------- database driver ----------
# docker-compose.yml runs postgres:17. .env.example defaults DB_CONNECTION to
# mysql, so carrying settings over without noticing yields an app container that
# boots fine and then fails every single query against the wrong driver.
DB_CONNECTION="$(env_value DB_CONNECTION)"
if [ -n "$DB_CONNECTION" ] && [ "$DB_CONNECTION" != "pgsql" ]; then
  die "DB_CONNECTION is '$DB_CONNECTION' but docker-compose.yml runs postgres:17. Set DB_CONNECTION=pgsql in $ENV_FILE."
fi

# PDF engine env sanity (soft): the bundled Gotenberg runs inside the app
# container on :3000, so that is the only address that resolves from in there.
if [ -n "$(env_value LARAVEL_PDF_DRIVER)" ] && [ "$(env_value LARAVEL_PDF_DRIVER)" != "gotenberg" ]; then
  warn "LARAVEL_PDF_DRIVER is '$(env_value LARAVEL_PDF_DRIVER)' — bundled Gotenberg requires 'gotenberg'"
fi
GOTENBERG_URL="$(env_value GOTENBERG_URL)"
if [ -n "$GOTENBERG_URL" ] && [ "$GOTENBERG_URL" != "http://localhost:3000" ]; then
  warn "GOTENBERG_URL is '$GOTENBERG_URL'. The engine is bundled in the app container and only reachable at http://localhost:3000 from inside it — any other value breaks PDF rendering at runtime, not at boot."
fi

# ---------- outgoing mail ----------
# The password-reset and email-verification routes both exist and both hand
# their link to the mailer, so a mailer that sends nothing means a forgotten
# password cannot be recovered at all.
MAIL_MAILER="$(env_value MAIL_MAILER)"
case "$MAIL_MAILER" in
  resend)
    # Selecting a provider with no credential is unambiguously broken, not a
    # default worth shipping: the first send throws.
    [ -n "$(env_value RESEND_KEY)" ] || die "MAIL_MAILER=resend but RESEND_KEY is empty in $ENV_FILE. Every send would throw. Get a key at resend.com/api-keys, or set MAIL_MAILER back to log."
    ;;
  smtp)
    [ -n "$(env_value MAIL_HOST)" ] || warn "MAIL_MAILER=smtp but MAIL_HOST is empty — sends will fail."
    [ -n "$(env_value MAIL_USERNAME)" ] || warn "MAIL_MAILER=smtp but MAIL_USERNAME is empty — sends will fail unless the server allows anonymous relay."
    ;;
  log|"")
    # Warned, not refused, and that is a deliberate line. `.env.production.example`
    # ships MAIL_MAILER=log because it is the honest default when no provider has
    # been chosen yet, so dying here would make a first `./deploy.sh` on a fresh
    # clone impossible — you could never reach the point of configuring anything.
    # The warning carries the consequence so it cannot be skimmed past.
    warn "MAIL_MAILER=log: nothing is sent. Password reset and email verification links land in the container log and nowhere else, so a forgotten password is unrecoverable by email."
    warn "Configure resend (RESEND_KEY) or smtp (MAIL_HOST/MAIL_USERNAME/MAIL_PASSWORD) in $ENV_FILE when you are ready."
    ;;
  *)
    warn "MAIL_MAILER='$MAIL_MAILER' — not a mailer Laravel ships with (smtp, ses, postmark, resend, sendmail, log)."
    ;;
esac

# ---------- build & run ----------
info "Building and starting containers (postgres 17, redis 7, app + bundled Gotenberg PDF engine, whatsapp gateway)..."
if [ "$BUILD" = "1" ]; then
  "${COMPOSE[@]}" up -d --build
else
  "${COMPOSE[@]}" up -d
fi

# ---------- wait for health ----------
APP_PORT="$(env_value APP_PORT)"; APP_PORT="${APP_PORT:-8080}"
info "Waiting for http://localhost:${APP_PORT}/up (Laravel health endpoint)..."
deadline=$((SECONDS + 300))
until curl -sf -o /dev/null "http://localhost:${APP_PORT}/up"; do
  [ "$SECONDS" -lt "$deadline" ] || die "App did not become healthy within 300s. Check: ${COMPOSE[*]} logs app"
  sleep 3
done
ok "App is healthy"

# ---------- bundled Gotenberg PDF engine (same container, port 3000) ----------
info "Waiting for the bundled Gotenberg PDF engine (in-container :3000)..."
deadline=$((SECONDS + 60))
until "${COMPOSE[@]}" exec -T app curl -sf -o /dev/null http://localhost:3000/health; do
  [ "$SECONDS" -lt "$deadline" ] || die "Gotenberg engine did not become healthy. Check: ${COMPOSE[*]} logs app (entrypoint auto-restarts it every 2s)"
  sleep 2
done
ok "Gotenberg PDF engine is ready"

# ---------- whatsapp gateway ----------
# `app` already declares depends_on: whatsapp service_healthy, so compose cannot
# start the app without the gateway being healthy first. This poll is a report,
# not a gate: WhatsApp being down degrades invoice delivery and CRM reminders,
# it does not take the till offline, so it must not fail an otherwise good deploy.
info "Checking the WhatsApp gateway (in-network http://whatsapp:3001)..."
WA_STATE="$("${COMPOSE[@]}" exec -T app curl -s --max-time 5 http://whatsapp:3001/status 2>/dev/null || true)"
case "$WA_STATE" in
  *'"connected":true'*) ok "WhatsApp gateway linked" ;;
  *connected*)          warn "WhatsApp gateway is up but not linked to a phone. Open /dashboard/settings/whatsapp and scan the QR; the login lives in the wa-session volume." ;;
  *)                    warn "WhatsApp gateway unreachable from the app container, so messages will not send. Check: ${COMPOSE[*]} logs whatsapp" ;;
esac

# ---------- how many accounts exist ----------
# `|| true` is required, not defensive noise. This script runs under
# `set -euo pipefail`, so a failing `docker compose exec` would abort the deploy
# right here — after the stack is already up, healthy and answering — turning a
# successful deployment red over a step that only prints a message.
count_users() {
  "${COMPOSE[@]}" exec -T app php artisan tinker --execute='echo \App\Models\User::count();' 2>/dev/null | tr -dc '0-9' || true
}

USER_COUNT="$(count_users)"

# ---------- first-install seeding ----------
if [ "$SEED" = "1" ]; then
  # Spelled out because this is the single most common misunderstanding here: --seed
  # runs the seeders, which build schema-adjacent fixtures (permissions, roles,
  # settings, the PUSAT warehouse). It never looks at database/database.sqlite, so
  # running it repeatedly will never move local data into the Docker database.
  info "Running seeders (permissions, roles, settings, PUSAT warehouse) — this creates no product, customer or transaction data."
  info "To copy your local database across instead, run: ./deploy.sh migrate-sqlite"
  "${COMPOSE[@]}" exec app php artisan db:seed --force
  USER_COUNT="$(count_users)"
fi

# Only speak up when there genuinely is nobody to log in as. This used to be an
# unconditional "Database was not seeded, run ./deploy.sh --seed" on every single
# deploy, telling an already-installed system to seed itself every time.
if [ "${USER_COUNT:-0}" = "0" ]; then
  warn "No accounts exist yet — UserSeeder does not create the default admin/cashier accounts in production, by design."
  warn "Open ${APP_URL}/setup and complete the wizard. It creates the first super-admin, already verified."
  warn "That verification is not cosmetic: every dashboard route requires 'verified', /setup closes itself once completed, and MAIL_MAILER=log means no verification email can rescue an unverified account."
  warn "Seeding does not import your local products, customers or transactions — that is ./deploy.sh migrate-sqlite."
fi

# ---------- one-off SQLite → PostgreSQL data migration ----------
if [ "$CMD" = "migrate-sqlite" ]; then
  [ -f database/database.sqlite ] || die "database/database.sqlite not found — nothing to migrate"
  info "Copying SQLite database + storage into the app container..."
  "${COMPOSE[@]}" cp database/database.sqlite app:/tmp/source.sqlite
  "${COMPOSE[@]}" cp docker/tools/sqlite-to-pg.php app:/tmp/sqlite-to-pg.php
  info "Running sqlite-to-pg conversion..."
  "${COMPOSE[@]}" exec app sh -c "cd /var/www/html && php /tmp/sqlite-to-pg.php /tmp/source.sqlite"
  "${COMPOSE[@]}" cp storage/app/public/. app:/var/www/html/storage/app/public/
  "${COMPOSE[@]}" exec app php artisan permission:cache-reset
  ok "SQLite data migrated. Verify the app, then clean up leftovers if desired: ${COMPOSE[*]} exec app sh -c 'rm -f /tmp/source.sqlite /tmp/sqlite-to-pg.php'"
  exit 0
fi

# ---------- PDF engine verification ----------
if [ "$CMD" = "pdf-check" ]; then
  "${COMPOSE[@]}" exec -T app sh -c '
    if curl -sf -o /dev/null http://localhost:3000/health; then
      echo "gotenberg health: OK"
    else
      echo "gotenberg health: FAILED"; exit 1
    fi
    printf "<html><body><p>pdf-check</p></body></html>" > /tmp/deploy-pdf-check.html
    if curl -s -o /tmp/deploy-pdf-check.pdf -F "files=@/tmp/deploy-pdf-check.html;filename=index.html" http://localhost:3000/forms/chromium/convert/html \
       && head -c 8 /tmp/deploy-pdf-check.pdf | grep -q PDF; then
      echo "chromium conversion: OK (valid PDF)"
    else
      echo "chromium conversion: FAILED"; exit 1
    fi
    rm -f /tmp/deploy-pdf-check.html /tmp/deploy-pdf-check.pdf
  '
  ok "PDF engine verified"
  exit 0
fi

ok "Deploy complete — $APP_URL"

# ---------- what this deployment actually is ----------
# A green deploy that tells you nothing about how the stack is configured is
# how a POS ends up running with mail pointed at a log file. Everything here is
# already known by this point in the script, so printing it costs one exec.
MAIL_NOTE=""
case "$MAIL_MAILER" in
  log|"") MAIL_NOTE=" (sends nothing)" ;;
  resend) MAIL_NOTE=" (RESEND_KEY set)" ;;
  smtp)   MAIL_NOTE=" (${MAIL_MAILER} via $(env_value MAIL_HOST):$(env_value MAIL_PORT))" ;;
esac

case "$WA_STATE" in
  *'"connected":true'*) WA_SUMMARY="linked (internal :3001, not published to the host)" ;;
  *connected*)          WA_SUMMARY="running, not linked — scan the QR in Settings" ;;
  *)                    WA_SUMMARY="UNREACHABLE — see: ${COMPOSE[*]} logs whatsapp" ;;
esac

printf '\n  Production configuration\n'
printf '    app url       : %s\n' "$APP_URL"
printf '    database      : %s (postgres:17)\n' "${DB_CONNECTION:-pgsql}"
printf '    mail          : %s%s\n' "${MAIL_MAILER:-log}" "$MAIL_NOTE"
printf '    from address  : %s\n' "$(env_value MAIL_FROM_ADDRESS)"
printf '    pdf engine    : gotenberg (bundled, in-container :3000)\n'
printf '    whatsapp      : %s\n' "$WA_SUMMARY"
printf '    accounts      : %s\n' "${USER_COUNT:-unknown}"
case "$APP_URL" in
  *localhost*)
    printf '    note          : APP_URL is localhost, so links in password-reset and verification\n'
    printf '                    emails only open on the machine running this stack.\n'
    ;;
  *)
    printf '    note          : emailed links point at %s.\n' "$APP_URL"
    ;;
esac
printf '\n'
printf '  status:   ./deploy.sh status\n  logs:     ./deploy.sh logs\n  pdf:      ./deploy.sh pdf-check\n  shell:    ./deploy.sh shell\n'
