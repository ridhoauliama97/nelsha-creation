# Configuration

## Important Environment Variables

| Variable | What it is for |
| ---------- | ----------- |
| `APP_URL` | Webhook URL, public invoice, customer portal link, payment callback |
| `APP_VERSION` | Application version (shown in the sidebar and the POS navbar) |
| `DB_DATABASE` | Database name (default: `point_of_sales`) |
| `MIDTRANS_SERVER_KEY` | Midtrans server key |
| `MIDTRANS_CLIENT_KEY` | Midtrans client key (frontend) |
| `XENDIT_SECRET_KEY` | Xendit secret key |
| `XENDIT_PUBLIC_KEY` | Xendit public key |
| `XENDIT_CALLBACK_TOKEN` | Token that verifies Xendit webhook callbacks |

> **Client-side keys and sandbox/production mode are NOT read from `.env`.** `config/services.php` only reads the three keys above. `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, and the `XENDIT_PUBLIC_KEY` / production-mode pair live in the **`payment_settings`** table (UI: Dashboard → Payment Settings), with environment fallbacks. Do not fill in `MIDTRANS_CLIENT_KEY` or `XENDIT_PUBLIC_KEY` in `.env.production` — nothing reads them.
| `AUTH_PUBLIC_REGISTRATION` | Enable public registration (`true`/`false`, default: `false`) |
 | `WA_SERVICE_URL` | Address of the WhatsApp Node.js service (default: `http://localhost:3001`) |

 The runtime version the application displays comes from `APP_VERSION`. Its value must match
 the release Git tag, for example `v2.10.4`.

## APP_URL

`APP_URL` must be publicly reachable (not `localhost`) if you use:

- Midtrans/Xendit webhooks
- public invoice sharing
- the customer portal link
- the payment gateway callback

## Payment Gateway

Configured at `dashboard/settings/payments`:

- **Cash** — no configuration needed
- **Bank Transfer** — requires an active bank account
- **Midtrans** — requires a server key + client key + production mode
- **Xendit** — requires a secret key + public key + callback token + production mode

Setup details: `docs/features/settings-payments.md`

## Bank Accounts

Configured at `dashboard/settings/bank-accounts`:

- Used for manual transfer payments
- The display order can be configured
- Accounts can be disabled without being deleted

## Tax Settings

Configured at `dashboard/settings/store` — the "Tax & Legal Information" section:

- **Store NPWP** — tax registration number (format: `XX.XXX.XXX.X-XXX.XXX`)
- **NIB** — business registration number
- **Default VAT Rate** — VAT percentage for new products (default: 11.00%)
- The VAT rate can be changed per product on the product edit page

## Printer Settings

Configured at `dashboard/settings/printer`:

- **Paper Size** — 80mm or 58mm
- **Auto-print** — print the receipt automatically after a transaction (over WebUSB)
- Thermal printers connect over WebUSB (Chrome/Edge browser)

## Store Profile

Configured at `dashboard/settings/store`:

- Name, address, phone, email, website, city
- Store logo
- NPWP and NIB (for tax purposes)

## Sales Target

Configured at `dashboard/settings/target`:

- Monthly sales target
- Shown on the dashboard as a progress bar

## WhatsApp Gateway

Configured at `dashboard/settings/whatsapp`:

- **Service URL** — address of the Node.js service (default `http://localhost:3001`)
- **Enable Gateway** — turn the WhatsApp integration on or off
- **Send Automatically** — receivable reminders + automatic invoices via campaigns
- **Connection** — scan a QR code to connect (the session is stored automatically)

Setup details: `docs/features/whatsapp-gateway.md`

 Scheduled campaigns and reminders need Laravel's scheduler and the queue worker running.

## Multi-Warehouse

Configured at `dashboard/settings/warehouses`:

- **Main Warehouse** — the central warehouse, created automatically when seeding
- **Branch Warehouse** — a store branch that also sells directly
- **Stock Warehouse** — a buffer warehouse (does not sell directly)
- Product stock is split per warehouse in the `product_warehouse` table

## External Dependency Notes

- `laravolt/indonesia` — Indonesian province/city/district/village data
- `barryvdh/laravel-dompdf` — generates PDF invoices/receipts/shipping labels
- `picqer/php-barcode-generator` — barcodes in PDF documents
- `maatwebsite/excel` — CSV and Excel import/export
- Midtrans & Xendit — payment gateways
- `whatsapp-web.js` — WhatsApp gateway (Node.js, separate from Laravel)
