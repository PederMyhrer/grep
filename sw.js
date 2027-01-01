// Hver versjon lagres samlet på enheten, så filene alltid passer sammen og appen åpner uten nett.
// Øk VERSJON her og i app.js ved hver endring. Da oppdager appen at det finnes noe nytt.
const VERSJON = 15, NAVN = 'grep-' + VERSJON, BILDER = 'grepbilder';
const FILER = ['./', 'style.css', 'app.js', 'lager.js', 'statistikk.js', 'ovelser.js', 'program.js', 'live.js', 'laer.js', 'blokk.js', 'materialer/foran.webp', 'materialer/bak.webp', 'materialer/side.webp', 'materialer/tre.webp', 'materialer/tau.webp', 'materialer/stein.webp', 'materialer/heng.webp', 'manifest.webmanifest', 'ikon-192.png', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'fonts/schibsted-grotesk-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAVN).then(c => c.addAll(FILER.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('grep-') && n !== NAVN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = e.request.url; if (e.request.method !== 'GET' || !u.startsWith(self.registration.scope) || u.includes('data.json')) return; // loggen hentes alltid fersk
  if (u.includes('bilder.enc')) return e.respondWith(fetch(u, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(BILDER).then(c => c.put('bilder.enc', k))); } return r; }).catch(() => caches.match('bilder.enc').then(r => r || Response.error())));
  e.respondWith(caches.open(NAVN).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(u, { cache: 'no-cache' })));
});
