# WhatsApp Gateway

Send WhatsApp messages automatically via CRM campaigns, receivable reminders, and invoice sharing.

## How It Works

```
Laravel App  ──HTTP──>  whatsapp-service (Node.js)  ──>  WhatsApp Web
                              │
                        Puppeteer (headless Chrome)
```

- `whatsapp-service/` is an Express server on port 3001 running `whatsapp-web.js`
- The session is stored in the `session/` folder (persistent — restarting the server does not need another scan)
- Laravel calls the Node service over HTTP (cURL) from `WhatsAppService.php`

## Setup

```bash
cd whatsapp-service
npm install
npm start
# → Running on port 3001
```

## The Settings Page

`Dashboard > Settings > WhatsApp`

| Feature | Purpose |
|-------|--------|
| Service URL | The Node service address (default: `http://localhost:3001`) |
| Connect | Initialise the WA client, generate a QR code |
| QR Scan | Scan with WhatsApp > Linked Devices > Link a New Device |
| Disconnect | Delete the session + disconnect |
| Send Automatically | Auto-send receivable reminders / invoices via campaigns |
| Send Test | Send a test message to a given number |

## Node Service Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/start` | POST | Initialise the WA client, start QR generation |
| `/status` | GET | `{connected, phone, qr, starting}` |
| `/send` | POST | Send a message `{target, message}` |
| `/disconnect` | POST | Delete the session + disconnect |

## Campaign Integration

In `CrmAutomationService@processCampaign()`:
- If the gateway is active (`wa_enabled=true`) and connected → send a real WhatsApp message to each customer
- Update the log status to `sent` after success
- Fall back to a `wa.me` link if the gateway is off

## Permissions

- `whatsapp-settings-access` — view the settings page
- `whatsapp-settings-update` — change the configuration + connect/disconnect

## Technical Notes

- Requires Chrome/Chromium on the server (Puppeteer internally)
- The session is persistent via `LocalAuth` — no rescanning on every restart
- Rate limit: WhatsApp Web has sending limits, avoid more than 100 messages in a row
- ToS: whatsapp-web.js uses WhatsApp Web unofficially
- Production deploy: run it with PM2: `pm2 start whatsapp-service/server.js --name wa-service`
