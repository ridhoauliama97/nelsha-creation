# Nelsha Creations Documentation

This documentation is written for developers who want to set the application up, understand how each module flows, and maintain it.

## Table of Contents

### Onboarding

- `docs/getting-started.md` — setting up from scratch
- `docs/configuration.md` — environment, payment, tax, printer

### Architecture

- `docs/architecture-overview.md` — stack, middleware, service layer
- `docs/feature-index.md` — index of every module

### POS & Transactions

- `docs/features/pos-transactions.md` — cart, hold/resume, multi-payment checkout
- `docs/features/sales-returns.md` — sales returns, refunds, store credit
- `docs/features/cashier-shifts.md` — opening/closing a cashier shift
- `docs/features/customer-portal.md` — public invoice, pay receivables online 🆕
- `docs/features/dine-in.md` — QR menu, self-order, floor plan 🆕

### Inventory & Warehouse

- `docs/features/inventory-stock.md` — products, stock opname, mutations
- `docs/features/multi-warehouse.md` — multi-warehouse, stock transfer 🆕
- `docs/features/unit-conversion.md` — multi-unit (pcs, box, kg) 🆕

### Purchasing & Finance

- `docs/features/purchasing-chain.md` — PO, goods receiving, supplier return 🆕
- `docs/features/payables-suppliers.md` — supplier payables
- `docs/features/receivables.md` — customer receivables
- `docs/features/tax-management.md` — VAT, NPWP, NIB 🆕

### Pricing & Loyalty

- `docs/features/promotions-loyalty.md` — pricing rules, vouchers, loyalty, price list 🆕

### CRM

- `docs/features/member-management.md` — member CRUD
- `docs/features/crm-segments.md` — segments, campaigns, reminders 🆕

### Settings & Admin

- `docs/features/settings-payments.md` — payment gateways, bank accounts, store profile, target
- `docs/features/rbac-users-roles.md` — users, roles, permissions
- `docs/features/audit-logs.md` — audit trail

### Reports & Documents

- `docs/features/reports-documents.md` — sales, profit, insights, PDF

### Tools & Integrations

- `docs/features/import-export.md` — CSV/Excel import & export 🆕
- `docs/features/mobile-pos.md` — PWA, camera barcode scanner 🆕
- `docs/features/thermal-printer.md` — ESC/POS, WebUSB 🆕

### Release & Roadmap

- `CHANGELOG.md` — release history of the application
- the public `/roadmap` page — shipped releases and where development goes next

## How to Read This Documentation

1. First time here: start with `docs/getting-started.md`
2. Want to understand the structure: read `docs/architecture-overview.md`
3. Want to work on a specific module: open `docs/feature-index.md` → follow the link to the relevant feature document
4. Having trouble with access: check `docs/features/rbac-users-roles.md`

## Notes

- The documentation covers features that already exist in the repository, and calls out their operational limits
- Release identity follows the Git tag and `APP_VERSION`
- Every feature document covers the purpose, routes, permissions, and the user flow

## Language Structure

`docs/` is the source tree and is written in Bahasa Indonesia. Translations use a parallel tree
in `docs/en/`, one file per document under the same slug:

```text
docs/features/dine-in.md          ← source (id)
docs/en/features/dine-in.md       ← translation (en)
```

A document with no counterpart in `docs/en/` is shown in Bahasa Indonesia along with a "not
translated yet" notice. Adding a document means adding two files: the source and the translation.
