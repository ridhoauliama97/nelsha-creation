# Discount Approval

Discount approval controls discounts that pass a policy threshold before a checkout is completed.

## Flow

1. The cashier raises a discount request on a transaction.
2. The system stores a `pending` status and the discount details.
3. A user with the approval permission reviews the request.
4. The request can be `approved` or `rejected` with a note.
5. Checkout only uses discounts that have already been approved.

## Audit and Permissions

Approval stores the status change and the actor on the audit log. Cashier access and approver access are separated through the discount approval permission.

## Central Files

- `app/Http/Controllers/Apps/DiscountApprovalController.php`
- `app/Models/DiscountApprovalLog.php`
- `docs/features/pos-transactions.md`
