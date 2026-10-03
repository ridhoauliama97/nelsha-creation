// Bumped to v3 when page requests were excluded from every caching branch. The
// v2 cache could already hold authenticated dashboard HTML written by the
// substring match, and bumping is the only mechanism that purges it from disk.
const CACHE_NAME = 'pos-cache-v3';
const MASTER_API_PATTERNS = ['/products', '/customers', '/pricing', '/categories', '/warehouses'];

/**
 * A request that wants rendered HTML, not data.
 *
 * Both forms matter: `mode: navigate` covers the first load of a page (a plain
 * browser navigation carries no Inertia header), and `X-Inertia` covers the
 * client-side visits that follow. These must be excluded from every caching branch
 * below, because those match by substring and would otherwise treat any page whose
 * path merely contains one of the words as cacheable data — /dashboard/products,
 * /dashboard/documentation/features/customers-regions — and write authenticated
 * HTML into a device-wide store that the next person to open the app could be
 * served from.
 */
function isPageRequest(request) {
    return (
        request.mode === 'navigate' ||
        request.destination === 'document' ||
        request.headers.has('X-Inertia')
    );
}

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Not a cache hit we are willing to make — hand it back to the browser.
    if (isPageRequest(event.request)) return;

    // Cache-first for master data API
    if (MASTER_API_PATTERNS.some((p) => url.pathname.includes(p))) {
        event.respondWith(
            caches.open(CACHE_NAME).then((cache) =>
                fetch(event.request)
                    .then((response) => {
                        cache.put(event.request, response.clone());
                        return response;
                    })
                    .catch(() => cache.match(event.request))
            )
        );
        return;
    }

    // Network-first for transaction API
    if (url.pathname.includes('/transactions/')) {
        event.respondWith(
            fetch(event.request).catch(() => new Response(JSON.stringify({ offline: true }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' },
            }))
        );
        return;
    }

    // Cache-first for static assets
    event.respondWith(
        caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
});
