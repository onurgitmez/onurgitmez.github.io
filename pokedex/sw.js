// Offline support: app files come from the network when possible, pictures from the cache.
const CACHE = 'pokedex-v1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'icon.svg', 'data/core.json'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('pokedex-') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
    const { request } = e;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    const own = url.origin === location.origin;
    const picture = url.hostname === 'raw.githubusercontent.com' && url.pathname.endsWith('.png');
    if (!own && !picture) return;

    e.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const saved = await cache.match(request);
        if (picture && saved) return saved;
        try {
            const fresh = await fetch(request);
            // Cross-origin pictures arrive as opaque responses, which report ok = false.
            if (fresh.ok || fresh.type === 'opaque') cache.put(request, fresh.clone());
            return fresh;
        } catch (error) {
            if (saved) return saved;
            throw error;
        }
    })());
});
