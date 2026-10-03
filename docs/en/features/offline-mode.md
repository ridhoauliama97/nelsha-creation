# Offline Mode

Offline mode helps a cashier complete a checkout that was already prepared when the connection drops temporarily. This feature is not a full serverless POS mode.

## Behaviour

- Some master data is available through the cache-first PWA.
- Checkout transactions go into the IndexedDB `pending_transactions` store while offline.
- The queue is sent to `POST /api/v1/pos/transactions/sync` once the connection is back.
- `client_uuid` keeps the sync idempotent.
- The server stays the source of prices and of final validation.

## Limitations

- The main cart is server-based, so adding new products while offline is limited.
- Stock conflicts or price changes are resolved by server validation when the queue flushes.

## Related Files

- `resources/js/Utils/offlineDb.js`
- `app/Http/Controllers/Api/PosApiController.php`
- `docs/testing-manual.md`
