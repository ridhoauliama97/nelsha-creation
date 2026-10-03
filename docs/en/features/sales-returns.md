# Sales Returns

## Purpose

Correct a sales transaction that has already happened through a partial or full return, while keeping stock, profit, and receivables in sync.

## Features Today

- create a draft sales return from the transaction history
- update a return draft
- complete a return
- cash refund
- store credit
- restock into inventory
- correct the receivable for `pay_later` transactions
- sales return history

## Pages and Routes

- `dashboard/transactions/history`
- `dashboard/sales-returns`
- `sales-returns.create`
- `sales-returns.store`
- `sales-returns.show`
- `sales-returns.update`
- `sales-returns.complete`

## Permissions

- `sales-returns-access`
- `sales-returns-create`
- `sales-returns-complete`

## User Flow

1. the user opens the transaction history
2. if the transaction still has returnable quantities, the return button appears
3. the user creates a return draft from the original transaction
4. the user picks the return quantity, a reason, and the restock option
5. the user saves the draft
6. the user completes the return
7. the system updates stock, profit, and the receivable where relevant

## Data Integration

- `sales_returns`
- `sales_return_items`
- `customer_credits`
- `transactions`
- `transaction_details`
- `profits`
- `receivables`
- `stock_mutations`

## Important Business Effects

- a completed return can put stock back
- a return against a receivable transaction can reduce the receivable total
- an overpayment on a receivable can turn into a refund or customer credit

## Current Limitations

- this feature depends on the return table migration
- an exchange flow is not included
- shipping cost is not part of the return amount

## Central Files

- `app/Http/Controllers/Apps/SalesReturnController.php`
- `resources/js/Pages/Dashboard/SalesReturns`
