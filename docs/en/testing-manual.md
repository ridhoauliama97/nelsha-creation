# Manual Testing Checklist

A manual testing checklist that needs real devices or credentials and cannot be automated by the test suite. Run it whenever a significant release touches the related area.

## 1. QRIS End-to-End (Sandbox)

**Prerequisites:** Midtrans or Xendit enabled in Settings > Payment with sandbox credentials, and a public `APP_URL` (webhooks need a public URL — localhost cannot receive callbacks).

- [ ] POS checkout with the **QRIS** method → redirects to the print page, the QR is shown
- [ ] Scan the QR with a sandbox e-wallet app (Midtrans GoPay/ShopeePay sandbox, or Xendit simulation)
- [ ] The transaction status changes `pending` → `paid` automatically (polling every ±4 seconds) with no manual reload
- [ ] The printed receipt shows the status `PAID` once payment lands
- [ ] The webhook arrives: `payment_status` is updated in the DB + `payment_reference` is filled in
- [ ] An **unpaid** QRIS transaction is not printed automatically (auto-print is skipped while pending)

## 2. A Real ESC/POS Printer

**Prerequisites:** a 58mm/80mm USB thermal printer (Chromium browser: Chrome/Edge/Opera).

- [ ] Settings > Printer → **Connect Printer** → pick the printer device in the WebUSB prompt
- [ ] **Test Print** → a dummy receipt prints, cut cleanly (auto cut), at the right width for the paper size
- [ ] **Open Drawer (Kick)** → the cash drawer opens (if connected through the printer, pin 2)
- [ ] **Disconnect** → the connection drops and the button returns to "Connect Printer"
- [ ] Cash checkout with auto-print on → the receipt prints automatically + the drawer kicks
- [ ] Non-cash checkout (QRIS/bank transfer) → auto-print with no drawer kick
- [ ] Switch the paper size 58mm ↔ 80mm → the receipt width follows (32 vs 48 characters)
- [ ] Non-Chromium browser (Firefox/Safari) → the WebUSB buttons do not error, and manual printing through `window.print()` still works

## 3. Offline Sync

**Prerequisites:** the POS is open, a cashier shift is active, and products have already been cached (open the POS online first).

- [ ] Cut the connection (devtools offline / unplug WiFi) → the amber "Transactions saved offline" banner appears
- [ ] Add a product to the cart **while offline** → fails with a clear toast (the cart is server-side)
- [ ] Check out with a cart filled before going offline → the transaction goes into the IndexedDB queue and the "N transactions waiting to sync" indicator appears
- [ ] Restore the connection → transactions are sent automatically, with a success toast per item
- [ ] Reload the POS page with a queue still pending → it flushes again on mount
- [ ] A queue whose shift has **already been closed** → the item fails to sync with the reason "Cashier shift has not been opened" and stays in the queue
- [ ] Stock decreases by the items that synced; the server price is used (not the client price)
- [ ] Send the same queue twice (double flush) → no duplicate transactions (`client_uuid` idempotency)
