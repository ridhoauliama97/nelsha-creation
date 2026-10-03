# POS & Transactions

## Table of Contents

- Purpose
- Features Today
- Pages and Routes
- Permissions
- User Flow
- Data Integration
- Current Limitations
- Central Files

## Purpose

Provide a fast cashier flow for product search, cart management, checkout, hold/resume, and the distribution of transaction documents.

## Features Today

- find products by barcode / search
- multi-item cart
- update cart quantities
- hold a transaction
- resume a held cart
- clear a held cart
- checkout by cash, bank transfer, Midtrans, Xendit, pay later
- print an invoice / receipt / shipping label
- share a public invoice
- add a customer straight from the POS

## Pages and Routes

- `dashboard/transactions`
- `dashboard/transactions/history`
- `transactions.searchProduct`
- `transactions.addToCart`
- `transactions.updateCart`
- `transactions.destroyCart`
- `transactions.hold`
- `transactions.resume`
- `transactions.clearHold`
- `transactions.held`
- `transactions.store`
- `transactions.print`
- `transactions.public`

## Permissions

- `transactions-access`

Certain transactional operations also require the `active_shift` middleware.

## User Flow

1. the cashier opens the transactions page
2. with a shift active, the cashier can search for products and build a cart
3. the cart can be held and then resumed
4. checkout creates the transaction, its details, the profit, and the stock decrement
5. with `pay_later`, the system creates a receivable
6. the user is sent to the print / invoice document

## Data Integration

- `transactions`
- `transaction_details`
- `profits`
- `receivables`
- `bank_accounts`
- `payment_settings`

## Current Limitations

- cart and checkout operations depend on an active shift
- payment gateways depend on valid configuration
- checkout is still the single centre for sales stock changes

## Central Files

- `routes/web.php`
- `app/Http/Controllers/Apps/TransactionController.php`
- `resources/js/Pages/Dashboard/Transactions`
