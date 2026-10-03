# API & Integrations

API v1 provides token-based access for mobile apps, till devices, and external integrations.

## Authentication

- Login and register are available at `/api/v1/auth/*`.
- Protected endpoints use a Sanctum Bearer token.
- The login token carries abilities derived from the user's permissions.
- Master data endpoints check the matching ability.

## Main Endpoints

- Master data: products, customers, categories, warehouses, suppliers.
- POS: shift, product scan, cart, hold/resume, checkout, transactions.
- Offline sync: `POST /api/v1/pos/transactions/sync`.
- Payment webhooks: `/api/webhooks/midtrans` and `/api/webhooks/xendit`.

## API Documentation

On an active install, the Scramble documentation is available at `/docs/api` and the OpenAPI JSON at `/docs/api.json`.
Production access to the documentation can be protected with `SCRAMBLE_DOCS_TOKEN`.
