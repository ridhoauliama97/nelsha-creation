# Receivables

## Purpose

Record customer receivables arising from `pay_later` transactions and provide a partial settlement flow.

## Features Today

- receivable list
- filter by status, customer, invoice, due date
- receivable detail
- partial payments
- `unpaid`, `partial`, `paid`, `overdue` status
- receivable PDF
- due date and overdue reminders through CRM automation
- direct delivery over WhatsApp if the service is active and a device is connected

## Pages and Routes

- `dashboard/receivables`
- `receivables.show`
- `receivables.pay`
- `pdf.receivables.show`

## Permissions

- `receivables-access`
- `receivables-pay`

## User Flow

1. a `pay_later` checkout creates a receivable
2. the user monitors the receivable list
3. the user records a payment
4. the system updates the `paid`, `remaining`, and `status` values

## Data Integration

- `receivables`
- `receivable_payments`
- `transactions`
- `customers`
- `bank_accounts`

## Important Business Effects

- a receivable payment also affects the `payment_status` of the related transaction
- a sales return can correct the receivable total when the return comes from a receivable transaction

## Reminders and Delivery

Reminders can be created for due dates, overdue amounts, and repeat orders. A scheduled
command produces reminder jobs periodically. Delivery can use the WhatsApp Gateway when
`wa_enabled=true` and a device is connected; otherwise a campaign can be handled through a
WhatsApp link or manual follow-up.

There is no separate approval flow for recording a receivable payment yet.

## Central Files

- `app/Http/Controllers/Apps/ReceivableController.php`
- `resources/js/Pages/Dashboard/Receivables`
