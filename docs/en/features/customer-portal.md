# Customer Portal (Self-Service)

## Purpose

Customers can view an invoice, check payment status, and pay receivables online without logging in — just by opening a shared link.

## Features Today

- **Invoice detail** — see the items, prices, discounts, VAT, and total
- **Payment status** — Paid, Pending, Unpaid
- **Transaction history** — for the same customer (via the access token)
- **Pay a receivable online** — when the status is `pay_later` and not yet Paid, a "Pay Now" button points at the payment gateway
- **Token-based access** — a unique URL per transaction that cannot be guessed (UUID v4)
- **Guest layout** — a public page, no login needed
- **Share button** — on the transaction print page, copies the portal link to the clipboard

## Security

- Access token: UUID v4 — not guessable
- A token is valid for exactly 1 invoice (it cannot reach another invoice)
- No sensitive data is displayed
- Rate limited per IP

## Database

- `transactions.access_token` — UUID, unique
- `receivables.access_token` — UUID, unique
- The token is auto-generated when a transaction is created

## Pages and Routes

| Route | Purpose | Auth |
|-------|--------|------|
| `portal.transaction` | View the transaction detail | Token-based |
| `portal.receivable.pay` | Pay a receivable via a payment gateway | Token-based |

## Sharing Flow

1. The cashier finishes checkout
2. On the print page, click the "Share" button
3. The portal link is copied to the clipboard automatically
4. The cashier sends the link to the customer over WhatsApp
5. The customer opens the link → views the invoice → pays if needed
