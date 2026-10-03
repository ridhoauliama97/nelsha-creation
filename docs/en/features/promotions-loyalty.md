# Promotions & Loyalty

## Purpose

A promotion and loyalty engine to lift sales and customer retention.

## Features Today

### Pricing Rules (promotion engine)
- **Standard Discount** — a percentage or fixed discount per product or category
- **Qty Break** — a special price for buying in certain quantities (tiered pricing)
- **Bundle Price** — a special price for a product package
- **Buy X Get Y** — buy a certain product and get another at a special price
- **Customer Scope** — a promotion can be limited to: everyone, walk-ins, registered, members, or a specific tier
- **Schedule** — a promotion can be scheduled with a start/end date
- **Preview** — see the promotion's impact before checkout

### Customer Vouchers
- A voucher per customer with a unique code
- Minimum order, validity period
- A voucher can be redeemed at checkout

### Loyalty Program
- **Tiers**: Regular → Silver → Gold → Platinum
- **Points**: earn points per transaction, redeem them for a discount
- **Auto tier sync**: the tier rises automatically based on total spend
- **Settings**: enable/disable earn & redeem, the rate amount, the point value

### Multi-Price List
- A special price per customer group (all, walk-in, registered, member)
- Priority: the highest-priority matching price list wins
- The price per product inside a price list

## Database

- `pricing_rules` + `pricing_rule_qty_breaks` + `pricing_rule_bundle_items` + `pricing_rule_buy_get_items`
- `customer_vouchers` (per customer)
- `loyalty_point_histories` (the earn/redeem trail)
- `price_lists` + `price_list_items`

## Pages and Routes

| Route | Module |
|-------|-------|
| `pricing-rules.index` | Pricing Rules (CRUD) |
| `pricing-rules.preview` | Promotion preview |
| `customer-vouchers.*` | Customer vouchers |
| `price-lists.index` | Price List (settings) |
| `price-lists.show` | Price list detail + edit prices |
| `settings.loyalty` | Loyalty settings |

## Pricing Flow at Checkout

1. Cart items → PricingService evaluates every active rule
2. Rules are sorted by priority → matched against the customer scope
3. The discount is allocated per item → subtotal after the promotion
4. Vouchers are checked → redeemed loyalty points are calculated
5. VAT is added → the final grand total

## Notes

- Pricing rules can overlap — the rule with the higher priority wins
- Qty break: a tier price based on the quantity of a certain product purchased
- Bundle: a special price for a defined set of products
- Buy X Get Y: buy item A → get a discount on item B
