# Payables & Suppliers

## Purpose

Handle the supplier master and record supplier debt along with its settlement.

## Features Today

- supplier CRUD
- payable list
- payable detail
- supplier debt payments
- debt status
- payable PDF
- payables from goods receiving on a purchase order
- supplier returns that correct stock and the payable balance

## Pages and Routes

- `dashboard/suppliers`
- `dashboard/payables`
- `payables.show`
- `payables.pay`
- `pdf.payables.show`

## Permissions

- `suppliers-access`
- `payables-access`
- `payables-pay`

## User Flow

1. an admin/cashier manages supplier data
2. supplier debt is recorded in the payable module
3. payments are recorded in instalments until it is settled
4. the user can open the detail and the debt document

## Data Integration

- `suppliers`
- `payables`
- `payable_payments`
- `bank_accounts`

## Important Business Effects

- a payable is not just master data; the debt status determines the visibility of an operational obligation
- debt PDF documents are available for administrative needs

## Purchasing Integration

Purchase orders and goods receiving are the source of supplier obligations. Goods receiving
can create or update a payable and carry warehouse context with it. Supplier returns correct
both the stock and the related obligation balance according to the operational flow.

## Central Files

- `app/Http/Controllers/Apps/SupplierController.php`
- `app/Http/Controllers/Apps/PayableController.php`
- `resources/js/Pages/Dashboard/Suppliers`
- `resources/js/Pages/Dashboard/Payables`
