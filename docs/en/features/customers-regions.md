# Customers & Regions

## Purpose

Provide customer master data richer than basic POS, including Indonesian regional addresses and transaction history.

## Features Today

- customer CRUD
- create a customer from the dashboard
- create a customer over AJAX from the POS
- full address data with Indonesian regions
- customer transaction history

## Pages and Routes

- `dashboard/customers`
- `customers.storeAjax`
- `customers.history`
- `regions.regencies`
- `regions.districts`
- `regions.villages`

## Permissions

- `customers-access`
- `customers-create`
- `customers-edit`
- `customers-delete`
- customer history uses `transactions-access`

## User Flow

1. the user creates or edits a customer
2. region choices load in levels from province down to village
3. the customer can be used at checkout
4. the customer's transaction history can be opened from the dashboard

## Data Integration

- `customers`
- transactions related to the customer
- region data from `laravolt/indonesia`

## Current Limitations

- a customer without complete data can still be used in a transaction
- customer history focuses on transaction history, not loyalty

## Central Files

- `app/Http/Controllers/Apps/CustomerController.php`
- `app/Http/Controllers/RegionController.php`
- `resources/js/Pages/Dashboard/Customers`
