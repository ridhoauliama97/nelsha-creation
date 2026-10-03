# Member Management

## Purpose

Provide a complete member module on top of the `customers` and `loyalty` foundations, without creating a new entity separate from the core customer.

## Features Today

- the list of new members from the dashboard
- a quick member list from the POS
- upgrade an ordinary customer into a member
- search members by name and member number
- active/inactive member status without deleting history
- transaction, point, voucher, and member segment history
- member benefits integrated with pricing rules, loyalty points, and customer vouchers

## Pages and Routes

- `dashboard/members`
- `members.index`
- `members.create`
- `members.store`
- `members.show`
- `members.edit`
- `members.update`
- `customers.upgrade-member`
- `customers.storeAjax`

## Permissions

This module reuses the existing customer permissions:

- `customers-access`
- `customers-create`
- `customers-edit`
- `customers-delete`

## User Flow

1. an admin registers a member from the dashboard or the POS
2. the system automatically issues a `member_code` if the customer does not have one
3. the member can receive pricing benefits, vouchers, and earn/redeem points
4. if the benefits need to stop, the member is simply deactivated without deleting the customer or its history

## Data Integration

- `customers`
- `transactions`
- `loyalty_point_histories`
- `customer_vouchers`
- `pricing_rules`

## Operational Notes

- an inactive member status still keeps the member number and history, so audits and the CRM record are not lost
- the POS customer picker supports searching by `name`, `phone`, and `member_code`
- upgrading a member from the POS only changes the loyalty status, it does not create a new customer

## Central Files

- `app/Http/Controllers/Apps/MemberController.php`
- `app/Http/Controllers/Apps/CustomerController.php`
- `resources/js/Pages/Dashboard/Members`
- `resources/js/Components/POS/CustomerSelect.jsx`
- `resources/js/Components/POS/AddCustomerModal.jsx`
