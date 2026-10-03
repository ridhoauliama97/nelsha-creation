# Mobile POS / PWA

## Purpose

Reach the POS from a tablet or phone with a camera barcode scanner, install it to the home screen, and run it fullscreen.

## Features Today

### Camera Barcode Scanner
- Library: `html5-qrcode`
- Scan barcodes with the rear (environment-facing) camera
- Automatically search for the product after scanning
- Fullscreen scanner modal — open the camera, scan, close automatically
- A camera button in the POS search bar

### Progressive Web App (PWA)
- `manifest.json` — name, icons, standalone display, theme colour
- `sw.js` — a service worker caching assets + the master data API
- Theme-colour meta tag
- An install prompt to the home screen (Android Chrome)
- Offline support (cache-first for master data)
- Offline checkout: transactions that were already prepared are queued in IndexedDB (`pending_transactions`) and sync automatically once the connection is back (`Utils/offlineDb.js`, endpoint `POST /api/v1/pos/transactions/sync`)
- Adding new products to the cart while offline stays limited, because the main cart is server-based

### Fullscreen Mode
- A fullscreen button in the POS header
- Hides the browser chrome
- Toggles in and out of fullscreen

### Touch Optimization
- Every interactive element: `min-h-touch` (44px) and `min-w-touch`
- Safe gaps between buttons
- A responsive layout for tablets in landscape

## Related Files

| File | Purpose |
|------|---------|
| `resources/js/Components/POS/BarcodeScanner.jsx` | Camera scanner component |
| `public/manifest.json` | PWA manifest |
| `public/sw.js` | Service worker |
| `resources/js/app.jsx` | SW registration |
| `resources/js/Layouts/POSLayout.jsx` | Fullscreen toggle |
| `resources/js/Context/OnlineStatusContext.jsx` | Online/offline detection |

## How to Use It

### Barcode Scanner
1. Click the camera icon in the POS search bar
2. Allow camera access
3. Point the camera at the product barcode
4. The scanner searches for the product and closes by itself

### PWA Install
1. Open the app in Chrome on Android
2. An "Add to Home Screen" prompt appears
3. Install — the app then opens without browser chrome

### Fullscreen
1. Click the fullscreen icon in the POS header
2. The browser enters fullscreen mode
3. Click again to leave it
