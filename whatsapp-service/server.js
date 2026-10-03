const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

// Where LocalAuth keeps the WhatsApp login. Must stay './session': the compose
// volume is mounted here, and if it ever moves the login is silently lost and
// every restart demands a fresh QR scan.
const SESSION_DIR = path.join(__dirname, 'session');

const AUTO_START = process.env.WA_AUTO_START !== 'false';
const RETRY_MS = Number(process.env.WA_RETRY_MS || 15000);

let client = null;
let qrCodeData = null;
let isConnected = false;
let phoneNumber = null;
let isStarting = false;
// Set by POST /disconnect only. Without it, the `disconnected` event that fires
// while tearing the client down would schedule a reconnect and undo the very
// disconnect the operator just asked for.
let intentionalDisconnect = false;
let lastError = null;
let retryTimer = null;

function log(...args) {
    console.log('[wa]', ...args);
}

/**
 * Chromium refuses to start against a profile that another process has locked,
 * exiting with code 21 and "The profile appears to be in use by another Chromium
 * process (PID) on another computer (HOSTNAME)". Those Singleton* files live in
 * the profile directory, which is the volume — so after any recreate, host
 * reboot or kill the hostname in the lock no longer exists and the gateway
 * cannot come back up at all.
 *
 * Removing them is safe here specifically because this service runs exactly one
 * Chromium: createClient() destroys any previous client before calling this, so
 * a live lock can never belong to somebody else. If a second Chromium were ever
 * introduced this would become data-corrupting and would have to move.
 */
function clearStaleChromeLocks() {
    for (const dir of [SESSION_DIR, path.join(SESSION_DIR, 'session')]) {
        let entries;
        try {
            entries = fs.readdirSync(dir);
        } catch (e) {
            continue; // directory does not exist yet
        }
        for (const name of entries) {
            if (!name.startsWith('Singleton')) continue;
            try {
                fs.rmSync(path.join(dir, name), { recursive: true, force: true });
                log(`removed stale ${name} from ${path.basename(dir)}/`);
            } catch (e) {
                log(`could not remove ${name}: ${e.message}`);
            }
        }
    }
}

function scheduleRetry(reason) {
    if (intentionalDisconnect) return;
    if (retryTimer) return;
    log(`${reason}; retrying in ${RETRY_MS / 1000}s`);
    retryTimer = setTimeout(() => {
        retryTimer = null;
        createClient();
    }, RETRY_MS);
}

function createClient() {
    if (client) {
        try { client.destroy(); } catch (e) {}
        client = null;
    }

    isStarting = true;
    lastError = null;
    clearStaleChromeLocks();

    client = new Client({
        authStrategy: new LocalAuth({ dataPath: SESSION_DIR }),
        puppeteer: { headless: true, args: ['--no-sandbox'] },
    });

    client.on('qr', async (qr) => {
        try { qrCodeData = await QRCode.toDataURL(qr); } catch (e) { qrCodeData = null; }
        isConnected = false;
        isStarting = false;
        phoneNumber = null;
        log('QR ready — scan it from the dashboard');
    });

    client.on('ready', () => {
        isConnected = true;
        qrCodeData = null;
        isStarting = false;
        lastError = null;
        intentionalDisconnect = false;
        const info = client.info || {};
        phoneNumber = info.wid?.user || info.me?.user || null;
        log(`connected as ${phoneNumber}`);
    });

    client.on('disconnected', (reason) => {
        isConnected = false;
        phoneNumber = null;
        qrCodeData = null;
        isStarting = false;
        log(`disconnected (${reason})`);
        // A drop we did not ask for, so try to come back on our own.
        scheduleRetry('connection lost');
    });

    client.on('auth_failure', (msg) => {
        lastError = `auth failure: ${msg}`;
        log(lastError);
    });

    client.on('change_state', (state) => log('state:', state));

    // The crash this guards: initialize() returns a promise, and an unhandled
    // rejection terminates Node. A Chromium that cannot launch — no memory, a
    // missing shared library, a profile it will not open — took the whole
    // gateway down with it, docker restarted the container, and it happened
    // again on the next boot. Now it is logged and retried instead.
    Promise.resolve(client.initialize()).catch((err) => {
        isStarting = false;
        lastError = err && err.message ? err.message : String(err);
        log(`initialize failed: ${lastError}`);
        try { client.destroy(); } catch (e) {}
        client = null;
        scheduleRetry('initialize failed');
    });
}

app.post('/start', (req, res) => {
    if (isStarting || isConnected) {
        return res.json({ status: true, message: isConnected ? 'already connected' : 'already starting' });
    }
    intentionalDisconnect = false;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    createClient();
    res.json({ status: true, message: 'starting' });
});

app.get('/status', (req, res) => {
    res.json({
        connected: isConnected,
        phone: phoneNumber,
        qr: qrCodeData,
        starting: isStarting,
        // Surfaced so a failed launch is visible in the dashboard instead of
        // leaving "starting" on screen forever.
        error: lastError,
    });
});

app.post('/send', async (req, res) => {
    if (!isConnected) return res.status(400).json({ status: false, reason: 'not connected' });

    const { target, message } = req.body;
    if (!target || !message) return res.status(400).json({ status: false, reason: 'target and message required' });

    try {
        const formatted = target.startsWith('0') ? '62' + target.slice(1) : target;
        const chatId = formatted.includes('@c.us') ? formatted : `${formatted}@c.us`;
        await client.sendMessage(chatId, message);
        res.json({ status: true });
    } catch (e) {
        res.status(500).json({ status: false, reason: e.message });
    }
});

app.post('/disconnect', async (req, res) => {
    intentionalDisconnect = true;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    try {
        if (client) { await client.destroy(); client = null; }
        fs.rmSync(SESSION_DIR, { recursive: true, force: true });
    } catch (e) {}
    isConnected = false;
    phoneNumber = null;
    qrCodeData = null;
    isStarting = false;
    lastError = null;
    res.json({ status: true });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    log(`WA service running on port ${PORT}`);
    log(`session dir ${SESSION_DIR}, auto-start ${AUTO_START}`);
    // Without this, a container restart leaves the gateway answering /status
    // with connected:false until a human opens the settings page and presses
    // Start. Invoicing and CRM reminders then silently send nothing, and the
    // only symptom is a dashboard that says "not connected".
    if (AUTO_START) {
        createClient();
    }
});