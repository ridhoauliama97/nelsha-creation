# Changelog

All notable application releases are listed here. Git tags using the same
`vMAJOR.MINOR.PATCH` version are the authoritative release identifiers.

## [Unreleased]

### Fixed

- Fixed the WhatsApp gateway not coming back after a container restart. `createClient()` was reachable only from `POST /start`, so the container answered `connected:false` until a human pressed Start in the settings page, and invoice and CRM messages silently stopped. It now starts on boot and restores the WhatsApp login from the `wa-session` volume with no QR scan.
- Fixed the WhatsApp gateway crashing its own container. Chromium refuses to start against a profile another process has locked (exit code 21), and its `Singleton*` lock files live in the volume, so any recreate left a lock naming a hostname that no longer existed. `client.initialize()` had no `.catch()`, so that unhandled rejection killed the Node process, docker restarted the container, and it failed again on the next boot — a loop that presented only as `RestartCount` climbing and messages quietly not sending. The stale locks are now cleared before launch and the rejection is caught and retried.
- Fixed both documentation readers rendering an empty catalogue in production. `.dockerignore` excluded the `docs/` tree twice over — once as a bare `docs`, once through `*.md` — so the image shipped without a single markdown file, and `DocsRepository` returns `[]` for a missing directory rather than throwing. `/dokumentasi` and `/dashboard/documentation` both answered 200 with no documents and nothing in the logs to explain it.
- Fixed the WhatsApp gateway being unusable under Docker. `wa_service_url` pointed at `http://localhost:3001`, which inside the app container is the app container itself, so every `/status` call was a connection refusal. It now points at the compose service name.
- Fixed the WhatsApp session volume pointing at `.wwebjs_auth`, a directory `server.js` never writes to (`LocalAuth({ dataPath: './session' })`), inside the app container rather than the gateway. The WhatsApp login was therefore lost on every restart.
- Fixed `WA_SERVICE_URL` sitting in `.env.production*` as if it configured anything. `WhatsAppService` reads the `wa_service_url` settings row; the env var was never read, and its `host.docker.internal:3001` value was not reachable from the app container either.
- Fixed a high-severity denial of service in `league/commonmark` (2.10.1 → 2.10.3): a quadratic-time scan in the GitHub Flavored Markdown table extension. `/dokumentasi` and `/dashboard/documentation` render `docs/` on a public route and most of that tree is tables. `composer audit` now reports no advisories at all.
- Fixed a fresh production install locking its owner out. `UserSeeder` creates no accounts in production, so `./deploy.sh --seed` leaves an empty user table and `/setup` is the only way in — but the wizard created its user without `email_verified_at` and then set `app_setup_completed`, which closes `/setup` for good. Since every dashboard route requires `verified` and `MAIL_MAILER=log` means no verification email ever arrives, the wizard finished by telling the user to log in when login was impossible, with no second account and no second visit available. The wizard now marks its user verified.
- Fixed `./deploy.sh` conflating seeding with data migration. `--seed` runs the seeders, which only create permissions, roles, settings and the PUSAT warehouse, and never read `database/database.sqlite` — so it silently does nothing about local products, customers and transactions no matter how often it is run. The two commands now say so on screen, and `./deploy.sh --help` prints the usage block, which previously existed only as a comment in the script.
- Fixed `./deploy.sh` telling an already-installed system to seed itself. "Database was not seeded. First install? Run: ./deploy.sh --seed" printed on every single deploy regardless of state; it now counts accounts and only speaks up when there are genuinely none.
- Fixed `deploy.sh` refusing to notice a wrong database driver. `docker-compose.yml` runs postgres:17 while `.env.example` defaults `DB_CONNECTION` to mysql, so settings carried over from development produced a container that booted, answered `/up`, and then failed every query. It is now rejected before the build starts.
- Fixed `deploy.sh` letting a wrong `GOTENBERG_URL` through. The check matched only a literal `gotenberg:`, so a wrong port passed silently and broke PDF rendering at runtime instead of at deploy time. It now warns on any value other than the bundled `http://localhost:3000`.
- Fixed `./deploy.sh --seed` reporting "create the first user via /setup or the admin dashboard" after seeding. On a first install there is no admin dashboard to create anyone from, and the message never said that zero accounts had been created. It now counts users and states which situation you are in.
- Fixed the production stack being unreachable from anything except `localhost`. `SESSION_SECURE_COOKIE=true` alongside an `http://` `APP_URL` makes browsers refuse to store the session cookie at all, so `XSRF-TOKEN` never came back and every Inertia POST — login included — answered 419. `http://localhost` hid it completely, because Chrome treats localhost as a secure context: on one build `/dashboard` returned 200 from localhost and redirected back to `/login` from the LAN address. A tablet on the LAN is the real client.
- Fixed `APP_URL` defaulting to `http://0.0.0.0:8080`. `0.0.0.0` is the address the server binds to, not one a browser can reach, and Laravel builds every absolute URL from it — password-reset emails, the callback URLs handed to Midtrans/Xendit, and the public share-invoice link all carried it.
- Fixed the queue worker never coming back. `queue:work` runs with `--max-time=3600`, which Laravel treats as a clean stop, so the worker exited an hour after boot and nothing restarted it. `crond` and Gotenberg are now supervised by the same pattern, and every command inside those loops ends in `|| true` — under `set -e` a non-zero exit otherwise tears down the subshell before it reaches its restart sleep.
- Fixed `deploy.sh` reading `KEY=value  # note` three different ways. Docker Compose's `--env-file` drops the comment, Laravel's Dotenv keeps it, and a bare `cut -d= -f2-` keeps it too, which is how `GOTENBERG_URL` reached the container with the trailing sentence attached.
- Fixed the production deploy pipeline shipping code that had never passed Pint, Prettier, ESLint or the test suite. The `ci` job in `deploy.yml` only ran `composer validate` and a frontend build, so a green run of that workflow proved nothing about the release it was about to put on the server.
- Fixed the deploy running `artisan migrate` before `npm run build`. Vite fingerprints every bundle, so the freshly checked-out code requests an asset filename that does not exist until the build finishes, leaving roughly two minutes of blank screen on every deploy. The build now runs first and the migration second.
- Fixed the deploy health check curling the site a single time, three seconds after reloading PHP-FPM. An opcache reset is not that fast, so a healthy release could be reported as failed. It now retries ten times, and a failure prints a rollback command naming the previous commit.
- Fixed `API_RATE_LIMIT_PER_MINUTE` being ignored in production. It was read with `env()` inside `AppServiceProvider`, which returns null once `config:cache` is warm — and `docker/entrypoint.sh` has cached config on every boot since the image was written. The limit was silently pinned to 120 in every Docker deployment regardless of the configured value. It now lives in `config/app.php`.
- Fixed `APP_VERSION` in `.env.production.example` reporting `v2.10.5` while the shipped tag was `v2.11.0`.
- Fixed two concurrent pushes interleaving their checkouts, migrations and builds on the same web root. Deploys are now serialised by a concurrency group that queues rather than cancels.

### Added

- Added the WhatsApp gateway to the Docker stack as a first-class `whatsapp` service, built from `whatsapp-service/Dockerfile` with `context: ./whatsapp-service`, so `./deploy.sh` brings it up alongside the app. It had no image at all before and was expected to run separately on the host.

- Added mail validation to `deploy.sh`. `MAIL_MAILER=resend` without a `RESEND_KEY` now stops the deploy, `smtp` without a host or username warns, and `MAIL_MAILER=log` warns with its consequence spelled out rather than staying silent. It warns instead of dying on `log` on purpose: that is the default in `.env.production.example`, and refusing it would make a first deploy on a fresh clone impossible.
- Added a production-configuration block to the end of every deploy — app url, database, mailer, from address, PDF engine and account count — with an explicit note when `APP_URL` is localhost, since that decides whether a password-reset link is openable anywhere but the host.

- Added Resend as a supported mail provider, via `resend/resend-php`. `MailManager::createResendTransport()` calls `Resend::client()`, so the `resend` mailer was a fatal `Class "Resend" not found` with the package absent. No application code changed: `MailManager` falls back to `config('services.resend.key')` when the mailer config carries no `key`, so setting `RESEND_KEY` is the whole configuration. `.env.production.example` documents it and keeps `MAIL_MAILER=log`, which stays the right default until a provider is chosen.

- Added cached configuration and compiled views to the production deploy. Production previously ran with no cached config and no compiled views, so every request re-read every config file and recompiled every blade template it touched.
- Added a check that the deploy actually deployed the commit the workflow pushed, rather than trusting the checkout to have landed on the right SHA.
- Added a guard that refuses to deploy an `http://` `APP_URL` with `SESSION_SECURE_COOKIE=true`, and another that rejects `0.0.0.0` as an `APP_URL`.
- Added `queue:restart` to the deploy so long-lived workers stop serving the previous release's code.
- Added `ConfigCacheSafetyTest`, which fails on any `env()` call outside `config/` and reports it as a `file:line`.

### Improved

- Hardened the deployment script against a partial release: the previous commit is captured before checkout and every deliberate failure now prints a ready-to-run rollback command. `exit 1` does not fire an `ERR` trap, so a trap alone would have stayed silent on every path that fails on purpose.
- Bumped `appleboy/ssh-action` from `v1.0.3` to `v1.2.5`, and pinned the workflow to a read-only token.
- Dropped the vestigial `PUPPETEER_SKIP_DOWNLOAD=true` prefix from both CI workflows, now that `puppeteer` is no longer a dependency.

## [v2.11.0] - 2026-09-27

### Added

- Added a right-side Drawer component to the design system, built on the same headlessui pairing as the existing Modal.
- Moved the category, customer, supplier, unit, warehouse, price list and bank account forms into a Drawer, so add and edit no longer leave the list.
- Made the dashboard sidebar sections collapsible, with the collapsed set persisted in local storage.
- Made each notification navigate to its own route, and stay clickable after it has been read.
- Added a local Gotenberg PDF engine for the dev server via `./deploy.sh gotenberg`.
- Added ESLint 9 and Prettier, enforced on pull requests.
- Added a deterministic ordering tie-breaker for dine-in areas and tables, with test coverage.

### Removed

- Removed the dedicated create and edit pages for categories, customers, suppliers and bank accounts. Add and edit now happen in a Drawer on the list page, so `/dashboard/categories/create`, `/dashboard/customers/create`, `/dashboard/suppliers/create`, `/dashboard/bank-accounts/create` and the matching `/{id}/edit` URLs no longer resolve. The supplier create path answers 405 because it collides with the `/suppliers/{supplier}` pattern.
- Removed unreachable frontend components and the dead code ESLint surfaced: unused imports, write-only in-flight state, and a dead pending-count chain.

### Fixed

- Fixed offline transaction sync returning 401 and leaving queued sales stranded in IndexedDB forever; the API group now registers Sanctum's stateful middleware.
- Fixed Inertia `reset({...})` silently doing nothing, which left "add" forms filled with the previously saved record until a page reload.
- Fixed dine-in areas and tables sharing a sort order reshuffling between requests.
- Fixed price list creation always failing validation, because the slug field was rendered disabled while the server required it.
- Fixed the price list and bank account success and error toasts, which fired during render and read a `flash` prop that is never shared.
- Fixed the POS numpad dropping fast keystrokes, a stale-closure risk in the numpad, and duplicate barcode additions.
- Fixed thermal print failures being swallowed instead of reported to the cashier.
- Fixed native form posts being rejected by CSRF by exposing the token in a meta tag.
- Fixed `deploy.sh` advertising `./deploy.sh ps`, which is not a valid subcommand.

### Improved

- Automatic PDF caching is now hard-coded off instead of being readable from the environment, and the bundled Gotenberg engine is documented accurately.
- Updated the stale deployment, default account, feature doc and payment gateway documentation.
- Applied Pint formatting to the remaining controllers and dropped three unused aggregates from the dashboard query.

## [v2.10.5] - 2026-09-12

### Fixed

- Fixed cashier shift closing to persist only columns present in the shift schema.
- Added a full demo seeder that runs the required seeders in dependency order.
- Ensured demo products are linked to the primary warehouse before stock transfers.

### Improved

- Improved transaction customer selection responsiveness and desktop overflow handling.
- Reorganized order details and cash payment controls for faster checkout.
- Added dynamic quick cash amounts, exact-payment action, and clearer change feedback.

## [v2.10.4] - 2026-09-12

### Fixed

- Reused the seeded primary warehouse during first-install setup instead of attempting to create a duplicate `PUSAT` warehouse.
- Fixed setup wizard submission when transforming form data before posting.
- Added setup warehouse coverage for reuse, rename, duplicate validation, and versioned setup state.

## [v2.10.3] - 2026-09-12

### Fixed

- Stabilized the first-install setup wizard, localization, root redirect, and migration rollback behavior.

## [v2.10.2] - 2026-09-12

### Fixed

- Fixed guided-tour behavior and replay handling.

## [v2.10.1] - 2026-09-12

### Fixed

- Fixed walk-in checkout behavior and stabilized the related documentation.

## [v2.10.0] - 2026-09-12

### Added

- Added automatic receipt printing and ESC/POS WebUSB support.

## [v2.9.0] - 2026-09-12

### Added

- Added cashier shift cash movements, X/Z reports, and order types.

## [v2.8.0] - 2026-09-12

### Added

- Added offline transaction synchronization and dynamic QRIS support.

## [v2.7.0] - 2026-09-12

### Added

- Added tour replay and the setup checklist.

## [v2.6.0] - 2026-09-12

### Added

- Added guided tours for onboarding.

## [v2.5.0] - 2026-09-12

### Added

- Added the first-install setup wizard and unified local development command.

## [v2.4.0] - 2026-09-12

### Added

- Added dine-in QR menu and customer self-order workflow.
