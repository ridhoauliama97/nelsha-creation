# Dine-In Feature (QR Menu)

## Summary

The dine-in module lets a customer scan a QR code on the table to see the menu and order from their own phone. Orders land in the staff dashboard for confirmation, then get processed at the till.

## Workflow

```
Customer scans the QR
  → Views the menu & picks items
  → Chooses a payment method (cashier)
  → Order is sent → status: submitted

Staff see the order in the dashboard
  → Accept → stock is deducted, continue to the till
  → Or Reject, with a reason

If paying at the counter:
  → Staff processes it on the POS page as usual
```

## Database

### Table: `dine_areas`
Table areas/groupings (for example: Indoor, Outdoor, VIP).

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Area name |
| `sort_order` | integer | Display order |
| `is_active` | boolean | Area active/inactive |

### Table: `dine_tables`
Individual tables with a QR token.

| Field | Type | Description |
|-------|------|-------------|
| `dine_area_id` | foreignId | Relation to the area (nullable) |
| `name` | string | Table name (for example: M1, Outdoor-1) |
| `token` | uuid | Auto-generated UUID (unique per table) |
| `capacity` | integer | Number of people |
| `pos_x` | integer | Grid X position (0-24) |
| `pos_y` | integer | Grid Y position (0-14) |
| `shape` | enum | `circle` or `square` |
| `is_active` | boolean | Table active/inactive |

### Table: `dine_orders`
The customer order header.

| Field | Type | Description |
|-------|------|-------------|
| `dine_table_id` | foreignId | Destination table |
| `customer_id` | foreignId | (nullable) |
| `access_token` | uuid | Unique token for the status page |
| `status` | enum | submitted/accepted/completed/rejected/cancelled |
| `notes` | text | Order notes |
| `payment_option` | enum | pay_at_counter / pay_online |
| `payment_method` | string | midtrans/xendit (nullable) |
| `payment_status` | string | pending/paid/failed (nullable) |
| `payment_reference` | string | Reference from the gateway (nullable) |
| `payment_url` | string | Payment URL (nullable) |
| `cashier_id` | foreignId | The cashier who confirmed it (nullable) |
| `transaction_id` | foreignId | The related transaction (nullable) |
| `subtotal` | integer | Order total |
| `item_count` | integer | Number of items |

### Table: `dine_order_items`
The items within an order.

| Field | Type | Description |
|-------|------|-------------|
| `dine_order_id` | foreignId | The order header |
| `product_id` | foreignId | The product ordered |
| `unit_id` | foreignId | Unit (nullable) |
| `qty` | integer | Quantity |
| `price` | integer | Price at the time of ordering |
| `note` | string | Item note (nullable) |

## Settings

Controlled through the `Setting` table:

| Key | Default | Description |
|-----|---------|-------------|
| `dine_in_enabled` | true | The dine-in feature is on |
| `dine_in_self_order_enabled` | true | Customers can order themselves |
| `dine_in_pay_online_enabled` | true | Legacy setting; online payment is not available yet and the endpoint only accepts `pay_at_counter` |

## Routes

### Admin (dashboard)

| Method | Route | Middleware |
|--------|-------|-----------|
| GET | `/dashboard/dine-areas` | permission:dine-tables-access |
| POST | `/dashboard/dine-areas` | permission:dine-tables-create |
| PATCH | `/dashboard/dine-areas/{area}` | permission:dine-tables-access |
| DELETE | `/dashboard/dine-areas/{area}` | permission:dine-tables-access |
| GET | `/dashboard/dine-tables` | permission:dine-tables-access |
| POST | `/dashboard/dine-tables` | permission:dine-tables-create |
| PATCH | `/dashboard/dine-tables/{table}` | permission:dine-tables-update |
| DELETE | `/dashboard/dine-tables/{table}` | permission:dine-tables-delete |
| GET | `/dashboard/dine-tables/{table}/qr` | permission:dine-tables-access |
| GET | `/dashboard/dine-orders` | permission:dine-orders-access |
| POST | `/dashboard/dine-orders/{order}/accept` | permission:dine-orders-process |
| POST | `/dashboard/dine-orders/{order}/reject` | permission:dine-orders-process |

### Public

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/dine/{token}` | The public menu page |
| POST | `/dine/{token}/order` | Submit an order |
| GET | `/dine-order/{accessToken}` | The order status page |
| GET | `/dine-order/{accessToken}/check` | Status polling endpoint (JSON) |

## Permissions

| Permission | Description |
|------------|-------------|
| `dine-tables-access` | View areas and tables |
| `dine-tables-create` | Add areas/tables |
| `dine-tables-update` | Edit table positions |
| `dine-tables-delete` | Delete tables |
| `dine-orders-access` | View the order list |
| `dine-orders-process` | Accept/reject orders |

**The cashier role** gets: `dine-orders-access` + `dine-orders-process`

## Key Features

### Floor Plan Editor (SVG Grid)
- A 25x15 cell SVG grid view (40px/cell)
- Drag and drop tables to reposition them
- A list mode as an alternative
- Filter by area

### QR Code Generation
- The QR contains the URL: `{APP_URL}/dine/{token}`
- Generated with `simplesoftwareio/simple-qrcode`
- Downloadable as a PNG from the dashboard

### Customer Self-Order
- Pick categories and products
- A real-time cart
- An optional note per item
- The only option today: Pay at the Counter (`pay_at_counter`)

### Status Polling
- The status page auto-refreshes every 5 seconds while the status is submitted
- A visual notification per status (waiting/accepted/completed/rejected)

### Staff Conversion
- Accept: stock is deducted immediately and the order is ready to process
- Reject: with an optional reason
- Confirmed at the till through the POS page like an ordinary transaction

## Payment

Today the `/dine/{token}/order` endpoint only accepts `payment_option: pay_at_counter`.
`pay_online` is not wired to a payment gateway yet and backend validation rejects it.

## Technical Notes

- QR generator: `simplesoftwareio/simple-qrcode`
- Status polling: fetch JSON every 5 seconds (no broadcast/realtime dependency)
- Stock is deducted on `accept` — not on submit
- The core POS (`TransactionController`) is NOT modified
- The cart stays based on `cashier_id` — dine-in does not affect it
