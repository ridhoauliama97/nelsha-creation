# whatsapp-service — Node + Chromium for whatsapp-web.js
#
# Two things here are deliberate and both have bitten this repo before:
#
# 1. Chromium is installed by `npm ci`, NOT skipped. whatsapp-web.js depends on
#    puppeteer, which downloads its own Chrome on install. Setting
#    PUPPETEER_SKIP_DOWNLOAD here — the root Dockerfile still carries a vestigial
#    one — produces an image that builds cleanly and then fails at runtime with
#    "Could not find Chrome". Do not add it.
#
# 2. bookworm, not slim's default. Debian 13 renamed a dozen of these packages
#    (libasound2 -> libasound2t64 and so on), so the puppeteer dependency list
#    below does not resolve there. bookworm is where that list is known-good.
FROM node:22-bookworm-slim

# Chromium's runtime libraries, from puppeteer's documented Debian list, plus the
# fonts it needs to render anything and tzdata so localtime is not UTC.
RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        fonts-liberation \
        libasound2 \
        libatk-bridge2.0-0 \
        libatk1.0-0 \
        libc6 \
        libcairo2 \
        libcups2 \
        libdbus-1-3 \
        libexpat1 \
        libfontconfig1 \
        libgbm1 \
        libgcc1 \
        libglib2.0-0 \
        libgtk-3-0 \
        libnspr4 \
        libnss3 \
        libpango-1.0-0 \
        libpangocairo-1.0-0 \
        libstdc++6 \
        libx11-6 \
        libx11-xcb1 \
        libxcb1 \
        libxcomposite1 \
        libxcursor1 \
        libxdamage1 \
        libxext6 \
        libxfixes3 \
        libxi6 \
        libxrandr2 \
        libxrender1 \
        libxss1 \
        libxtst6 \
        lsb-release \
        tzdata \
        wget \
        xdg-utils \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependencies first so the (slow) Chromium download is cached independently of
# server.js. --omit=dev is safe: this service has no devDependencies.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY server.js ./

# LocalAuth writes here. This is the volume mount point, and it has to match
# server.js exactly — it configures LocalAuth({ dataPath: './session' }). An
# earlier volume in docker-compose.yml pointed at `.wwebjs_auth`, a directory
# this code never writes to, so every container restart lost the WhatsApp login
# and demanded a fresh QR scan.
RUN mkdir -p /app/session

ENV PORT=3001 \
    NODE_ENV=production

EXPOSE 3001

# The app container calls /status on boot, so report unhealthy until express is
# actually listening. No auth check exists: this service has no authentication
# whatsoever, which is why compose keeps the port off the host.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/status').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "start"]