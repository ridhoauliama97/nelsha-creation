# Thermal Printer

## Purpose

Print receipts to a thermal printer (ESC/POS protocol) straight from the browser over WebUSB, or through server-side text generation.

## Features Today

### ThermalPrintService (server-side)
- Generates receipt text in a monospace format
- Supports 80mm (48 characters) and 58mm (32 characters)
- Format: store header, invoice info, item list, subtotal, discount, VAT, total, payment, footer
- Output: plain text (`generateReceiptText`) and HTML (`generateReceiptHtml`)

### Thermal Print Route
- `GET /dashboard/documents/transactions/{invoice}/print/thermal` — an HTML receipt
- Can be opened in a new tab to print through the browser

### Printer Settings
- Paper size: 80mm / 58mm
- An auto-print toggle (print automatically after a transaction)

## ESC/POS WebUSB (client-side)

Prints raw ESC/POS bytes straight to the printer over WebUSB (without the browser print dialog):

- Byte generator: `resources/js/Utils/escpos.js` — `buildReceiptBytes(data, paperSize)` (58mm/80mm, auto cut `GS V`), `drawerKickBytes(pin)` (ESC p to open the cash drawer)
- Connector: `requestPrinter()` / `getPrinter()` / `printBytes()` — WebUSB, filtered to printer device class 7
- Buttons in **Settings > Printer**: Connect Printer, Test Print, Open Drawer (Kick), Disconnect
- **Auto-print** after a non-QRIS checkout (if the auto-print setting is on + the printer is connected + the status is not pending) + an automatic drawer kick for cash payments (`Print.jsx`)

> **Note:** WebUSB is only available in Chromium browsers (Chrome/Edge/Opera) and needs a user gesture (clicking the "Connect Printer" button). Other browsers can still print through `window.print()`.

## Routes

| Route | Method | Purpose |
|-------|--------|--------|
| `pdf.transactions.thermal` | GET | Thermal receipt HTML |
| `settings.printer` | GET | The printer settings page |
| `settings.printer.update` | POST | Save the printer settings |

## Receipt Format (80mm)

```
            YOUR STORE
        123 Example Street
        Tel: 021-123456
--------------------------------
No: TRX-XXXXXXXXXX
Date: 22/06/2026 14:30
Cashier: Arya
Customer: Walk-in
--------------------------------
Product A
2x @ 10,000          20,000
Product B
1x @ 15,000          15,000
--------------------------------
Subtotal             35,000
VAT                   3,850
--------------------------------
TOTAL                38,850
Cash                 50,000
Change               11,150
--------------------------------
         Thank you
```

## Notes

- For printing over the network: use `NetworkPrintConnector` or `WindowsPrintConnector` (not in the codebase yet)
- Printing the X/Z shift report also uses ThermalPrintService (`generateShiftReportText`)
