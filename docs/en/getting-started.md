# Getting Started

## Purpose

This guide walks a new developer through running the application from scratch until they can log in and reach the dashboard modules.

## Minimum Requirements

- PHP 8.3+, as required by Laravel 13
- Composer
- Node.js 18+ with npm
- MySQL / MariaDB
- the standard Laravel PHP extensions
 - Chrome/Chromium (for the WhatsApp Gateway — optional)

 For an automated production deployment, set up Laravel's queue worker and scheduler.
  Run `php artisan schedule:run` every minute. The WhatsApp Gateway also needs a separate
  Node service and a process manager such as PM2.

## Setup Steps

```bash
cp .env.example .env
composer install
PUPPETEER_SKIP_DOWNLOAD=true npm install
php artisan key:generate
php artisan migrate --seed
php artisan laravolt:indonesia:seed   # region data: province/city/district/village
php artisan storage:link
# Start all local processes
composer run dev
# Open http://localhost:8000 after the server starts
```

## Recommended Bootstrapping Order

1. fill in the database configuration in `.env`
2. run `php artisan migrate --seed`
3. run `php artisan laravolt:indonesia:seed` to populate the Indonesian region data
4. run `php artisan storage:link`
5. run `composer run dev`
6. open `http://localhost:8000`; on a fresh install the app automatically opens the `/setup` wizard
7. finish the wizard to create the admin account, store profile, categories, and main warehouse
8. log in with the account created in the setup wizard

## Seed Data

`DatabaseSeeder` only creates:

- permissions
- roles
- initial payment settings
- dine-in settings
- the `PUSAT` main warehouse

The Indonesian region data (provinces, cities, districts, villages) comes from the `laravolt/indonesia` package and is **not** part of `DatabaseSeeder`. Run it once after migrating:

```bash
php artisan laravolt:indonesia:seed
```

There are no default users or sample data in the main seeder. On a fresh install, open the application root and the `/setup` wizard opens automatically to create the admin account.

For demo/test data explicitly:

```bash
php artisan db:seed --class=UserSeeder
php artisan db:seed --class=SampleDataSeeder
```

`SampleDataSeeder` needs `UserSeeder` to have run first. Additional seeders for operational coverage are available as `OperationalCoreSeeder`, `FeatureCoverageSeeder`, and `FeatureDemoSeeder`.

Important notes:

- features that depend on a new permission should always be re-tested after `db:seed`
- if permissions look out of sync, log out and back in once seeding has finished

## Once the Application Is Running

Check at least:

1. `dashboard/settings/store`
2. `dashboard/settings/payments`
3. `dashboard/settings/bank-accounts`
4. `dashboard/settings/target`

## Quick Validation Tips

- open the main dashboard
- open a cashier transaction
- check the transaction history
- check stock opname / cashier shift / audit logs if the feature migrations exist

## Common Errors

- images do not load: run `php artisan storage:link`
- payment webhooks do not fire: check `APP_URL`
 - a new module returns a 500: check whether its feature migration has been run
 - reminders, reorder, or campaigns do not run: check the queue worker and `schedule:run`
 - WhatsApp messages are not sent: check `WA_SERVICE_URL`, device status, `wa_enabled`, and the Node service
