# Cashier Shifts

## Purpose

Control the cashier's working session so that cashier transactions have a clear shift context, including cash opening, cash closing, and the operational summary.

## Features Today

- open a shift
- list shifts
- shift detail
- close a shift
- force close for authorised users
- a summary of expected cash, actual cash, the difference, transactions, and sales returns

## Pages and Routes

- `dashboard/cashier-shifts`
- `cashier-shifts.store`
- `cashier-shifts.show`
- `cashier-shifts.close`

## Permissions

- `cashier-shifts-access`
- `cashier-shifts-open`
- `cashier-shifts-close`
- `cashier-shifts-force-close`

## User Flow

1. the cashier opens a shift with the opening cash
2. certain transaction routes require an active shift
3. while the shift is active, transactions and sales returns are recorded in the shift context
4. at closing time, the cashier enters the actual cash
5. the system calculates the difference and the shift summary

## Data Integration

- `cashier_shifts`
- cash / non-cash transactions
- sales returns
- the `active_shift` middleware

## Important Business Effects

- without an active shift, core transaction operations are blocked
- closing a shift is what reconciles operational cash

## Current Limitations

- a shift is not meant to be an approval workflow
- force close is restricted to certain users

## Central Files

- `app/Http/Controllers/Apps/CashierShiftController.php`
- `app/Services/CashierShiftService.php`
- `app/Http/Middleware/EnsureActiveCashierShift.php`
