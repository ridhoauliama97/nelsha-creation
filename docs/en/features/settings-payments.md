# Settings & Payments

## Purpose

Manage the business and payment configuration the application uses in operation.

## Features Today

- payment gateway settings
- bank account management
- store profile settings
- sales target

## Pages and Routes

- `dashboard/settings/payments`
- `dashboard/settings/bank-accounts`
- `dashboard/settings/store`
- `dashboard/settings/target`

## Permissions

- `payment-settings-access`
- `dashboard-access` for the store profile and target

## User Flow

1. an admin configures the payment gateways
2. an admin adds an active bank account
3. an admin configures the store profile
4. an admin fills in the sales target

## Data Integration

- `payment_settings`
- `bank_accounts`
- `settings`
- transactions and receivable/payable payments that use a bank account

## Important Business Effects

- the payment gateway settings affect checkout
- an active bank account affects manual transfers and other financial payments
- a wrong `APP_URL` can make webhooks unusable

## Current Limitations

- a payment gateway still needs provider configuration outside the application
- webhook warnings are shown, but a public deployment remains the environment's responsibility

## Central Files

- `app/Http/Controllers/Apps/PaymentSettingController.php`
- `app/Http/Controllers/Apps/BankAccountController.php`
- `app/Http/Controllers/Apps/SettingController.php`
