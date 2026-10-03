# Import / Export CSV & Excel

## Purpose

Import master data (products, customers) from a spreadsheet. Export data to Excel for backup or further analysis.

## Features Today

### Export
- **Products** — barcode, SKU, name, category, buy price, sell price, stock, min stock, max stock, tax type, tax rate
- **Customers** — name, phone, address, province, city, district, village, member status, tier, points
- **Transactions** — invoice, date, cashier, customer, method, status, subtotal, discount, shipping, VAT, grand total (filterable by date and warehouse)

### Import
- **Products** — upload an Excel/CSV file, auto-create categories that do not exist yet, update if the barcode exists (updateOrCreate)
- **Customers** — upload an Excel/CSV file, validate the required columns

### Templates
- Download an empty Excel template with the right headers to prepare the data

## Routes

| Route | Method | Purpose |
|-------|--------|--------|
| `export.products` | GET | Download the products Excel file |
| `export.customers` | GET | Download the customers Excel file |
| `export.transactions` | GET | Download the transactions Excel file (with filters) |
| `import.products` | POST | Upload a product import file |
| `import.customers` | POST | Upload a customer import file |
| `import.template/{type}` | GET | Download the template (products/customers) |

## Permissions

| Permission | What it is for |
|-----------|-----------|
| `products-export` | Download the products Excel file |
| `products-import` | Upload a product import |
| `customers-export` | Download the customers Excel file |
| `customers-import` | Upload a customer import |

## Template Format

### Products template
| barcode | sku | nama | deskripsi | kategori | harga_beli | harga_jual | stok | min_stok | max_stok | tipe_pajak | tarif_pajak |
|---------|-----|------|-----------|----------|-----------|-----------|------|----------|----------|-----------|------------|

### Customers template
| nama | telepon | alamat |
|------|---------|--------

## Notes

- The product import uses `updateOrCreate` keyed on barcode — safe to re-import
- Categories are created automatically if they do not exist yet
- File formats: `.xlsx`, `.xls`, `.csv` (max 5MB)
- Imports are processed in batches (100 per batch) for performance
- The export/import buttons are on the Products and Customers pages
