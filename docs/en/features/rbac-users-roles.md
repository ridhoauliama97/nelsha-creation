# RBAC, Users, Roles

## Purpose

Manage role- and permission-based access control across every dashboard module.

## Features Today

- user management
- role management
- permission list
- route protection with the permission middleware
- a permission map shared to the frontend through Inertia

## Pages and Routes

- `dashboard/users`
- `dashboard/roles`
- `dashboard/permissions`

## Common Permissions

Each module uses its own permissions, for example:

- `transactions-access`
- `sales-returns-*`
- `stock-opnames-*`
- `cashier-shifts-*`
- `audit-logs-access`

## Authorization Flow

1. permissions are seeded in `PermissionSeeder`
2. roles are composed in `RoleSeeder`
3. the admin user is created through the first-install setup wizard at `/setup`
4. routes use the `permission:*` middleware
5. the frontend reads the permission map from `HandleInertiaRequests`

## Super Admin Notes

- a `super-admin` user gets the `super-admin` role
- the backend treats the `super-admin` role as a consistent permission bypass for `can`, `canAny`, and the Spatie middleware
- `UserSeeder` is only used for demo/test data, not by `DatabaseSeeder`
- the Spatie permission cache must be reset when seeding so new permissions are read consistently
- the legacy `permission-access` role is normalised to `permissions-access` when seeding, so RBAC naming stays unambiguous

## Frontend Integration

The frontend reads:

- `auth.permissions`
- `auth.super`

These are used to show or hide particular menus and actions.

The main frontend helpers:

- `resources/js/Utils/authorization.js`
- `resources/js/Utils/Permission.jsx`

## Current Limitations

- the backend remains the primary source of truth
- the frontend is only for UI gating, not final security

## Central Files

- `database/seeders/PermissionSeeder.php`
- `database/seeders/RoleSeeder.php`
- `database/seeders/UserSeeder.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `resources/js/Utils/Menu.jsx`
