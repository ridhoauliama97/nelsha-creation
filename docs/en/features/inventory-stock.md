# Inventory & Stock

## Purpose

Keep stock accurate through the product master, stock opname, and the stock mutation history.

## Features Today

- product CRUD
- initial stock when creating a product
- stock cannot be changed directly from the product edit page
- stock opname draft → finalized
- the stock mutation list
- low stock notifications
- multi-warehouse stock through `product_warehouse`
- batch/expiry tracking and FEFO allocation
- composite products / kits
- reorder points and purchase order recommendations

## Pages and Routes

- `dashboard/products`
- `dashboard/stock-opnames`
- `dashboard/stock-mutations`

## Permissions

- `products-access`, `products-create`, `products-edit`, `products-delete`
- `stock-opnames-access`, `stock-opnames-create`, `stock-opnames-finalize`
- `stock-mutations-access`

## User Flow

1. a product is created with an initial stock
2. the initial stock produces an opening stock mutation
3. a stock opname is created as a draft
4. products are added to the opname session
5. the physical count is filled in per item
6. finalizing changes the product stock and creates an adjustment stock mutation

## Data Integration

- `products`
- `stock_opnames`
- `stock_opname_items`
- `stock_mutations`
- `product_notification_reads`

## Important Business Effects

- editing a product is no longer a stock mutation path
- sales returns and stock opname can put stock back
- the mutation history is the main inventory audit trail

## Current Limitations

- `products.stock` is still maintained as a compatibility aggregate; the operational per-warehouse stock lives in `product_warehouse`
- some historical data may have a nullable `warehouse_id`
- not all older mutation sources are represented with the same pivot structure

## Central Files

- `app/Http/Controllers/Apps/ProductController.php`
- `app/Http/Controllers/Apps/StockOpnameController.php`
- `app/Http/Controllers/Apps/StockMutationController.php`
- `app/Services/StockMutationService.php`
