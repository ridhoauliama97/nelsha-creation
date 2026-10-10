# AGENTS.md — Nelsha Creations (Nelsha Creations fork)

Open-source POS. Laravel 13 + Inertia 3.0 + React 19. Current version `v2.11.0` (`APP_VERSION` in `.env`/`.env.example`/`.env.production*` must match the git tag).

## Repo & Git

**Only push to the fork `Nelsha Creations`** (`git@github.com:ridhoauliama97/Nelsha Creations.git`). Remote `origin` (`aryadwiputra/point-of-sales`) is read-only upstream — the registered account gets 403. Don't waste time trying to push to `origin`.

**Branches:** `main` (production, protected, PR-only from `development`) · `development` (integration) · `feature/*` and `fix/*` branch off `development` · `release/X.Y.Z` cut from `development`, merged to `main` + tagged, then merged back to `development`. Never push directly to `main`.

Conventional Commits are required (`CONTRIBUTING.md`). CI gate, in this exact order: `vendor/bin/pint --test` → `npm run format:check` → `npm run build` → `npm run lint` → `php artisan test`. `npm run build` runs *before* the tests on purpose — the Vite manifest has to exist for `php artisan test`.

### Standing instruction — "commit this and merge to `main`" means deploy

**When the owner asks to commit and merge to `main`, run the whole sequence below without pausing to re-confirm each step.** This is a standing, explicit exception to "never push directly to `main`" above — every other request still follows the normal branch rules.

```bash
# 1. Pre-flight: the same gate CI runs, in the same order
vendor/bin/pint && vendor/bin/pint --test
npm run format:check && npm run lint && npm run build
php artisan test

# 2. Commit + push development
git checkout development
git add -A
git commit -m "type(scope): imperative summary"   # Conventional Commits, enforced
git push Nelsha Creations development

# 3. Merge into main + push main (this is what fires the CI/VPS deploy job)
git checkout main
git merge development            # plain merge: fast-forwards when not diverged, merge commit when they are. No --no-ff, no squash, no rebase
git push Nelsha Creations main
git checkout development          # leave the branch where the session started

# 4. Docker production build + deploy
./deploy.sh                       # validates .env.production, builds, up, waits healthy
./deploy.sh status                # confirm; `./deploy.sh ps` is NOT a valid subcommand
```

Always push `Nelsha Creations`, never `origin`. Then report back: the commit SHA now on `Nelsha Creations/main`, whether `./deploy.sh` passed its four hard config checks (`DB_CONNECTION=pgsql`, no `http://` `APP_URL` with `SESSION_SECURE_COOKIE=true`, no `0.0.0.0` `APP_URL`, non-empty `POSTGRES_PASSWORD`) and reached a healthy `/up`, and whether `deploy.yml`'s `Deploy to VPS` job ran — it **skips silently** when `secrets.VPS_HOST` is empty, so "CI is green" is not proof of a deploy.

It is *not* the same thing as the VPS deploy: pushing to `main` deploys `/var/www/Nelsha Creations.web.id` over SSH, while `./deploy.sh` builds the container stack on whatever machine runs it (needs a live Docker daemon). A request for "deploy production" means `./deploy.sh`; a request for "commit and merge to main" means both. If `.env.production` is missing, `deploy.sh` copies it from `.env.production.example`, may generate `APP_KEY`, and then **dies asking for `POSTGRES_PASSWORD` + `APP_URL`** — it does not deploy half-configured, so fill those in and re-run rather than working around it.

If `git push Nelsha Creations main` is rejected by branch protection, do not force it — push a branch and open a PR `development` → `main` instead, and say so.

## Stack

- **Backend**: Laravel 13 (`php ^8.3`; CI + Docker use 8.4), PHPUnit 12, Mockery, Faker
- **Frontend**: `@inertiajs/react ^3.0`, React 19, Vite 5, Tailwind 3 (`darkMode: "class"`). Single Vite entry `resources/js/app.jsx`; **no** `resolve.alias` in `vite.config.js` — use the `@/` path alias declared in `jsconfig.json`
- **Auth/RBAC**: Spatie Permission `^8.3` + Laravel Breeze (`^2.0`, **dev-only** — Breeze stubs are committed, so don't expect to re-run the installer)
- **API**: Sanctum `^4.0` at `/api/v1`; docs at `/docs/api` + `/docs/api.json` via `dedoc/scramble ^0.13`
- **PDF**: `spatie/laravel-pdf ^2.13`, Gotenberg driver (`LARAVEL_PDF_DRIVER=gotenberg`, `GOTENBERG_URL=http://localhost:3000`)
- **Exports/imports**: `maatwebsite/excel ^3.1`; barcodes `picqer/php-barcode-generator` + `jsbarcode`; QR is **server-rendered** via `simplesoftwareio/simple-qrcode`
- **Regions**: `laravolt/indonesia ^0.41` (`php artisan laravolt:indonesia:seed`)
- **Ziggy**: `tightenco/ziggy ^2.6` — the global `route()` comes from the `@routes` Blade directive in `resources/views/app.blade.php`. There is **no** `ziggy-js` npm package and no Ziggy Vite plugin; never `import route from 'ziggy-js'`
- **DB**: `.env.example` defaults to MySQL; local dev may use SQLite; production Docker uses PostgreSQL 17; tests use in-memory SQLite
- **i18n**: react-i18next, statically-imported JSON (`resources/js/i18n/index.js` + `locales/{id,en}.json`)
- **WhatsApp**: whatsapp-web.js in a separate Node service (`whatsapp-service/`, port 3001)
- **npm** is the package manager of record (`package-lock.json` committed, `bun.lock` gitignored); CI/deploy run `npm ci`

## Commands

```bash
# Setup
composer install && PUPPETEER_SKIP_DOWNLOAD=true npm install
php artisan key:generate && php artisan migrate --seed
php artisan laravolt:indonesia:seed    # provinces/cities/districts/villages
php artisan storage:link

# Dev — server + queue + pail + vite in one process
composer run dev                        # = php artisan dev (Laravel 13 DevCommand)
# PDF routes need an engine: ./deploy.sh gotenberg  (separate container on :3000)

# Test
php artisan test
php artisan test --filter=FooTest        # one class
php artisan test --filter=test_name      # one method
php artisan test tests/Feature/Foo.php   # one file

# Browser e2e — NOT in CI, run by hand. Needs a seeded DB and a server on :8123
npm run build && php artisan migrate --seed
php artisan serve --port=8123 &
npm run test:e2e                          # tests/e2e/translations.spec.js

# Format (PHP only — no pint.json, so the default `laravel` preset with no excludes)
vendor/bin/pint
vendor/bin/pint --test                   # what CI runs

# Build
PUPPETEER_SKIP_DOWNLOAD=true npm run build

# WhatsApp service (separate terminal)
cd whatsapp-service && npm install && npm start

# Artisan
php artisan inventory:reconcile [--fix]  # global vs pivot stock drift; --fix aligns products.stock
php artisan reorder:generate             # scheduled dailyAt 02:00
php artisan crm:sync-segments            # scheduled dailyAt 01:00
php artisan crm:generate-reminders       # scheduled dailyAt 01:15
php artisan scramble:cache | scramble:clear
```

Scheduling lives in `routes/console.php` (3 daily commands + Laravel's default `inspire`). `inventory:reconcile` is manual-only. Production must run `php artisan schedule:run` every minute — the Docker entrypoint installs that crontab; a bare VPS does not.

**Demo seeders are opt-in and destructive.** `SampleDataSeeder` truncates ~19 tables before reseeding. Use `DemoSeeder` (meta-seeder running DatabaseSeeder → UserSeeder → SampleDataSeeder → OperationalCoreSeeder → FeatureCoverageSeeder → FeatureDemoSeeder) for a full demo DB.

## Docker / Deploy

`./deploy.sh` is the entrypoint, not raw `docker compose`. Subcommands: `deploy` (default), `logs`, `status`, `down`, `shell`, `tinker`, `migrate-sqlite`, `pdf-check`, `gotenberg`. Global flags: `--seed` (runs `db:seed --force` in the container once it's up), `--no-build`. Separately, `ENABLE_SEED=true` in the container env makes `entrypoint.sh` seed on **every** boot — it works but is not in `.env.production.example`. Note `./deploy.sh ps` is advertised in the help text but is **not** a valid command — use `status`.

```bash
./deploy.sh                 # creates .env.production from the example, validates it, compose up --build
./deploy.sh --seed          # first install: also runs db:seed --force
./deploy.sh pdf-check       # verifies the bundled engine: /health + a real HTML→PDF conversion
```

- Required in `.env.production`: `APP_KEY`, `POSTGRES_PASSWORD` (compose hard-fails without it), `APP_URL`. `APP_PORT` defaults to 8080.
- **`deploy.sh` refuses to start on four misconfigurations, three of which produce a container that boots and then fails at runtime rather than at deploy time.** `DB_CONNECTION` other than `pgsql` (`.env.example` defaults to *mysql*, so settings carried over from dev produce an app that answers `/up` and then 500s on every query); an `http://` `APP_URL` with `SESSION_SECURE_COOKIE=true`; `0.0.0.0` as an `APP_URL`; and an empty `POSTGRES_PASSWORD`. The `GOTENBERG_URL` check stays a warning, but it now fires on *any* value other than `http://localhost:3000` — the old pattern matched only a literal `gotenberg:` and let a wrong port through.
- **`deploy.sh` runs under `set -euo pipefail`, so any bare command in it can redden an otherwise successful deploy.** The user-count helper ends in `|| true` for exactly this reason: without it a transient `docker compose exec` failure aborts the script *after* the stack is already up, healthy and answering. Keep `|| true` on anything that only reports.
- **`--seed` and `migrate-sqlite` are different operations and the confusion between them is the most common mistake here.** `--seed` runs `db:seed --force`, which creates schema-adjacent fixtures (permissions, roles, settings, the PUSAT warehouse). It never reads `database/database.sqlite`, so running it repeatedly will never move local data into the Docker database. `migrate-sqlite` is the one that copies a local SQLite file in, via `docker/tools/sqlite-to-pg.php` — and it **TRUNCATEs every table it imports before copying**, so the Docker copy is replaced wholesale, not merged. It skips `migrations`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches` and `failed_jobs`, and realigns id sequences afterwards.
- **Mail is validated too, with one deliberate asymmetry.** `MAIL_MAILER=resend` with an empty `RESEND_KEY` **dies** — picking a provider with no credential is unambiguously broken and the first send throws. `MAIL_MAILER=log` only **warns**, because `.env.production.example` ships `log` as the honest default when nobody has chosen a provider yet, and dying there would make a first `./deploy.sh` on a fresh clone impossible. Do not "fix" that by making `log` fatal.
- **Every successful deploy prints a production-configuration block** — app url, database, mailer, from address, PDF engine, account count — and says explicitly when `APP_URL` is localhost, because that decides whether an emailed password-reset link is openable anywhere but the machine running the stack.
- **`./deploy.sh --help` prints the usage block**, which used to exist only as a comment at the top of the file.
- **`./deploy.sh` is quiet about accounts once the install is real.** It used to print "Database was not seeded, run ./deploy.sh --seed" on *every* deploy, telling an already-installed system to seed itself every time. It now counts users and only speaks up when there are genuinely none.
- Services: `app` (php-fpm + nginx + Gotenberg + crond + queue worker, **one container**), `postgres:17-alpine`, `redis:7-alpine`, and **`whatsapp`** (the whatsapp-web.js gateway, see below).
- **`whatsapp` is a compose service, built from `whatsapp-service/Dockerfile` with `context: ./whatsapp-service`.** Three things about it are load-bearing:
  - **Its port is not published.** `server.js` has *no authentication whatsoever* — `/send` will message anyone who asks. Publishing 3001 would let anyone on the LAN send WhatsApp as the business. The app reaches it as `http://whatsapp:3001` and proxies `/status` — including the login QR — through the authenticated `/dashboard/settings/whatsapp` routes, so nothing is lost by keeping it internal.
  - **`PUPPETEER_SKIP_DOWNLOAD` must never be set in that build.** whatsapp-web.js depends on puppeteer, which downloads Chrome during `npm ci`; skip it and the image builds fine then fails at runtime with "Could not find Chrome". The root `Dockerfile` still carries a vestigial prefix of its own — do not copy it across.
  - **`server.js` auto-starts the client on boot, clears stale Chromium locks, and catches `initialize()`** — all three are load-bearing and each was a production failure. `createClient()` used to be reachable only from `POST /start`, so any restart left the gateway answering `connected:false` until someone opened the settings page; invoices and CRM reminders then silently sent nothing. Chromium writes `SingletonLock`/`SingletonSocket`/`SingletonCookie` into its profile, which is the volume, so after a recreate the hostname in the lock no longer exists and Chromium exits with code 21 — and `client.initialize()` had no `.catch()`, so that took the whole Node process down, docker restarted the container, and it failed identically on the next boot. The lock files are now removed before launch, which is safe only because this service runs exactly one Chromium; a second one would make that data-corrupting. `WA_AUTO_START=false` disables the boot restore, `WA_RETRY_MS` sets the retry delay, and `/status` gained an `error` field so a failed launch is visible in the dashboard instead of leaving "starting" on screen forever.
  - **The session volume is `/app/session`, not `.wwebjs_auth`.** `server.js` uses `LocalAuth({ dataPath: './session' })`. The volume that used to be in compose pointed at `.wwebjs_auth` inside the *app* container — a path this code never writes to — so the WhatsApp login was lost on every restart and demanded a fresh QR scan.
- **`wa_service_url` lives in the `settings` table, not the environment.** `WhatsAppService::baseUrl()` reads `Setting::get('wa_service_url')`; the `WA_SERVICE_URL` env var was never read and has been removed from `.env.production*` so it cannot be mistaken for the real switch. Its Docker value is `http://whatsapp:3001` — `host.docker.internal:3001` was never reachable from inside the app container, which is why the feature looked dead in Docker.
- There is **no** `gotenberg` service and no healthcheck on `app` — `deploy.sh` polls the `/up` health route and `:3000/health` itself. The `whatsapp` service *does* have a healthcheck, because `app` declares `depends_on: whatsapp: service_healthy`.
- Gotenberg binaries are copied from a `gotenberg/gotenberg:8` build stage (floating tag, not pinned). Only the Chromium route works; `pdftk`/`unoconverter` are placeholder binaries (no Java/LibreOffice in the image).
- The `apk add chromium perl perl-image-exiftool qpdf` layer is deliberately **separate** from the `docker-php-ext-install` layer in the `Dockerfile`. Merging them invalidates the ~14-minute extension-compile cache.
- `entrypoint.sh` order: chown → wait for DB → `package:discover` → `config:cache` → `route:cache` → `view:cache` → `migrate --force` → (`db:seed` if `ENABLE_SEED`) → symlink `public/storage` → crontab → Gotenberg restart loop → `queue:work` → nginx → php-fpm.
- **`crond`, `queue:work` and Gotenberg are each supervised by their own `while true` loop, and every command inside those loops ends in `|| true`.** Both halves are load-bearing. The script runs under `set -e`, so a non-zero exit from a supervised command tears down the whole subshell before it reaches its `sleep` and the restart never happens — Gotenberg's loop had exactly that flaw and survived only because Gotenberg had not crashed yet. Separately, `queue:work` carries `--max-time=3600`, which Laravel treats as a clean stop (`WorkerStopReason::MaxTimeExceeded` → exit 0), so without the loop the worker walked away an hour after boot and queued work sat in the `jobs` table forever. Nothing implements `ShouldQueue` today, so that was a landmine rather than an outage — check before assuming there is queued work to lose. `crond` uses `-f`, not `-b`: inside a subshell already backgrounded with `&`, `-b` returns immediately and the loop spawns a new `crond` every two seconds.
- **`SESSION_SECURE_COOKIE=false` is not optional over plain HTTP.** With a `Secure` session cookie on an `http://` `APP_URL`, browsers refuse to store the cookie at all, `XSRF-TOKEN` never comes back, and every Inertia POST — login included — answers **419**. `http://localhost` hides it completely, because Chrome treats localhost as a secure context and does send the cookie: verified on one build, `/dashboard` returned 200 from localhost and 302 back to `/login` from the LAN address. A tablet on the LAN is the real client, so test there. `deploy.sh` now refuses to deploy that combination rather than warning.
- **`APP_URL` must be a URL a browser can reach, not `0.0.0.0`.** Laravel builds every absolute URL from it, so a wildcard lands in password-reset emails, in the callback URLs handed to Midtrans/Xendit, and in the public share-invoice link. `deploy.sh` rejects it.
- **`.env.production` is parsed by three readers that disagree about inline comments**: `docker compose --env-file` drops a trailing `# comment`, Laravel's Dotenv keeps it, and a naive `cut -d= -f2-` keeps it too. That is how `GOTENBERG_URL` once reached the container as `http://localhost:3000  # bundled in the app container`. `deploy.sh`'s `env_value()` now strips trailing comments itself, and comments in `.env.production*` live on their own line. Do not reintroduce `KEY=value  # note`.
- **Counting processes in the container: `pgrep -f queue:work` is useless here.** Its own command line contains the pattern, so it matches itself and reports a worker that died an hour ago. Read `/proc/*/cmdline` — and match on `php artisan queue:work`, because the supervising `su -s /bin/sh www-data -c "...queue:work..."` process contains that string too and inflates the count to 2.
- `.dockerignore` excludes `whatsapp-service`, `docs`, `*.md`, `public/build`, and `database/database.sqlite` — but `Dockerfile` still `COPY . .` afterwards, so build artifacts come from the `node-build` stage only.
- Migrating a local SQLite DB into the stack: `./deploy.sh migrate-sqlite` (wraps `docker/tools/sqlite-to-pg.php`, skips `migrations`/`sessions`/`cache`/`jobs`, realigns sequences, then `permission:cache-reset`).

## CI

Two workflows. They cover the same ground on purpose:

- **`.github/workflows/build.yml`** — push to `main`/`development` + all PRs. PHP 8.4, Node 22, `pdo_sqlite`. Order: `composer install` → `npm ci` → `cp .env.example .env && key:generate` → **`vendor/bin/pint --test`** → **`npm run format:check`** → **`npm run build`** (before tests, so the Vite manifest exists) → **`npm run lint`** → **`php artisan test`**. This is the workflow that gates a PR. A second parallel job builds the Docker image with `push: false`.
- **`.github/workflows/deploy.yml`** — push/PR to `main`. Its `ci` job is now **the same gate as `build.yml`**: `composer validate` → `composer install` → `npm ci` → `cp .env.example .env && key:generate` → `vendor/bin/pint --test` → `npm run format:check` → `npm run build` → `npm run lint` → `php artisan test`. Before Oct 2026 it ran only `composer validate` + installs + `npm run build`, so a green `deploy.yml` did not mean tests passed. **Keep the two files' step lists identical** — that divergence is the whole bug.
- The `deploy` job is gated on `push` to `main` **and** a guard step that skips gracefully when `secrets.VPS_HOST` is empty. It SSHes to `/var/www/Nelsha Creations.web.id` (Node 24.15.0 via nvm, `php8.4 artisan migrate --force`) and fails the job unless `https://Nelsha Creations.web.id/` returns 200.
- **Deployment order is load-bearing: build assets *before* `migrate`.** Vite fingerprints every bundle, so freshly-checked-out code asks for a filename that does not exist until `npm run build` finishes. The old order (`migrate` first, build second) left a ~2-minute window where a normal page load returned a blank screen. Sequence is now checkout → composer → `npm ci && npm run build` → `migrate --force` → caches → `queue:restart` → reload php-fpm.
- **Deploys are serialised by a job-level `concurrency: {group: deploy-production, cancel-in-progress: false}`.** Job-level, not workflow-level — a workflow-level group would also put pull-request CI behind a production deploy. Two pushes arriving mid-deploy queue instead of interleaving two checkouts on one web root.
- **The deploy verifies which commit it deployed.** `TARGET_SHA` is forwarded as a step-level env var (`env:` + `envs:`, *not* an input, and not interpolated into the script body), the server compares `git rev-parse HEAD` against it, and the success line prints the SHA. The health check retries 10× over 30s instead of curling once — `systemctl reload php8.4-fpm` plus an opcache reset is not instant, and the single curl was a coin flip. An `ERR` trap prints a rollback command naming the previous SHA.
- **`git clean -fd` in the deploy script must never become `-fx`.** `.env`, `storage/` and `public/build` are gitignored and carry the deployed configuration, uploads and built assets.
- **Production caches its config and views** — `config:cache` + `view:cache` in the deploy script, `config:cache` in the Docker entrypoint. That is why `route:cache` is still left off (`php artisan optimize` is off for the same reason, and it pulls in `route:cache` and `event:cache`). It also means **`env()` returns null everywhere outside `config/`** — see the guard test below.

## Testing

`phpunit.xml` forces a hermetic environment: `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `QUEUE_CONNECTION=sync`, `CACHE_STORE=array`, `SESSION_DRIVER=array`, `MAIL_MAILER=array`, `BCRYPT_ROUNDS=4`. Two suites only — `tests/Unit` and `tests/Feature` (65 `*Test.php` files). Don't assume MySQL/PostgreSQL features in tests.

`tests/TestCase.php` calls `Pdf::fake()` in `setUp()`, so **no test ever renders a real PDF** and nothing needs Gotenberg. It also exposes `botGuardPayload()` and `recentlyConfirmedSession()` helpers — use them instead of hand-rolling honeypot/`auth.password_confirmed_at` payloads — and pins `Accept-Language: id` as a default header. That pin matters: Symfony's `Request::create` seeds `en-us,en;q=0.5` on every request the test client makes, so without it every locale-blind test asserts against **English** while `SetLocale`'s documented default for a visitor with no preference is `id`. A per-request header still wins over it, so the language tests stay explicit.

Conventions:

- `RefreshDatabase` on every test class; seed `PermissionSeeder → RoleSeeder → UserSeeder` first
- Test users: `admin.nelsha@gmail.com` (super-admin) / `cashier.nelsha@gmail.com` (cashier), password `password`, already verified by `UserSeeder`
- Call `markEmailAsVerified()` before `actingAs()` on HTTP tests
- `PUSAT` warehouse: `type='main'`, `is_active=true`, `sort_order=0`
- **Set `tax_rate=0`** on test `Product::create` or PPN changes `grand_total`
- Warehouse stock: `$product->warehouses()->attach($id, ['stock' => N])`
- Open a shift: `app(CashierShiftService::class)->openShift($cashier, $cashier, $openingCash, null, $warehouse->id)`
- PHPUnit 12: **no `$faker` property** — use `static int $seq` counters or `uniqid()`
- API tests: `Sanctum::actingAs($user, ['*'])` or a real token. `TransientToken` does **not** bypass the `abilities` middleware
- **No JS unit test runner, and CI never runs the one e2e suite.** Playwright exists (`playwright.config.js`, `npm run test:e2e`) but is used only by hand: `tests/e2e/translations.spec.js` needs `php artisan migrate --seed` + `npm run build` + `php artisan serve --port=8123` and logs in as `admin.nelsha@gmail.com`. It is in no workflow, no npm script CI calls, and no doc. Everything else is `npm run build` + ESLint only

Because there is no JS test runner, several classes are instead **guard tests over the source tree** — pure `PHPUnit\Framework\TestCase`, no `RefreshDatabase`, no HTTP. They fail with a `file:line` you can act on, which is the whole point: `TranslationCatalogTest` (locale parity), `PublicPageTranslationsTest` (key parity + dynamic item counts + locale-independent anchor ids), and `ConfigCacheSafetyTest`. The last one scans `app/`, `bootstrap/`, `database/` and `routes/` for an `env(` call — legal in `config/`, and a silent production-only bug anywhere else, because production runs `config:cache`. Its regex uses a `(?<![\w$])` lookbehind so `getenv(` does not match.

## JS Lint & Format (added Sept 2026)

ESLint 9 flat config (`eslint.config.js`) + Prettier 3 with `prettier-plugin-tailwindcss`.

```bash
npm run lint            # eslint resources/js — exits non-zero on errors
npm run lint:fix        # autofix (unused imports, hasOwnProperty, unescaped entities)
npm run lint:strict     # same + --max-warnings=0  ← aspirational gate, NOT yet clean
npm run format          # prettier --write  (169 files still non-compliant)
npm run format:check    # verify only
```

- **Pinned to ESLint 9 deliberately** — `eslint-plugin-react@7.37.5` declares peer `eslint ^3..^9.7`; ESLint 10 exists but the plugin doesn't support it yet. Bump both together or the install fails with ERESOLVE.
- `react/no-children-prop` is **off**: `Page.layout = (page) => <Layout children={page} />` is this repo's convention across ~88 pages, not a defect.
- The React Compiler-era rules (`set-state-in-effect`, `immutability`, `static-components`, `preserve-manual-memoization`) are pinned to `warn` — noisy for Inertia prop→state syncing. Promote to `error` when the backlog clears.
- `no-unused-vars` is a `warn` with `^_` escape hatches. Cleared to **1** in Sept 2026 (was 65): dead imports, dead `catch (e)` bindings, write-only `useState` in-flight trackers (`updatingCartId`, `removingItemId`, `pendingSyncCount` in `Transactions/Index`), and an entirely dead `refreshPendingCount` chain were removed. The one holdout is `handlePrintSingleBarcode` in `Products/Index` — real groundwork, no button ever wired to it.
- **Two `static-components` warnings were real bugs, not noise.** `NotificationList` was defined *inside* `Notification.jsx`'s render, so it was a fresh component type every pass and React remounted the list (losing scroll position) on each parent render. Fixed by calling it as a plain function — the same convention `Utils/Menu.jsx` already uses.
- Prettier ran once (Sept 2026, 169 files) as a dedicated formatting-only commit. `format:check` is clean and enforced in CI — run `npm run format` before pushing.
- **CI runs `npm run lint`, not `lint:strict`.** As of Sept 2026: **0 errors, 74 warnings** (from 141). Every remaining warning is a React Compiler-era rule across 27 files — 37 `set-state-in-effect`, 32 `exhaustive-deps`, 4 `immutability`, 1 `no-unused-vars`. These need real refactors, not config, and **CI has no JS test runner**, so `npm run build` proves only that the code compiles — a behaviour refactor here is unverifiable by CI unless you run the Playwright suite by hand. Flip to `lint:strict` only once those are genuinely fixed and manually exercised.

### Traps ESLint surfaced in this repo

- **`carts` is an Inertia prop, not local state.** `Transactions/Index.jsx` has no `setCarts` — the cart lives server-side. Clear it with `router.reload({ only: ["carts", "carts_total"] })`, never a setter. This crashed the offline-queue path until Sept 2026.
- **No `<meta name="csrf-token">` and no `@csrf` exist in any view.** Laravel's CSRF token is only available via the `XSRF-TOKEN` cookie. Any native `form.submit()` must read + `decodeURIComponent` it and post it as `_token`, or the request 419s. `Public/TransactionDetail.jsx` does this for the gateway hand-off.
- **The payment gateway returns an external redirect**, so `Public/TransactionDetail.jsx` must use a native form, not `router.post` — Inertia would intercept the response.
- Hooks must sit above any early return. `Pagination.jsx` and `TextInput.jsx` both violated this; `TextInput` now always calls `useRef` and merges the forwarded ref with `useImperativeHandle`.

## Backend Architecture

- **`app/Http/Controllers/Apps/`** (35 files) — dashboard web controllers per module. **`Api/`** (8) — REST. Root (16) + `Auth/` (9) + `Reports/` (3).
- **Six controller basenames exist in two namespaces** — always check the import: `DineOrderController` (root = public guest ordering vs `Apps/` = dashboard accept/reject), plus `ProductController`, `CustomerController`, `CategoryController`, `SupplierController`, `WarehouseController` (`Apps/` vs `Api/`).
- **`app/Services/`** — 22 services + 3 in `Services/Payments/` (`PaymentGatewayManager`, `MidtransGateway`, `XenditGateway`). Pricing, loyalty, batches (FEFO), stock, CRM, WhatsApp, and thermal-print logic all live here, not in controllers.
- **Observers** (`AppServiceProvider`): `Transaction`, `StockMutation`, `Receivable`, `Payable` — all on **`created`**, not `saving`. `TransactionObserver` defers with `DB::afterCommit()` when inside a transaction and fires low-stock checks per product. Don't add a `saving` expectation.
- `AppServiceProvider` also: defines the `api` rate limiter (`API_RATE_LIMIT_PER_MINUTE`, default 120, keyed by user id else IP), the `viewApiDocs` gate (public unless `SCRAMBLE_DOCS_TOKEN` is set), a `Failed` login listener that notifies super-admins (5-minute cache throttle keyed `email+ip`), and a boot-time `ProductionSecurityBaseline::issues()` warning log.
- **`routes/web.php`** — ~248 routes under the `/dashboard` group (`auth` + `verified`). Public/token routes: `/setup`, `/fitur`, `/dokumentasi` + `/dokumentasi/{slug}`, `/roadmap`, `/kontribusi`, `/share/transactions/{invoice}?token=`, `/portal/transactions/{invoice}`, `/language/switch`, `/dine/{token}` + `/dine-order/{accessToken}`. Health check is `/up` (`bootstrap/app.php`).
- **`routes/api.php`** — `/api/webhooks/{midtrans,xendit}` (public, signature-verified), `/api/v1/auth/{login,register,me,logout}`, 5 `apiResource` master-data sets, `/api/v1/pos/*`.
- **Inertia shared props** — `HandleInertiaRequests.php` is appended to the web group and shares auth + permissions, four notification lists, aging summaries, active shift, store profile, printer settings, security warnings, `locale.{current,available,names}`, and `appVersion`.

### Documentation reader

The markdown in `docs/` is rendered by the app itself, twice over: openly at `/dokumentasi` (`documentation.*`) and inside the dashboard at `/dashboard/documentation` (`docs.*`). Only the layout and route names differ — `DocumentationController::page()` builds the catalogue, HTML, TOC, and prev/next once for both audiences, so the two cannot drift.

- **`app/Support/Documentation/DocsRepository.php`** — scans `docs/` for `*.md` and returns the catalogue. `CATEGORIES` is a **curated reading order, not an allowlist**, and its keys are locale-independent ids the interface translates under `documentation.categories.*` — never titles. Anything on disk the map forgets is appended to the `unlisted` bucket, so adding `docs/features/foo.md` shows up immediately instead of 404ing. `docs/superpowers/` is excluded via `config('documentation.ignored_prefixes')`.
- **`app/Support/Documentation/MarkdownRenderer.php`** — CommonMark with `html_input: strip` and `allow_unsafe_links: false` (so no raw markup in a doc can become a tag or a `javascript:` URL). A `DocumentPreRenderEvent` listener does three things the raw output cannot: rewrite relative `.md` links to in-app documentation URLs, lift the generated table of contents out of the tree (it is inserted at the top of the document, and must be `detach()`ed before render or it appears as a bullet list above the article), and set `loading="lazy"`/`decoding="async"` on images via `attributes/` — `ImageRenderer` reads whatever sits there, and `docs/screenshots.md` alone puts 33 full-size PNGs on one page.
- **`TableExtension` is not optional.** GFM tables are not CommonMark core, and most of `docs/` *is* tables (`feature-index.md` is nothing else). Without it they rendered as a `<p>` of literal pipes. `ScrollableTableRenderer` then wraps each one in `<div class="docs-table-scroll" tabindex="0">`; the `tabindex` is what makes the horizontal scroll keyboard-reachable, so the focus ring styled in `DocsArticle`'s `PROSE` is required rather than decorative. The wrapper carries a plain class so PHP never has to know about Tailwind.
- **Slugs keep their folder** (`features/dine-in`), so both routes need `->where('slug', $docSlugPattern)` — a shared `$docSlugPattern` variable at the top of `routes/web.php`, captured by `use` in the dashboard group closure.
- **`docs/` must be in the Docker image, and `.dockerignore` was quietly preventing it.** Both readers listed nothing in production — not an error, not a 500: `DocsRepository` returns `[]` when the directory is missing, so `/dokumentasi` and `/dashboard/documentation` both rendered 200 with a blank catalogue and said nothing in the logs. `.dockerignore` matched the tree twice over, via a bare `docs` and via `*.md`. Either `!docs` or `!docs/**/*.md` alone reincludes it — verified against Docker itself, not assumed — and both are listed so tidying one away cannot silently undo the fix. `DockerImageContentsTest` evaluates the real rules against the real files, and also asserts `README.md`/`CONTRIBUTING.md`/`SECURITY.md` stay excluded so that deleting `*.md` outright fails CI rather than shipping every README. The 33 screenshots are *not* in `docs/`; they live in `public/screenshots/`, which is not ignored, so image paths were never the problem — only the markdown was missing.
- **`find()` is the traversal guard.** A slug is accepted only by matching the directory scan, so `../../composer.json` cannot resolve, and no request input is ever concatenated onto the docs path. Same rule for markdown links: a target is only rewritten when it names a slug the scan found, otherwise the link is left exactly as the author wrote it.
- **Relative image paths resolve against the web root**, because `docs/` is not a public directory. `docs/screenshots/x.png`, `public/screenshots/x.png`, and `screenshots/x.png` all land on `/screenshots/x.png` — which is where `public/screenshots/` actually lives.
- The leading `# H1` is pulled out of the body (the page header renders the title), and the `Kembali ke indeks dokumentasi` line every feature doc opens with is dropped, since the reader has its own index.
- **Never split doc lines with `\R`** and no `/u` flag: `\R` matches the raw byte `0x85`, which is a UTF-8 continuation byte, so it cuts multi-byte characters in half. That made `docs/feature-index.md` fail CommonMark's encoding check and 500. Use `/\r\n|\r|\n/`.
- **No permission middleware** on either route — only the dashboard group's `auth` + `verified`. The sidebar entry in `Utils/Menu.jsx` therefore hard-codes `permissions: true` instead of calling `hasAnyPermission`, and the reader stays reachable by a cashier with no permissions at all.
- **The repository's memo is keyed by locale, not a single slot.** Laravel memoises the controller instance on the `Route`, so under any process that serves more than one request per container (the test suite, Octane) a single-slot memo pins the catalogue to whichever locale the first request resolved and serves it to everyone after. Same reason `readIn()` in the docs test must state `Accept-Language` on every call: Symfony's `Request::create` seeds `en-us,en;q=0.5`, so a plain `$this->get()` silently reads in English.

### Documentation localisation

The documents themselves are localised by **parallel tree**, not front matter: `docs/` is the source locale (`id`) and every other locale mirrors it under `docs/<locale>/`, so `docs/features/dine-in.md` and `docs/en/features/dine-in.md` are one document sharing one slug.

- Config: `source_locale` (`id`), `locales` (`id`, `en`), `path`, `ignored_prefixes`. The source tree deliberately has **no** `id/` folder — renaming 38 files buys symmetry nobody needs.
- **A top-level folder named after a configured locale is skipped by the source scan.** Without that rule `docs/en/features/dine-in.md` becomes a second document called `en/features/dine-in` in the unlisted bucket. Only *top-level* folders count, so an ordinary `docs/features/en-notes.md` is still a document.
- A document with no translation in the requested locale falls back to the source and carries `translated: false`, which the reader turns into a "not translated yet" banner. The index carries `untranslated` (a count) and shows one banner rather than a badge on all 38 cards.
- Language is a property of the **reader**, not the URL — taken from whatever `SetLocale` already resolved (user > session > cookie > Accept-Language), so the two copies never disagree. There is no `?lang=` parameter.
- `Components/Documentation/DocsLanguageSwitcher.jsx` is **not** the dashboard's `LanguageSwitcher`. That one swaps the client language and stops, which is right for chrome and wrong here: the document body is server-rendered HTML, so it would leave an English reader staring at an Indonesian page. This one does the same three steps (i18next, cookie, background POST to `language.switch`) and then `router.reload()`s so the server re-renders the markdown.
- `test_every_shipped_document_exists_in_english` fails when a new `docs/*.md` lands without a `docs/en/` counterpart. That is the point — a new document is not "done" until it is translated.

### Inventory model

`product_warehouse.stock` is the operational source of truth; `products.stock` is a global aggregate. **Both must be written in the same `DB::transaction`**, with `lockForUpdate()` on the affected pivot rows. Every mutation path (checkout, transfer, receiving, return, opname, payment) already follows this — don't add a new one that skips it. `inventory:reconcile --fix` repairs drift after manual data edits.

### Seeder chain & first install

`DatabaseSeeder` runs, with `PermissionRegistrar::forgetCachedPermissions()` before and after (order matters — `UserSeeder` needs roles to exist):

```text
PermissionSeeder → RoleSeeder → UserSeeder → PaymentSettingSeeder → DineInSettingsSeeder
```

then creates the `PUSAT` warehouse (`firstOrCreate`), points `Setting setup_warehouse_id` at it, and back-fills `product_warehouse` from `products.stock`.

`UserSeeder` creates `admin.nelsha@gmail.com` and `cashier.nelsha@gmail.com` (password `password`, pre-verified — seeders run under `Model::unguarded()`, so `email_verified_at` persists despite not being in `$fillable`) and **returns early in production**.

The `/setup` wizard stays reachable while `Setting::app_setup_completed` is false (`/` redirects there). **It marks the account it creates as verified** (`markEmailAsVerified()`, since `email_verified_at` is not fillable), and that is load-bearing rather than a convenience: `UserSeeder` creates nothing in production, so the wizard is the only way into a fresh install, and it closes itself by setting `app_setup_completed` — after which `EnsureNotInstalled` blocks `/setup` permanently. Every dashboard route requires `verified`, so an unverified bootstrap user would be bounced to the verification notice with no second account, no second visit to `/setup`, and no email to click under `MAIL_MAILER=log`. `SetupWizardTest::test_the_user_the_wizard_creates_can_actually_reach_the_dashboard` locks that down.

Users created from the **admin user form** still get **no** `email_verified_at`, and dashboard routes still require `verified`. That is not a lockout — an existing admin can still reach the form — but the new account cannot sign in until someone sets it. Read the link out of `storage/logs/laravel.log` (`MAIL_MAILER=log`) or set it by hand.

### Middleware

| Alias | Class | Applied to |
| --- | --- | --- |
| `role` | Spatie `RoleMiddleware` | — |
| `permission` | Spatie `PermissionMiddleware` | every dashboard route |
| `role_or_permission` | Spatie `RoleOrPermissionMiddleware` | — |
| `step_up` | `EnsureRecentPasswordConfirmation` | sensitive create/update/delete: roles, users, payment settings, bank accounts, payment confirm |
| `active_shift` | `EnsureActiveCashierShift` | all POS cart/hold/checkout actions (422 for JSON, redirect otherwise) |
| `bot.guard` | `EnsureBotGuard` | login/register/forgot-password (honeypot + submit timer) |
| `registration.enabled` | `EnsurePublicRegistrationEnabled` | `/register` — 404s unless `config('security.auth.public_registration')` |
| `setup.notinstalled` | `EnsureNotInstalled` | `/setup` only; redirects to login once setup completes |
| `abilities` | Sanctum `CheckAbilities` | API master-data resources only |

Web group **appends** `SetLocale`, `SecureHeaders`, `EnforceAbsoluteSessionLifetime`, `HandleInertiaRequests`, `AddLinkHeadersForPreloadedAssets`. API group **prepends** `SetLocale`.

`step_up` and `EnforceAbsoluteSessionLifetime` read `config('auth.password_timeout')` — **not** `config('security.session.recent_password_timeout')`, which is defined in `config/security.php` but never read. Set the former.

Exception rendering (`bootstrap/app.php`): `AuthenticationException` → JSON 401 when `expectsJson()` or the path is `api/*`, otherwise redirect to login; `MissingAbilityException` → JSON 403; validation stays the Laravel 422. The custom Inertia `Error` page renders only for statuses 401/403/404/419/429/500/503 **and** only when `APP_DEBUG=false`.

### API abilities

`abilities` middleware mirrors Spatie permission names:

| Route | Ability |
| --- | --- |
| index, show | `{module}-access` |
| store | `{module}-create` |
| update | `{module}-edit` (products/customers/categories) or `{module}-update` (**warehouses**) |
| destroy | `{module}-delete` |
| suppliers (all five verbs) | `suppliers-access` |

`/api/v1/auth/*` and `/api/v1/pos/*` are auth-only. Abilities are stamped onto the token at login from Spatie permissions plus `user:read`; public registration mints a token with only `user:read`.

### Route naming

- `Route::resource('/settings/price-lists', …)` names routes after the **last path segment only** (`price-lists.index`) because Laravel's `prefixedResource` splits the slash-prefixed name. `/settings/warehouses` and `/settings/units` pass explicit `->names('settings.x')`. Sidebar links to `route('price-lists.index')` — don't "fix" it.
- Profile: `/dashboard/profile` (not `/apps/profile`)
- Public invoice: `/share/transactions/{invoice}?token={access_token}`

## Frontend

**The design system is `resources/js/Components/Dashboard/`** — `Input`, `TextArea`, `Select`, `InputSelect`, `ListBox`, `Checkbox`, `Search`, `Modal`, `Table` (compound: `Table.Card/Thead/Tbody/Th/Td/Empty`), `Pagination`, `Button`, `Navbar`, `Sidebar`, `Notification`, `ImageDropzone`, `ImageCropper`. Everything else under `resources/js/Components/` is a Laravel Breeze stub used only by auth pages, including a **second, different** `Modal.jsx`. There is no `Badge`, `DataTable`, `Tabs`, or date-picker component — dates use native `<Input type="date">`.

- **`Components/Shared/` is the only non-dashboard `Components/` folder**, and it holds exactly two files: `LanguageSwitcher.jsx` and `ThemeToggle.jsx`. Both moved out of `Components/Dashboard/` because three layouts need them (dashboard navbar, POS layout, public navbar) and importing a dashboard component from a public page inverts the boundary. **There must be exactly one `LanguageSwitcher.jsx`** — two copies of `setLanguage` + the `language.switch` POST is precisely how the docs reader ended up swapping the client language while the server-rendered page stayed in the old one. `PublicPageTranslationsTest::there_is_exactly_one_language_switcher_component` walks the tree and enforces it. `ThemeToggle` is the dashboard navbar's old inline button, extracted so its missing `aria-pressed` got fixed in one place instead of two.

- **Error prop name is inconsistent and fails silently.** `Input`, `TextArea`, `InputSelect`, `ListBox`, `Checkbox` take **`errors`** (plural, a string). `Select` and `ImageDropzone` take **`error`** (singular). Passing `error` to `Input` spreads an unknown DOM attribute and renders no message. This shipped as a real bug in 6 DineIn Area/Table fields (fixed Sept 2026) — check the component's signature before writing a call site.
- **`Utils/Menu.jsx` default-exports `Menu()`, a plain function — not a component.** `Sidebar.jsx`, `Navbar.jsx`, and `AuthDropdown.jsx` call it as `Menu()` during their own render, and it internally calls `useTranslation()`/`usePage()`. That is only legal because it happens to run inside another component's render. Don't move it to module scope, call it conditionally, or give it a capital-letter name expecting JSX. `Utils/Permission.jsx` is a **pure** function for the same reason — it used to be a hook in disguise and was being called from a `cards.filter()` callback in `Access.jsx`.
- `Select` is a custom listbox, **not** a `<select>`: `options` are `{value, label, description?, disabled?}`, `onChange` is a **callback** `onChange(value, option)`, not a DOM event, and the search box auto-enables above 7 options. Native form submission/`FormData` will lose the value — mirror it into `useForm` state.
- `hint` is only supported by `ImageDropzone` (and rendered `sr-only`). Other helper text is a hand-written `<p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">`.
- `ImageCropper` is dependency-free canvas (1000×1000 output, zoom 1–3, GIF falls back to the original). `ImageDropzone` is used for product/category images, store logo, bank-account logo, and user avatars.
- **`Public/Features.jsx` in-page anchors.** The module pills jump to sections that are `scroll-mt-24` down the page because `PublicLayout`'s nav is `fixed` — without the offset a jump lands the heading underneath it. `slugFor()` is the single source for both a pill's `href` and a section's `id`; they used to be an inline regex written out in both places, and the pair can no longer be checked from a response because the app ships no SSR. `scroll-behavior: smooth` lives in `resources/css/app.css` **gated on `(prefers-reduced-motion: no-preference)`** — a positive gate, so a browser without support simply never animates instead of inheriting motion it cannot switch off. The click handler re-reads that query rather than caching it on mount, and moves focus to the target: a viewport that moved is not the same as a screen reader having arrived.
- Table/grid view toggles are copy-pasted inline `useState` in ~7 pages (default `grid` for products/customers/categories/users/suppliers, `list` for roles/permissions). Not shared, not persisted.
- **Dead code was purged (2026-09-26).** `Dashboard/{Skeleton,Header,ImportButton,Barcode,ListBox,Card,Widget}.jsx`, `POS/{index,SearchBar,BarcodeScanner,PaymentPanel}.jsx`, `Layouts/AuthenticatedLayout.jsx`, `Components/ResponsiveNavLink.jsx`, and `Pages/Dashboard.jsx` were all deleted, along with the `puppeteer` and `html5-qrcode` dependencies. `route('dashboard')` renders `Dashboard/Index`, so `Pages/Dashboard.jsx` was unreachable. If you re-add a camera scanner, note that `html5-qrcode` is no longer installed.
- `Layouts/`: `DashboardLayout` (90 pages — the default for the whole dashboard), `POSLayout` (`Transactions/Index` only), `PublicLayout` (marketing + OSS pages), `GuestLayout` (2 pages). `Auth/Login|Register|ForgotPassword|ConfirmPassword|VerifyEmail` render with no layout at all.
- `Components/Documentation/{DocsCatalog,DocsArticle,DocsLanguageSwitcher}.jsx` are shared by both reader pages (`Public/Documentation{,Show}` and `Documentation/{Index,Show}`). They take server-rendered `url`/`indexUrl` props and know **no route names**, which is what keeps the public and dashboard copies from drifting. `DocsArticle` holds the markdown styling as one literal `PROSE` string — `@tailwindcss/typography` is not a dependency, Tailwind's preflight strips every default element style, and the Tailwind scanner only sees class names that appear whole in a `.jsx` file. It reads its active heading via `IntersectionObserver` with `root: null` on purpose: the dashboard scrolls a nested container, and a `window` scroll listener would never fire there.
- **`DocsLanguageSwitcher` calls plain `router.reload()`, never `reload({ only })`.** Scoping it froze every prop left off the list at the previous language, including the index's `untranslated` count, so the "n documents not yet translated" banner kept reporting the old total after a switch.
- **A controller must never send a top-level `locale` prop.** `HandleInertiaRequests` shares `locale` as `{current, available, names}` and `PropsResolver::resolve` is `array_merge($shared, $props)` — page props win, so a page-level `locale` string replaces the object and every reader of `locale.current` sees `undefined`. The docs controller shipped exactly that, which is why the language button never marked a language as selected. Use `app()->getLocale()` server-side only. (`DocumentController` also passes a `locale`, but that is a PDF *view* variable, not an Inertia prop.)
- TOC links are `min-h-touch` below `lg` and compact in the desktop rail. A bare `py-0.5` link is ~24px — WCAG 2.2's bare minimum, and a miss on a phone. Same for the language buttons and the search field.

## Tailwind / theming

- The content globs cover `./resources/js/**/*.jsx` **only**. Tailwind classes written in a `.js`/`.ts` file are silently not generated — keep JSX in `.jsx`.
- `darkMode: "class"`, but the `dark`/`light` class is written to **`document.body`**, not `<html>`, by both `ThemeSwitcherContext` and an inline `onload` script in `app.blade.php` (which also sets `user-scalable=no`, blocking pinch-zoom — relevant for the touch-heavy POS/dine-in flows).
- Tokens: `primary` indigo, `accent` cyan, `success` emerald, `warning` amber, `danger` rose — full 50–950 scales. Fonts: Inter + Plus Jakarta Sans (sans), JetBrains Mono + Fira Code (mono). Also `touch`/`touch-lg` min sizes, `4xl` radius, `glow` shadows, and `slide-in`/`slide-up`/`fade-in`/`cart-add` animations.

**i18n reality check** — `locales/{id,en}.json` have 41 namespaces and 85 files call `useTranslation()`: 50 of the 82 `DashboardLayout` pages, the `POS/` components, most of `Components/Dashboard/`, and all five guest-facing files under `PublicLayout`. (`POSLayout`, `tours.js`, and `LanguageSwitcher` call `i18n` directly.) The rest of the dashboard pages hardcode Indonesian/English strings, so **check the file before assuming a key exists** — and don't assume switching locale translates the page. Resolution order in `SetLocale`: user `locale` column → session → cookie → `Accept-Language` → `id`. `config/app.php` defaults to `env('APP_LOCALE', 'en')` while `.env.example` sets `en` but `.env.production.example` sets `id`. The documentation reader localises its **chrome** through `documentation.*` *and* its **prose** through the `docs/en/` tree — see Documentation localisation below.

### The `public.*` namespace

`PublicLayout` and everything it renders — `Welcome`, `Public/Features`, `Public/Roadmap`, `Public/Contributing` — read `public.*` (283 keys). Three rules make it work, and all three broke at least once:

- **`t` is a hook, so no copy lives at module scope.** The module catalogues are `const MODULE_KEYS = [{ key, icon, screenshot }]` plus an i18n key template, and the component maps them through `t()` inside its own body. Rebuilding ten objects on a page rendered once per visit is free; the alternative was prose in a `.jsx` file that no locale file could ever see.
- **Where a list has variable length, the JSX carries the count and the JSON carries the strings.** `FEATURE_COUNT`, `RELEASE_KEYS[].items`, and `CHECKLIST_COUNT` decide how many `item1..itemN` keys get read. A count that drifts from the JSON is invisible at build time — i18next renders the key name, or the extra bullet silently disappears. `PublicPageTranslationsTest::dynamic_item_counts_agree_with_the_locale_files` expands both directions.
- **Never derive an id, slug, or route from translated text.** `Public/Features` used to call `slugFor(m.title)`, which after translation meant an English visitor got `#modul-laporan--insight` where the Indonesian page had linked to `#modul-laporan-insight` — every shared anchor, bookmark and back entry died on the language switch. It is `slugFor(mod.key)` now, and `MarketingPagesTest::test_anchor_ids_do_not_depend_on_the_display_language` fails if that regresses.

`PublicPageTranslationsTest` is the substitute for rendering these pages: CI has no JS test runner, so `npm run build` proves only that the JSX compiles. It checks id/en key parity, no empty or whitespace-padded values, every literal `t('public.*')` call site resolving in both locales, every dynamic key expanding to a real string, no hardcoded Indonesian prose surviving in the five files, and that the public navbar carries the theme toggle left of the Star button. It found two real key-path bugs (`welcome.features.*` vs `welcome.feature.*`, `checklist.items.*` vs `checklist.*`) that would both have shipped raw key names onto the page.

**Service worker** — `public/sw.js` registers unconditionally from `app.jsx`. `isPageRequest()` short-circuits the whole handler for anything that wants rendered HTML (`mode: navigate`, `destination: document`, or an `X-Inertia` header), because every branch below matches by substring and would otherwise cache pages like `/dashboard/products` — authenticated HTML in a device-wide store. Remaining strategy: network-first-then-cache for `/products`, `/customers`, `/pricing`, `/categories`, `/warehouses` (still matched by **substring**); network-only with a synthetic `503 {offline:true}` for anything under `/transactions/`; cache-first for everything else. Bump `CACHE_NAME` when cached responses change — the activate handler deletes every other cache (and that is the only way to purge entries already on disk). Nothing in `resources/js` actually reads the Cache API: offline POS uses IndexedDB (`Utils/offlineDb.js`), so the master-data branch is currently unused by the app itself.

## Barcode / QR / printing

- No client-side QR generation. The QRIS QR is an `<img>` from `route('transactions.qr', invoice)`; dine-table QR from `dine-tables.qr`.
- Live POS scanning is the **keyboard-wedge** hook `Hooks/useBarcodeScanner.js` (50 ms inter-key gap + Enter). There is no camera scanner — `html5-qrcode` and its `BarcodeScanner` component were removed as dead code in Sept 2026. Re-adding camera scanning needs `npm i html5-qrcode` and HTTPS/localhost.
- JsBarcode is used only by `Components/Barcode/BarcodeLabel.jsx`; `BarcodePrintModal` loads JsBarcode **from the jsDelivr CDN** in a new window, so barcode printing needs internet. The barcodes in `Receipt/ShippingLabel.jsx` and `Transactions/Print.jsx` are decorative fakes, not scannable.
- `Utils/escpos.js` is a hand-rolled ESC/POS byte writer (32/48 cols, WebUSB, Chromium-only, throws otherwise). The `window.print()` fallback lives in `Transactions/Print.jsx`, wrapped in a `try/catch` that falls through silently.
- `Utils/offlineDb.js` is IndexedDB (`pos-offline`: `products`, `customers`, `pricing`, `pending_transactions`). `client_uuid` comes from `crypto.randomUUID()` in the page, not the util; the server price wins on replay. `POSLayout` polls `getPendingCount()` every 15 s.
- **Offline sync needs `$middleware->statefulApi()` on the api group.** The POS page is session-authenticated and posts to `/api/v1/pos/transactions/sync` with a plain cookie, but `auth:sanctum` only accepted a Bearer token — every queued sale got a 401 and sat in IndexedDB forever, silently. Sanctum only falls back to the session for hosts in `config('sanctum.stateful')`, so serving on a non-default port or host needs `SANCTUM_STATEFUL_DOMAINS`. `PosTransactionSyncTest` cannot catch a regression here (it uses `Sanctum::actingAs()`, which fakes a token); `PosOfflineSyncSessionTest` asserts the middleware is registered instead.
- Tours (`driver.js`) record completion with **plain `axios`, not Inertia** — the Inertia router rejects the JSON-only response. Tour text is captured at module load, so it doesn't re-translate on language switch.

**Exports** — `app/Exports/*` via `maatwebsite/excel`, all `FromCollection + ShouldAutoSize + WithHeadings + WithMapping`. Every string cell goes through `App\Support\SpreadsheetSanitizer::sanitize()`, which prefixes `'` when the **first** character is `= + - @ \t \r` (CSV/Excel formula injection). Money is cast to `(int)`, so don't expect cents. Filenames are hardcoded Indonesian (`produk.xlsx`, `customer.xlsx`, `transaksi.xlsx`) and not localized.

**`puppeteer` and `html5-qrcode` were removed from the root `package.json` (Sept 2026)** — zero importers. The `PUPPETEER_SKIP_DOWNLOAD=true` prefixes left in the `Dockerfile`, the docs and `README.md` are **vestigial no-ops** for this repo; they are harmless. They were dropped from both CI workflows in Oct 2026 — nothing downloaded Chromium for that flag to skip. Note `whatsapp-service/` has its *own* lockfile that really does pull Chromium via `whatsapp-web.js` — never leak the skip flag into that install or WhatsApp breaks with no browser.

## PDF / Gotenberg

Routes live in `routes/web.php` → `DocumentController` (`/dashboard/documents/...`, plus the token-gated public invoice). `Pdf::format()->paperSize()->margins()` in the controller sets the geometry — **but** five of the six views also carry a matching `@page` block, so change both when changing page setup. Only `invoice.blade.php` omits `@page`.

Gotenberg resolves assets relative to attached files and **cannot read local paths** (`public/...`). Fonts are inlined as base64 in `views/pdf/fonts.blade.php` (Geist / Geist Mono, weights 400–800, from `public/geist/` and `public/geist_mono/`); the store logo and barcode are inlined as base64 by the controller. Keep it that way — a `<link>` or `url('/...')` reference renders blank.

## Environment gotchas

- **Keys read in code but absent from `.env.example`:** `API_RATE_LIMIT_PER_MINUTE` (inline default 120) and `SCRAMBLE_DOCS_TOKEN` (only in `.env.production.example`).
- **Dead keys in `.env.production.example`:** `MIDTRANS_CLIENT_KEY` and `MIDTRANS_IS_PRODUCTION` are never read. `config/services.php` only reads `MIDTRANS_SERVER_KEY`, `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN`; client keys and sandbox/production mode live in the **`payment_settings` table** (with env fallbacks). `docs/configuration.md` no longer lists `XENDIT_PUBLIC_KEY` (nothing ever read it); `MIDTRANS_CLIENT_KEY` / `MIDTRANS_IS_PRODUCTION` are still physically present in `.env.production.example` — harmless, but don't trust them.
- Midtrans/Xendit webhooks need a publicly reachable `APP_URL`; they never work against `localhost`.
- `SECURITY_BASELINE_ALLOW_HTTP=true` silences the production security baseline (only for HTTP-only LAN deploys).
- Puppeteer's Chromium download no longer applies to the root project (`puppeteer` removed Sept 2026). The leftover `PUPPETEER_SKIP_DOWNLOAD=true` prefixes in the `Dockerfile` and docs are harmless no-ops; don't bother stripping them unless you're already touching those files.
- Product/avatar images need `php artisan storage:link` locally; the Docker entrypoint creates the symlink itself.
- A stale permission cache survives re-seeding (the session keeps the old set) — log out and back in.
- Running Pint can produce a large diff unrelated to your change (it expands multi-line arrays and closures). Reformat only the files you touched: `vendor/bin/pint path/to/File.php`.

## Docs

`docs/getting-started.md` · `docs/architecture-overview.md` · `docs/configuration.md` · `docs/feature-index.md` · `docs/testing-manual.md` (manual QA for QRIS, ESC/POS, offline sync) · `docs/features/` (28 module docs) · `docs/agents/{issue-tracker,triage-labels,domain}.md` (skills: local `.scratch/<slug>/` issue tracker, triage labels, domain docs) · `docs/superpowers/specs/`. Also `CONTRIBUTING.md` (branch + commit + gate rules), `CHANGELOG.md` (Keep-a-Changelog; tags are authoritative), `SECURITY.md` (v2.x only), `LICENSE` (MIT).

Some prose is stale — trust config over docs. The Sept 2026 doc-drift sweep **closed** all of these: `README.md` now documents the real default accounts (and that `UserSeeder` skips them in production), the correct `docs/features/` count, and a Docker section explaining the bundled Gotenberg; `docs/configuration.md` no longer lists `XENDIT_PUBLIC_KEY`; `.env.production.example` no longer claims a `gotenberg` compose service; `deploy.sh` no longer advertises the non-existent `ps` subcommand; and all 28 feature docs are now listed in `docs/feature-index.md`. Remaining gaps that are still true: `README.md` still says `PUPPETEER_SKIP_DOWNLOAD=true` in its Quick Start, which is a vestigial no-op now that `puppeteer` is gone. `CONTEXT.md` and `docs/adr/` are a documented convention (`docs/agents/domain.md`) with **no artifacts yet**; `.scratch/` exists but is empty.
