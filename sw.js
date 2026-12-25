// Haelt die Seite selbst, das Programm und die Startbilder im Browser, damit B7 nach dem ersten Besuch auch ohne Netz startet. Karte und Autos legt die Seite selbst ab (Zwischenspeicher b7, alpha/index.html).
// Neue Fassungen findet die Seite ueber stand.txt und laedt dann mit ?v=: Solche Aufrufe gehen immer erst ins Netz. Aeltere Programme werden dabei weggeraeumt
const LAGER = 'b7-seite', warte = ms => new Promise(r => setTimeout(r, ms)), BLEIBT = /\/(s\/[\w.-]+|spiel\.bin|jbmono\.woff|icon[\w.-]*|app\.webmanifest)$/;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(async c => { const r = await fetch('./', { cache: 'no-store' }); if (!r.ok) return; const t = await r.clone().text(), v = /VER = '([\w.-]+)'/.exec(t); if (v) { const s = await fetch('spiel.bin?v=' + v[1]); if (s.ok) { await c.put('spiel.bin?v=' + v[1], s); await c.put('./', r); } } for (const u of ['jbmono.woff', ...(t.match(/s\/(hoch|quer)\.webp\?\w+/g) || [])]) await c.add(u).catch(() => { }); }).catch(() => { })); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Seite und Programm gehoeren zusammen: Erst wenn das neue Programm da ist, ersetzt die neue Seite die alte
const seite = async r => { const c = await caches.open(LAGER), t = await r.clone().text(), v = /VER = '([\w.-]+)'/.exec(t); if (!v) return; const p = 'spiel.bin?v=' + v[1]; if (!await c.match(p)) { const s = await fetch(p); if (!s.ok) return; await c.put(p, s); } await c.put('./', r); for (const q of await c.keys()) if (/spiel\.bin\?v=/.test(q.url) && !q.url.endsWith(p)) c.delete(q); };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  if (q.mode === 'navigate' && (u.pathname === '/' || u.pathname.endsWith('/index.html'))) {
    e.respondWith((async () => { const c = await caches.open(LAGER), alt = await c.match('./'), netz = fetch(q.url, { cache: 'no-cache' }).then(r => { if (r.ok && !r.redirected) e.waitUntil(seite(r.clone()).catch(() => { })); return r; }); netz.catch(() => { }); e.waitUntil(netz.catch(() => { })); if (!alt) return netz; if (!u.searchParams.has('v') && !u.searchParams.has('code') && !u.searchParams.has('u')) return alt; return Promise.race([netz.catch(() => alt), warte(4000).then(() => alt)]); })()); return;
  }
  if (BLEIBT.test(u.pathname) && !q.headers.has('range')) e.respondWith((async () => { const c = await caches.open(LAGER), a = await c.match(q.url); if (a) return a; const r = await fetch(q); if (r.status === 200) c.put(q.url, r.clone()).catch(() => { }); return r; })());
});
