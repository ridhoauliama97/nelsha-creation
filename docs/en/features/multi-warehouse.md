# Multi-Warehouse

## Purpose

Separate product stock per physical location (central warehouse, store branches, buffer warehouses). This makes businesses with more than one operating location possible.

## Definitions

| Term | Meaning |
|---------|------|
| Main Warehouse | The main warehouse, created automatically when seeding |
| Branch Warehouse | A store branch that also sells directly |
| Stock Warehouse | A buffer warehouse (does not sell directly) |

## Features Today

### Warehouse CRUD
- Add, edit, and delete warehouses
- Types: main, branch, warehouse
- Active/inactive status
- Display order
- Guard: a warehouse that still holds stock cannot be deleted
- Guard: the main warehouse cannot be deleted

### Product-Warehouse Pivot
- Stock is stored per product per warehouse in `product_warehouse`
- When a new warehouse is created, every product syncs automatically with a stock of 0
- When seeding, all existing product stock moves into the PUSAT warehouse

### Warehouse on a Shift
- The cashier picks a warehouse when opening a shift
- The warehouse cannot be changed once the shift is open
- Admins can see the originating warehouse in the shift detail

### Warehouse on a Transaction
- Products shown in the POS are only those with stock > 0 in the active shift's warehouse
- The cart stores `warehouse_id`
- Checkout decrements stock in the warehouse pivot
- The transaction is recorded with `warehouse_id`
- Search product by barcode — only products present in the active shift's warehouse

### Warehouse in Purchasing
- A PO has a `warehouse_id` (the destination warehouse)
- GR auto-inherits the warehouse from the PO
- Supplier Return: stock is decremented from the originating warehouse
- Stock Opname: pick a warehouse, read stock from that warehouse's pivot

### Stock Transfer Between Warehouses
- Transfer between warehouses (source → destination)
- Status: draft → in_transit → completed / cancelled
- Send: decrement the source stock + record a stock mutation
- Receive: increment the destination stock + record a stock mutation
- Cancel: while in_transit, the stock goes back to the source
- Sufficient stock is validated before sending

## Pages and Routes

| Route | Purpose |
|-------|---------|
| `settings.warehouses.index` | The warehouse list (inline CRUD) |
| `stock-transfers.index` | The stock transfer list |
| `stock-transfers.create` | Create a new transfer |
| `stock-transfers.show` | Transfer detail + actions (send/receive/cancel) |

## Permissions

| Permission | What it is for |
|-----------|-----------|
| `warehouses-access` | View the warehouse list |
| `warehouses-create` | Add a new warehouse |
| `warehouses-update` | Edit a warehouse |
| `warehouses-delete` | Delete a warehouse |
| `stock-transfers-access` | View the transfer list |
| `stock-transfers-create` | Create a transfer |
| `stock-transfers-send` | Send a transfer (decrement the source) |
| `stock-transfers-receive` | Receive a transfer (increment the destination) |
| `stock-transfers-cancel` | Cancel a transfer |

## User Flow

1. Admin: set up warehouses in Settings → Warehouses
2. Cashier: open a shift → pick a warehouse
3. POS: only products with stock in the shift's warehouse are shown
4. Checkout: stock decrements from the shift's warehouse
5. PO: set the destination warehouse
6. GR: goods land in the PO's warehouse
7. Stock Opname: pick a warehouse, count the physical stock
8. Stock Transfer: send goods between warehouses

## Technical Notes

- Every stock and transaction table has a nullable `warehouse_id` (backward compatibility)
- If `warehouse_id` is null, it falls back to `products.stock` (legacy single-warehouse)
- Seed data: the PUSAT warehouse (main) is created automatically and existing stock moves into the pivot
