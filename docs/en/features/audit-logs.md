# Audit Logs

## Purpose

Provide an activity trail for important changes in sensitive modules so that developers and admins can trace what changed.

## Features Today

- audit log list
- filter by user, module, event, date, and keyword
- audit log detail
- before / after payload
- extra metadata
- IP address and user agent

## Pages and Routes

- `dashboard/audit-logs`
- `audit-logs.show`

## Permissions

- `audit-logs-access`

## Modules Already Integrated

Today the audit log is used for a number of important actions such as:

- payment settings updates
- cashier shift open / close / force close
- sales return create / update / complete
- transaction payment confirmation
- and other admin modules that call `AuditLogService`

## Data Integration

- `audit_logs`
- a relation to `users`
- a polymorphic relation to the audited model where one exists

## Important Business Effects

- an audit log is not a substitute for authorization
- the audit log helps analyse changes, especially in configuration, transactions, and inventory-adjacent flows

## Current Limitations

- event coverage depends on the controllers/services that explicitly call `AuditLogService`
- not every CRUD operation is recorded automatically

## Central Files

- `app/Http/Controllers/Apps/AuditLogController.php`
- `app/Services/AuditLogService.php`
