// Guarda el juego entero en el celular. build.mjs pone la versión y la lista de archivos.
const V = 'purgatorio-/*V*/', TODO = [/*TODO*/];
self.addEventListener('install', ev => ev.waitUntil(caches.open(V).then(c => c.addAll(TODO.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', ev => ev.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('purgatorio-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', ev => { if (ev.data === 'entra') self.skipWaiting(); });
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url), base = new URL(self.registration.scope); if (ev.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = u.pathname === base.pathname ? base.href + 'index.html' : u.origin + u.pathname;
  ev.respondWith(caches.open(V).then(c => c.match(f)).then(r => r || fetch(ev.request)));
});
