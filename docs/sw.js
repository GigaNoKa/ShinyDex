/* Service worker de ShinyDex : fonctionnement hors ligne.
   Réseau : toujours « no-cache » (le navigateur revérifie auprès du serveur) pour ne jamais figer une ancienne version dans le cache.
   Pour forcer une mise à jour chez tout le monde, change le numéro de VERSION. */
const VERSION = 'v72';
const CACHE = 'shinydex-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.png', 'p/u.png', 'fonts/fonts.css', 'fonts/bricolage-latin.woff2', 'fonts/bricolage-latin-ext.woff2', 'fonts/upheavtt.ttf', 'det-tick.js', 'lieux.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shinydex-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  // Page : réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const cp = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put('index.html', cp)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // Morceau d'un lot de sprites (requête « Range ») : chaque sprite est gardé à part dans le cache
  const range = req.headers.get('range');
  if (same && range) { e.respondWith(partial(req, url, range)); return; }
  // Sprites et fichiers du site : cache d'abord, puis réseau (et mise en cache au passage)
  if (same) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(new Request(req, { cache: 'no-cache' })).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    })));
    return;
  }
});

// Renvoie un morceau de fichier (réponse 206). Ordre : morceau déjà en cache, fichier entier
// déjà en cache (ancienne version), puis réseau. Le morceau est rangé sous une adresse à part
// (…?part=début-fin) car le cache ne sait pas stocker les réponses partielles.
async function partial(req, url, range) {
  const m = /^bytes=(\d+)-(\d+)$/.exec(range);
  if (!m) return fetch(req);
  const a = +m[1], b = +m[2], key = url.origin + url.pathname + '?part=' + a + '-' + b;
  const c = await caches.open(CACHE);
  const send = (buf, total) => new Response(buf, { status: 206, headers: {
    'Content-Type': 'application/octet-stream', 'Content-Length': String(buf.byteLength),
    'Content-Range': 'bytes ' + a + '-' + b + '/' + (total || '*') } });
  const hit = await caches.match(key);
  if (hit) return send(await hit.arrayBuffer());
  const whole = await caches.match(url.origin + url.pathname);
  if (whole) { const all = await whole.arrayBuffer(); return send(all.slice(a, b + 1), all.byteLength); }
  const r = await fetch(new Request(req, { cache: 'no-cache' }));
  if (r.status === 206) {
    const buf = await r.clone().arrayBuffer();
    if (buf.byteLength === b - a + 1) c.put(key, new Response(buf)).catch(() => {});
  }
  // Serveur qui ne sait pas découper : il a renvoyé le fichier entier, on le garde tel quel
  else if (r.status === 200) c.put(url.origin + url.pathname, r.clone()).catch(() => {});
  return r;
}
