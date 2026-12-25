// Gjør at appen åpner uten nett. Nett først, så lagret kopi.
const NAVN = 'grep-8';
const FILER = ['./', 'style.css', 'app.js', 'lager.js', 'statistikk.js', 'program.js', 'live.js', 'laer.js', 'blokk.js', 'materialer/foran.webp', 'materialer/bak.webp', 'materialer/side.webp', 'materialer/tre.webp', 'materialer/tau.webp', 'materialer/stein.webp', 'manifest.webmanifest', 'ikon-192.png', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'fonts/schibsted-grotesk-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAVN).then(c => c.addAll(FILER)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('grep-') && n !== NAVN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.includes('data.json')) return; // loggen hentes alltid fersk
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(NAVN).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
