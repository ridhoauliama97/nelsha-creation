# Changelog

All notable application releases are listed here. Git tags using the same
`vMAJOR.MINOR.PATCH` version are the authoritative release identifiers.

## [v2.12.0] - 2026-10-04

The release that makes the Docker stack actually deployable: the production
path had drifted from development in ways that were invisible until they were
compared against a running container.

### Added

- Rendered the documentation in-app, in two languages: openly at `/dokumentasi` for guests and at `/dashboard/documentation` for admins and cashiers, from one controller so the two copies cannot drift. All 38 documents have an English counterpart, matched by a parallel `docs/en/` tree rather than front matter. Reachable from the dashboard without a permission check — a cashier who cannot read how the till works cannot do their job.
- Added a browser e2e suite (Playwright) for translation work. It is run by hand, not in CI.
- Added the WhatsApp gateway to the Docker stack as a first-class `whatsapp` service, with a healthcheck and its session on a named volume. `./deploy.sh` now brings it up with everything else.
- Added Resend as a supported mail provider, along with the `resend/resend-php` client `MailManager` requires.
- Added `./deploy.sh --help`, and separated the `--seed` and `migrate-sqlite` output so it is clear which one carries your data across.

### Security

- Fixed the service worker answering page requests from the cache. Every branch matches by substring, so `/dashboard/products` looked like master data and `cache.put()` wrote authenticated HTML into a per-device store — the next person to open the app on a shared till could be served the previous user's dashboard. Page requests are now short-circuited before any branch runs.
- Fixed a high-severity denial of service in `league/commonmark` (2.10.1 → 2.10.3): a quadratic-time scan in the GitHub Flavored Markdown table extension. The documentation routes render markdown publicly and most of `docs/` is tables. `composer audit` now reports no advisories.
- The WhatsApp gateway's port is no longer published to the host. The service has no authentication at all, so exposing it would let anyone on the network send WhatsApp as the business.

### Fixed

- Fixed the production stack being unreachable from anywhere except the machine running it. A `Secure` session cookie on an `http://` `APP_URL` means browsers refuse to store the cookie at all, so the CSRF token never returns and every form submission answers 419 — while `http://localhost` looks perfectly healthy, because Chrome treats localhost as a secure context.
- Fixed a fresh production install locking its owner out. The seeder creates no accounts in production and the setup wizard closed itself after one visit, so the account it made could not sign in and no second account or visit was possible.
- Fixed `API_RATE_LIMIT_PER_MINUTE` being silently ignored. It was read with `env()` outside `config/`, which returns null once the cached configuration is warm — and the container has cached its configuration on every boot. The limit was pinned to 120 in every deployment regardless of what was configured.
- Fixed the WhatsApp gateway not working under Docker at all: the stored URL pointed at `localhost`, which inside the app container is the app container; the session volume was mounted on a path the code never writes to, inside the wrong container; and an environment variable sat in `.env.production` looking authoritative while the application read a database setting instead.
- Fixed the WhatsApp gateway crash-looping and never reconnecting on its own. Chromium locks its profile directory, that directory is the volume, and the rejection from a failed launch was unhandled — so a restart killed the process, Docker restarted it, and it failed identically, while invoice and CRM messages quietly stopped sending. It now starts on boot, clears the stale lock, and retries.
- Fixed both documentation readers listing nothing in production. The `docs/` tree was excluded from the build twice over, and a missing directory returns an empty catalogue rather than an error, so both pages rendered empty with nothing in the logs.
- Fixed GFM tables rendering as literal pipe characters. The table extension was never registered, which affected 52 tables across the catalogue.
- Fixed the documentation reader on a phone: table scroll regions, touch targets below 24px, lazy image loading, keyboard focus after a table-of-contents jump, and a language switcher that kept reporting the old untranslated count after switching.
- Fixed the heading permalink sitting flush against the heading text, and the documentation language button never marking a language as selected because a controller prop shadowed the shared one.
- Fixed the sidebar storing its collapsed sections under the translated section title, so switching language expanded everything.
- Fixed nine icon-only buttons that submitted their surrounding form when clicked, because a bare `<button>` defaults to `type="submit"`.
- Fixed the production deploy shipping code that had never passed Pint, Prettier, ESLint or the tests, building assets after migrating so every deploy served a blank screen for about two minutes, curling the site once immediately after reloading PHP-FPM, and running `deploy.sh` seeds an already-seeded install.
- Fixed `deploy.sh` reading a trailing ` # comment` as part of the value, and failing to notice a wrong database driver, a wildcard `APP_URL`, or a secure cookie over plain HTTP — each of which produced a container that booted and then failed at runtime instead of at deploy time.

### Changed

- The welcome page and the example environment now say PostgreSQL. Every deployment of this project runs `postgres:17`, and the compose file has no MySQL service to talk to.
- Production deploys now cache configuration and compiled views, which they were not doing at all.
- The queue worker, the scheduler and the PDF engine are each supervised and restarted if they exit, rather than being started once and left to fail quietly.

### Improved

- Both CI workflows now run the same gate, so a green pipeline means Pint, Prettier, ESLint, the build and the tests all passed. Deploys are serialised, verify which commit they deployed, and print a rollback command naming the previous one when a step fails.
- Every successful deploy now ends with the configuration it produced — application URL, database, mailer, PDF engine, WhatsApp state, account count — and says explicitly when the application URL is localhost, because that decides whether a password-reset email's link opens anywhere but the host.
- Added four guard tests that fail on `file:line`: translations cannot silently fall out of parity, the API rate limiter cannot drift back to reading the environment, the documentation tree cannot leave the image again, and unrelated markdown cannot start shipping in it.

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
