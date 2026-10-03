# Unit Conversion (Multi-Unit)

## Purpose

One product in multiple units — pcs, box, karton, kg — with automatic stock conversion and a different price per unit.

## Definitions

| Term | Meaning |
|---------|------|
| Base Unit | The base unit for stock. All stock is stored in the base unit |
| Conversion Factor | The conversion factor to the base unit (1 box = 12 pcs) |

## Features Today

- 8 default units: PCS, BOX, KARTON, KG, LITER, METER, PAK, DUS
- A product can have multiple units with different conversions
- Buy and sell prices differ per unit
- A base unit for stock
- A barcode per unit
- POS checkout uses the base unit quantity to check stock
- Stock is managed in the base unit and converted automatically at checkout

## Database

- the `units` table — the unit master (code, name, symbol)
- the `product_units` pivot — (product_id, unit_id, is_base, conversion_factor, buy_price, sell_price, barcode)
- `carts` — unit_id + conversion_factor
- `transaction_details` — unit_id + conversion_factor

## Service

`UnitConversionService` methods:

| Method | Purpose |
|--------|--------|
| `toBaseUnit(product, unitId, qty)` | Convert a quantity from a given unit to the base unit |
| `fromBaseUnit(product, unitId, baseQty)` | Convert base stock to a quantity in a given unit |
| `getPrice(product, unitId, type)` | The price for a given unit (buy/sell) |
| `getUnitLabel(product, unitId)` | The unit label for display |

## Flow

1. Admin: set up the base unit + additional units per product (via a DB seeder or a direct insert)
2. POS: a product with multiple units — a dropdown picks the unit and the price updates automatically
3. Checkout: the quantity is converted to the base unit for the stock check and decrement
4. Stock mutations are always in the base unit

## Notes

- An existing product is assumed to have a PCS base unit with a conversion factor of 1
- A unit cannot be deleted while a product still uses it
- The price per unit is stored on the pivot, not computed from base price * factor
