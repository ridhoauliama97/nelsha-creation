# Architecture Overview

## Stack

- **Backend:** Laravel 13 (PHP 8.3+)
- **Frontend:** Inertia.js 3 + React 19, Vite 5
- **Styling:** Tailwind CSS 3 (custom theme in `tailwind.config.js`)
- **Auth/RBAC:** Spatie Laravel Permission + Laravel Breeze
- **DB:** MySQL (default); in-memory SQLite for testing
- **Payment Gateways:** Midtrans, Xendit

## Important Areas of the Tree

- `routes/web.php` — ~60+ dashboard routes, public share, portal
- `routes/api.php` — Midtrans & Xendit webhooks (no auth)
- `app/Http/Controllers/Apps/` — one controller per dashboard module
- `app/Http/Controllers/Reports/` — report controllers
- `app/Http/Controllers/DocumentController.php` — PDF documents
- `app/Http/Controllers/PublicPortalController.php` — customer self-service
- `app/Http/Middleware/` — 7 custom middleware
- `app/Http/Middleware/HandleInertiaRequests.php` — global shared props (auth, permissions, notifications, shift, store profile, security)
- `app/Models/` — ~45+ models
- `app/Services/` — the business logic layer
- `resources/js/Pages/Dashboard/` — Inertia page components
- `resources/js/Pages/Public/` — public Inertia pages (customer portal)
- `resources/js/Layouts/` — 4 layouts: POSLayout, DashboardLayout, AuthenticatedLayout, GuestLayout
- `database/migrations/` — ~55+ migrations
- `database/seeders/` — core seeders plus demo/coverage seeders that are run explicitly

### Seeders

`DatabaseSeeder` runs `PermissionSeeder`, `RoleSeeder`, `PaymentSettingSeeder`, and
`DineInSettingsSeeder`, then makes sure the `PUSAT` main warehouse exists. The
`UserSeeder`, `SampleDataSeeder`, `OperationalCoreSeeder`, `FeatureCoverageSeeder`, and
`FeatureDemoSeeder` seeders are opt-in for demos or testing.

## The General Request Flow

1. Dashboard routes are protected by `auth` + `verified` + `permission`
2. The controller prepares data from a Model/Service
3. Inertia renders the React page from `resources/js/Pages/Dashboard/**/*.jsx`
4. The user's permissions are shared to the frontend via `HandleInertiaRequests.php`
5. The frontend uses those permissions for button/menu visibility

## Middleware

| Alias | Class | Purpose |
| ------- | ------- | -------- |
| `permission` | Spatie PermissionMiddleware | Route protection based on a permission string |
| `active_shift` | EnsureActiveCashierShift | Require an active shift for POS operations (cart, hold, checkout) |
| `step_up` | EnsureRecentPasswordConfirmation | Ask for a password confirmation on sensitive actions (role/user CRUD, payment settings, bank accounts, payment confirmation) |
| `bot.guard` | EnsureBotGuard | Honeypot + anti-bot timer on the login/register/forgot-password forms |
| `registration.enabled` | EnsurePublicRegistrationEnabled | Turn public registration off (default: off) |
| `SecureHeaders` | — | Security response headers |
| `EnforceAbsoluteSessionLifetime` | — | Force a logout once the session lifetime has run out |

## Service Layer

| Service | Purpose |
| --------- | -------- |
| `AuditLogService` | Record important changes with before/after snapshots |
| `CashierShiftService` | Shift lifecycle: open, close, force-close, summary |
| `StockMutationService` | Record every stock change with an audit trail |
| `PricingService` | Promotion engine: qty break, bundle, buy-x-get-y |
| `LoyaltyService` | Points, tiers, vouchers — earn/redeem |
| `TaxService` | Calculate exclusive/inclusive VAT per item |
| `UnitConversionService` | Convert between units (pcs ↔ box ↔ kg) |
| `BatchService` | FEFO batch allocation, expiry alerts |
| `ReorderService` | Products that need restocking, creates draft POs |
| `PriceListService` | Special prices per customer group |
| `StockTransferService` | Stock transfer lifecycle between warehouses |
| `ThermalPrintService` | Generate ESC/POS receipt text |
| `CrmAutomationService` | Campaigns, reminders, automation |
| `CustomerSegmentationService` | Automatic and manual customer segmentation |
| `PurchaseOrderService` | PO lifecycle: draft, place, cancel |
| `GoodsReceivingService` | Receive goods, update stock, create a payable |
| `SupplierReturnService` | Return to supplier, stock correction + payable |
| `ReceivableService` | Aging, statements, collection stats |
| `PayableAgingService` | Supplier payable aging |
| `PaymentGatewayManager` | Dispatch to Midtrans/Xendit |
| `WhatsAppService` | HTTP wrapper around the Node.js whatsapp-web.js service |

## Module Integration Patterns

- **Transaction** is the centre: details, profits, receivables, sales returns, campaign logs, discount approvals
- **Product** is the centre of inventory: stock opname, stock mutations, batches, composites, pricing rules, price list items, units
- **Warehouse** is the new dimension: almost every stock and transaction table has a `warehouse_id`
- **Audit Log** spans modules: every important change is recorded via `AuditLogService`

## Multi-Warehouse Data Flow

```text
Cashier opens shift → choose warehouse
    ↓
POS checks stock in product_warehouse (product_id + warehouse_id)
    ↓
Checkout → decrement stock in product_warehouse
         → transaction.warehouse_id = shift.warehouse_id
    ↓
PO → warehouse_id
GR → inherits the warehouse from the PO, increments stock in the pivot
Stock Transfer → source → send → receive → destination
Stock Opname → choose warehouse, read stock from the pivot
```

## WhatsApp Gateway Architecture

```text
┌─────────────────────────┐     HTTP      ┌──────────────────────┐
│  Laravel App            │  ──────────→  │  whatsapp-service    │
│                         │  ←──────────  │  (Node.js :3001)     │
│  WhatsAppService.php    │               │                      │
│  CrmAutomationService   │               │  whatsapp-web.js     │
│  SettingController      │               │  Puppeteer/Chrome    │
└─────────────────────────┘               └──────────┬───────────┘
                                                     │
                                              WhatsApp Web
```

- `whatsapp-service/` is a Node.js Express server running `whatsapp-web.js`
- Laravel talks to that service over HTTP
- The WhatsApp session is stored in `whatsapp-service/session/` (persistent)
- It needs Node.js + Chrome on the server (Puppeteer internally)

## The Feature Documentation Pattern

Every document in `docs/features/` covers:

- the purpose of the module
- the features available
- the pages and routes
- the permissions required
- the user flow
- the data integration
- technical notes and limits
