// Cambia il numero a ogni modifica dell'app, altrimenti il telefono tiene la versione vecchia.
// Se cambia il disegno dell'icona cambia anche il nome dei file icon-*: con lo stesso nome Chrome tiene l'icona vecchia sulla schermata Home.
const CACHE = 'piumette-v57';
const FILE = ['./', 'index.html', 'logic.js', 'api.js', 'volo.js', 'piuma.js', 'galleria.js', 'meteo.js', 'mano.js', 'pdf.js', 'cosciale.js', 'cartine.js', 'pdfjs.js', 'pdfjs-worker.js', 'pdfpeso.js', 'modello-fpl.pdf', 'piano.js', 'pesi.js', 'peso.js', 'app.js', 'manifest.webmanifest', 'icon-192-v41.png', 'icon-512-v41.png', 'tema.css', 'cielo.js', 'teatrino.js', 'scelta-cielo.js', 'karla.woff2', 'londrina.woff2', 'londrina-nera.woff2'];

self.addEventListener('install', (e) => {
  // Se manca anche un solo file su GitHub la nuova versione non parte e il telefono resta alla vecchia: lo dico all'app, con i nomi.
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const mancano = [];
    await Promise.all(FILE.map((f) => c.add(new Request(f, { cache: 'reload' })).catch(() => mancano.push(f))));
    if (mancano.length) {
      (await self.clients.matchAll({ includeUncontrolled: true })).forEach((k) => k.postMessage({ aggiornamentoIncompleto: mancano }));
      await caches.delete(CACHE);
      throw new Error('mancano: ' + mancano.join(', '));
    }
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith('piumette-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request, { ignoreSearch: true }))
    .then((r) => r || fetch(e.request)));
});
