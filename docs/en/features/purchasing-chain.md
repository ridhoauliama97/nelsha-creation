# Purchasing Chain

## Purpose

The formal purchasing module from suppliers: Purchase Order, Goods Receiving, and Supplier Return. It completes the inventory cycle from purchasing through to stock arriving.

## Features Today

### Purchase Order (PO)
- Create a PO by picking a supplier + product items
- Quantity and buy price per item
- Auto-generated document number (`PO-YYYYmmdd-XXXX`)
- Lifecycle status: `draft` → `ordered` → `partial_received` / `completed` → `cancelled`
- Filter by status, supplier, document number

### Goods Receiving (GR)
- Receive goods from a PO (full or partial)
- Quantity received per item, discrepancy notes
- The PO status updates automatically (partial/completed)
- Enter a **batch number** + **expiry date** per item (for batch tracking)
- Increments stock in the destination warehouse (from the PO)
- Auto-creates a payable (30 day due date)

### Supplier Return
- Return goods to a supplier from a GR
- Lifecycle status: `draft` → `completed` / `cancelled`
- Stock correction (decrement in the originating warehouse)
- Payable correction where one exists
- A return reason per item

## Pages and Routes

| Page | Route | Method |
|---------|-------|--------|
| PO list | `purchase-orders.index` | GET |
| Create PO | `purchase-orders.create` | GET |
| Save PO | `purchase-orders.store` | POST |
| PO detail | `purchase-orders.show` | GET |
| Place PO | `purchase-orders.place` | POST |
| Cancel PO | `purchase-orders.cancel` | POST |
| GR list | `goods-receivings.index` | GET |
| Create GR | `goods-receivings.create` | GET |
| Save GR | `goods-receivings.store` | POST |
| GR detail | `goods-receivings.show` | GET |
| SR list | `supplier-returns.index` | GET |
| Create SR | `supplier-returns.create` | GET |
| Save SR | `supplier-returns.store` | POST |
| SR detail | `supplier-returns.show` | GET |
| Complete SR | `supplier-returns.complete` | POST |
| Cancel SR | `supplier-returns.cancel` | POST |

## Permissions

| Permission | What it is for |
|-----------|-----------|
| `purchase-orders-access` | View the PO list and detail |
| `purchase-orders-create` | Create a PO |
| `purchase-orders-update` | Place/cancel a PO |
| `goods-receivings-access` | View the GR list and detail |
| `goods-receivings-create` | Create a GR |
| `supplier-returns-access` | View the SR list and detail |
| `supplier-returns-create` | Create a SR |
| `supplier-returns-update` | Complete/cancel a SR |

## User Flow

1. **Create a PO** → pick a supplier, add items, save the draft
2. **Place the PO** → change the status from draft to ordered
3. **Goods Receiving** → pick an ordered PO, enter the quantity received + batch, save
4. **Supplier Return** (if needed) → pick the GR, pick the items to return, complete
5. A **Payable** is created automatically on GR — settle it in the Payables module

## Data Integration

- `purchase_orders` → `purchase_order_items` → on GR, qty_received increments
- `goods_receivings` → `goods_receiving_items` → increments stock + stock mutation
- `supplier_returns` → `supplier_return_items` → decrements stock + stock mutation
- `payables` auto-created from the GR with due_date = 30 days
- `product_batches` auto-created from the GR when batch_number is filled in
- `warehouse_id` on the PO → carried over to the GR
- An audit log for every status transition
