# VAT (PPN) Tax Management

## Purpose

Support VAT (Pajak Pertambahan Nilai) on transactions, with exclusive/inclusive mode per product, the store's NPWP/NIB, and a configurable default rate.

## Definitions

| Term | Meaning |
|---------|------|
| Tax Exclusive | The product price **excludes** VAT. VAT is added to the grand total |
| Tax Inclusive | The product price **already includes** VAT. VAT is split out for reporting |
| NPWP | Tax registration number — the store's tax identity |
| PPN | VAT (Pajak Pertambahan Nilai), default 11% |

## Features Today

- VAT per product (exclusive/inclusive), with a rate that can differ per product
- The default VAT rate is set in Settings → Store Profile (default 11.00%)
- Tax calculation at checkout: VAT is added to the grand total automatically
- The VAT line appears in: the checkout preview, the printed invoice, the PDF invoice, the 80mm & 58mm PDF receipt, and the thermal receipt
- The grand total includes VAT
- The store's NPWP and NIB live in Settings → Store Profile
- Reports — VAT is already included in the grand total

## Database

### Products
- `tax_type` — `exclusive` or `inclusive`
- `tax_rate` — percentage (decimal 5,2), default 11.00

### Transactions
- `tax_rate` — the rate applied (nullable)
- `tax_total` — total VAT in rupiah
- `customer_npwp` — the customer's NPWP (optional)

### Settings
- `store_npwp` — the store's NPWP
- `store_nib` — the store's NIB
- `tax_default_rate` — the default rate for new products

## Pages and Routes

| Route | Purpose |
|-------|---------|
| `settings.store` | Set the NPWP, NIB, and default VAT rate |

## Calculation Flow

### Exclusive (default)
```
Product price: Rp 10,000
VAT 11%:      Rp  1,100
Total:        Rp 11,100
```

### Inclusive
```
Product price: Rp 11,100 (VAT already included)
VAT 11%:      Rp  1,100 (computed: 11100 - (11100 / 1.11))
Total:        Rp 10,000 + Rp 1,100
```

## Notes

- Tax only affects grand_total; it does not affect discounts/vouchers/loyalty
- Shipping cost is also charged VAT at the same rate
- If `tax_rate = 0`, no VAT is calculated
- The NPWP/NIB settings are optional — they can be left empty
