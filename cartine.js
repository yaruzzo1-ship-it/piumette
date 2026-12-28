// Cartine aeroportuali: l'elenco e i file vengono da Notion attraverso lo script. Le pagine si disegnano una volta sola, quando la cartina si scarica
// (il lettore dei PDF, pdfjs.js di Mozilla, ci mette diversi secondi), e restano sul telefono come immagini (IndexedDB): in volo si aprono subito e senza rete.
let cartine = carica('cartine', []), carteUrl = carica('carteUrl', ''), carteAvviso = '';
let carteQui = new Set(); // le chiavi «id|versione» dei file già sul telefono
const carteInArrivo = new Set();
const chiaveCarta = (c) => `${c.id}|${c.versione}`;
const cartaQui = (c) => carteQui.has(chiaveCarta(c));

function archivioCarte(modo, fai) {
  return new Promise((ok, ko) => {
    const apre = indexedDB.open(PREFISSO + 'cartine', 1);
    apre.onupgradeneeded = () => apre.result.createObjectStore('file');
    apre.onerror = () => ko(apre.error);
    apre.onsuccess = () => {
      const db = apre.result, tx = db.transaction('file', modo), r = fai(tx.objectStore('file'));
      tx.oncomplete = () => { db.close(); ok(r.result); };
      tx.onabort = () => { db.close(); ko(tx.error || r.error); };
    };
  });
}
archivioCarte('readonly', (a) => a.getAllKeys()).then((k) => { carteQui = new Set(k); ridisegna(); }).catch(() => {}); // archivio non disponibile: le cartine si leggono con la rete

async function aggiornaCartine() {
  if (!config().url) return;
  try {
    const r = await api('cartine');
    if (r.ok) { cartine = r.cartine; carteUrl = r.url || ''; carteAvviso = ''; salva('cartine', cartine); salva('carteUrl', carteUrl); scaricaCartePiano(); }
    else carteAvviso = r.errore === 'azione non valida' ? 'Lo script Google è quello vecchio e non conosce le cartine: va aggiornato.' : 'Cartine non lette: ' + r.errore;
    ridisegna();
  } catch (err) { /* senza rete resta l'elenco di prima */ }
}

const cartePiano = () => (piano.carte || []).map((id) => cartine.find((c) => c.id === id)).filter(Boolean);
const scaricaCartePiano = () => cartePiano().filter((c) => !cartaQui(c)).forEach((c) => scaricaCarta(c).catch((err) => mostraErrore(`Cartina «${c.nome}» non scaricata: ${err.message}`)));

function caricaPdfjs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise((ok, ko) => {
    document.head.append(h('script', { src: 'pdfjs.js', onload: () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs-worker.js'; ok(window.pdfjsLib); }, onerror: () => ko(new Error('manca il lettore dei PDF')) }));
  });
}
// Il file di Notion (PDF o immagine) diventa una lista di immagini, una per pagina.
async function pagineCarta(byte) {
  if (String.fromCharCode(...byte.slice(0, 4)) !== '%PDF') {
    const foto = new Blob([byte]);
    try { (await createImageBitmap(foto)).close(); } catch (err) { throw new Error('il file non è un PDF né un\'immagine che il telefono sa leggere'); }
    return [foto];
  }
  const lettore = (await caricaPdfjs()).getDocument({ data: byte, isEvalSupported: false }), pagine = [];
  try {
    const doc = await lettore.promise;
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n), v = pagina.getViewport({ scale: 1 });
      const viewport = pagina.getViewport({ scale: Math.sqrt(9e6 / (v.width * v.height)) }); // shortcut: 9 milioni di punti per pagina, nitida fino a circa 2,5 volte; di più solo se serve ingrandire ancora
      const tela = h('canvas', { width: Math.floor(viewport.width), height: Math.floor(viewport.height) });
      await pagina.render({ canvasContext: tela.getContext('2d', { alpha: false }), viewport }).promise;
      const foto = await new Promise((ok) => tela.toBlob(ok, 'image/webp', 0.92));
      tela.width = 0; // libera subito la memoria: sul telefono conta
      if (!foto) throw new Error('memoria insufficiente per disegnare la pagina ' + n);
      pagine.push(foto);
    }
  } finally { lettore.destroy(); }
  return pagine;
}

async function scaricaCarta(c) {
  if (carteInArrivo.has(c.id)) return null;
  carteInArrivo.add(c.id); ridisegna();
  try {
    const r = await api('cartina', { id: c.id });
    if (!r.ok) throw new Error(r.errore);
    const byte = Uint8Array.from(atob(r.dati), (x) => x.charCodeAt(0));
    const pagine = await pagineCarta(byte);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); // il telefono non le butta via se manca spazio
    const vecchie = [...carteQui].filter((k) => k.startsWith(c.id + '|') && k !== chiaveCarta(c));
    await archivioCarte('readwrite', (a) => { vecchie.forEach((k) => a.delete(k)); return a.put(pagine, chiaveCarta(c)); });
    vecchie.forEach((k) => carteQui.delete(k)); carteQui.add(chiaveCarta(c));
    return pagine;
  } finally { carteInArrivo.delete(c.id); ridisegna(); }
}
// Le pagine: quelle sul telefono; se su Notion è cambiato e non c'è rete, la versione di prima.
async function leggiCarta(c) {
  const chiave = cartaQui(c) ? chiaveCarta(c) : [...carteQui].find((k) => k.startsWith(c.id + '|'));
  return (chiave && await archivioCarte('readonly', (a) => a.get(chiave))) || scaricaCarta(c);
}

// ---- in Preparazione: consigliate per questo piano, poi tutte le altre
function scegliCarte(ids, dentro) {
  piano.carte = dentro ? [...new Set([...(piano.carte || []), ...ids])] : (piano.carte || []).filter((id) => !ids.includes(id));
  tieni(); scaricaCartePiano(); disegnaPiano();
}
const edizioneCarta = (c) => (c.edizione ? `edizione ${dataIt(c.edizione, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'edizione non scritta');
function rigaCarta(c) {
  const scelta = (piano.carte || []).includes(c.id);
  return h('div', { class: 'riga', 'data-attuale': String(scelta) },
    h('button', { type: 'button', class: 'apri', onclick: () => apriCarta(c) }, h('div', { class: 'titolo' }, c.nome),
      h('div', { class: 'meta' }, `${c.tipo || 'Cartina'}, ${edizioneCarta(c)}${carteInArrivo.has(c.id) ? ', si scarica…' : cartaQui(c) ? ', sul telefono' : ''}`),
      cartaVecchia(c, giornoLocale(new Date())) ? h('span', { class: 'pillola giallo' }, 'Da verificare in AIP') : null),
    h('label', { class: 'segna' }, h('input', { type: 'checkbox', checked: scelta, 'aria-label': `${c.nome}: nel piano`, onchange: (e) => scegliCarte([c.id], e.target.checked) }), 'Nel piano'));
}
let altreCarteAperte = false;
function sezioneCarte() {
  const adatte = cartePerPiano(cartine, piano), altre = cartine.filter((c) => !adatte.includes(c)), fuori = adatte.filter((c) => !(piano.carte || []).includes(c.id)), mancano = cartineMancanti(cartine, piano);
  return h('div', { class: 'gruppo' }, h('h3', {}, 'Cartine aeroportuali'),
    h('p', { class: 'meta' }, 'Metti nel piano quelle che ti servono: restano sul telefono e in volo si aprono senza rete. Tocca il nome per leggerle.'),
    carteAvviso ? h('p', { class: 'nota-box' }, carteAvviso) : null,
    adatte.length ? [h('h4', { class: 'sotto-titolo' }, 'Consigliate per questo piano'), h('div', { class: 'piani-lista' }, adatte.map(rigaCarta))] : null,
    fuori.length > 1 ? h('button', { type: 'button', class: 'secondario', onclick: () => scegliCarte(fuori.map((c) => c.id), true) }, icona(PIU), 'Metti nel piano tutte le consigliate') : null,
    cartine.length && mancano.length ? h('p', { class: 'nota-box' }, `Manca la cartina di ${mancano.join(', ')}.`) : null,
    altre.length ? h('details', { open: altreCarteAperte, ontoggle: (e) => { altreCarteAperte = e.target.open; } }, h('summary', {}, `Altre cartine (${altre.length})`), h('div', { class: 'piani-lista' }, altre.map(rigaCarta))) : null,
    !cartine.length && !carteAvviso ? h('p', { class: 'tenue' }, 'Ancora nessuna cartina.') : null,
    carteUrl ? h('a', { class: 'link', href: carteUrl, target: '_blank', rel: 'noopener', style: 'margin-top:12px' }, icona(LINK), 'Carica una cartina su Notion') : null);
}

// ---- in volo: prima quella del prossimo riporto
function cartaAdatta() {
  const scelte = cartePiano(), t = piano.tratte[prossimoPunto()] || piano.tratte.at(-1);
  return (t && cartaPerPunto(scelte, t.punto)) || scelte[0] || null;
}
function carteInVolo() {
  const scelte = cartePiano(), prima = cartaAdatta();
  if (!scelte.length) return h('p', { class: 'tenue' }, 'Nessuna cartina nel piano: si scelgono in Preparazione.');
  return h('div', { class: 'carte-volo' }, [prima, ...scelte.filter((c) => c !== prima)].map((c) => h('button', { type: 'button', 'data-prima': String(c === prima), onclick: () => { chiudiTenda(); apriCarta(c); } }, icona(MAPPA), h('span', {}, h('strong', {}, c.nome), h('small', {}, `${c === prima ? 'Per il prossimo riporto' : c.tipo || 'Cartina'}${cartaQui(c) ? '' : ', non ancora sul telefono'}`)))));
}

// ---- il lettore a tutto schermo: pagine una sotto l'altra, zoom con due dita o con i tasti, timer e riporto sempre in vista
let vistaEl = null, vistaCarta = null, vistaGiro = 0, vistaZoom = 1;
const posizioniCarte = carica('carteVista', {});
const foglioVista = () => vistaEl.querySelector('.vista-foglio');

function zoomVista(z, x = foglioVista().clientWidth / 2, y = foglioVista().clientHeight / 2) { // (x, y): il punto che resta fermo sotto le dita
  const f = foglioVista(), nuovo = Math.min(6, Math.max(1, z)), k = nuovo / vistaZoom, sx = (f.scrollLeft + x) * k - x, sy = (f.scrollTop + y) * k - y;
  vistaZoom = nuovo; f.style.setProperty('--z', nuovo); f.scrollLeft = sx; f.scrollTop = sy;
}
// Le carte stampate di traverso si raddrizzano pagina per pagina, a quarti di giro.
const giriVista = () => [...foglioVista().querySelectorAll('.pagina')].map((p) => Number(p.dataset.giri) || 0);
function giraPagina(p, giri) {
  const f = p.firstChild, k = f.naturalWidth / f.naturalHeight, traverso = giri % 2 === 1;
  p.dataset.giri = giri; p.style.aspectRatio = traverso ? 1 / k : k;
  f.style.width = traverso ? `${k * 100}%` : '100%'; f.style.transform = `translate(-50%, -50%) rotate(${giri * 90}deg)`;
}
function ruotaVista() { // la pagina che sta al centro dello schermo
  const f = foglioVista().getBoundingClientRect(), y = f.top + f.height / 2, p = [...foglioVista().querySelectorAll('.pagina')].find((x) => x.getBoundingClientRect().bottom > y);
  if (p) { giraPagina(p, ((Number(p.dataset.giri) || 0) + 1) % 4); ricordaVista(); }
}
function ricordaVista() {
  if (!vistaCarta || !foglioVista().querySelector('img')) return;
  const f = foglioVista(); posizioniCarte[vistaCarta.id] = [vistaZoom, f.scrollLeft / f.scrollWidth, f.scrollTop / f.scrollHeight, giriVista()]; salva('carteVista', posizioniCarte);
}

function creaVista() {
  const foglio = h('div', { class: 'vista-foglio', tabindex: '0', 'aria-label': 'Cartina' });
  let dita = null;
  const misura = (e) => { const [a, b] = e.touches, r = foglio.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top }; };
  foglio.addEventListener('touchstart', (e) => { if (e.touches.length === 2) dita = { ...misura(e), z: vistaZoom }; }, { passive: true });
  foglio.addEventListener('touchmove', (e) => { if (!dita || e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); const m = misura(e); zoomVista(dita.z * m.d / dita.d, m.x, m.y); }, { passive: false });
  foglio.addEventListener('touchend', () => { dita = null; });
  foglio.addEventListener('dblclick', (e) => { const r = foglio.getBoundingClientRect(); zoomVista(vistaZoom > 1.5 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top); });
  vistaEl = h('dialog', { class: 'vista-carta', 'aria-label': 'Cartine', onclose: () => { ricordaVista(); vistaGiro++; vistaCarta = null; foglio.replaceChildren(); } },
    h('div', { class: 'vista-testa' }), foglio,
    h('div', { class: 'vista-zoom' }, h('button', { type: 'button', 'aria-label': 'Ruota la pagina', onclick: ruotaVista }, icona(RUOTA)), h('button', { type: 'button', 'aria-label': 'Rimpicciolisci', onclick: () => zoomVista(vistaZoom / 1.5) }, '−'), h('button', { type: 'button', 'aria-label': 'Ingrandisci', onclick: () => zoomVista(vistaZoom * 1.5) }, '+')));
}

// Una riga con timer, prossimo punto e conferma: in testa alle cartine e alle tende, così il volo si segue anche da lì.
function rigaVolo(fuori, chiudi) {
  const volo = modoPiano === 'volo' && inVolo.partenza != null, i = prossimoPunto(), t = piano.tratte[i];
  return h('div', { class: 'vista-riga' },
    volo ? h('div', { class: 'timer-volo', role: 'timer', 'aria-live': 'off' }, '--:--') : null,
    h('div', { class: 'vista-punto' }, volo ? [h('small', {}, t ? 'Prossimo' : 'Volo'), h('strong', {}, t ? t.punto : 'Punti finiti')] : fuori),
    volo && t ? h('button', { type: 'button', class: 'conferma', 'aria-label': `Sono su ${t.punto}`, onclick: () => passaggio(i) }, icona(SPUNTA), 'Ci sono') : null,
    h('button', { type: 'button', class: 'vista-chiudi', onclick: chiudi }, 'Chiudi'));
}
function testaVista() {
  if (!vistaCarta) return;
  const volo = modoPiano === 'volo' && inVolo.partenza != null, scelte = cartePiano(), adatta = volo ? cartaAdatta() : null;
  const linguette = scelte.includes(vistaCarta) ? scelte : [vistaCarta, ...scelte];
  vistaEl.querySelector('.vista-testa').replaceChildren(
    rigaVolo([h('small', {}, edizioneCarta(vistaCarta)), h('strong', {}, vistaCarta.nome)], () => vistaEl.close()),
    volo ? avvisoRadio() : null,
    linguette.length > 1 ? h('div', { class: 'vista-linguette' }, linguette.map((c) => h('button', { type: 'button', 'aria-pressed': String(c.id === vistaCarta.id), 'data-prima': String(c === adatta), onclick: () => apriCarta(c) }, c.nome))) : null);
  if (volo) aggiornaTimer();
}

async function apriCarta(c) {
  if (!vistaEl) creaVista();
  ricordaVista();
  vistaCarta = c;
  const giro = ++vistaGiro, foglio = foglioVista(), dice = (t) => foglio.replaceChildren(h('p', { class: 'vista-dice', role: 'status' }, t));
  testaVista(); dice(cartaQui(c) ? 'Apro la cartina…' : 'Scarico e preparo la cartina: ci vuole qualche secondo, poi si apre subito.');
  if (!vistaEl.open) apriFinestra(vistaEl);
  try {
    const pagine = await leggiCarta(c);
    if (giro !== vistaGiro) return;
    if (!pagine) return dice('La cartina si sta scaricando: riprova tra qualche secondo.');
    const foto = pagine.map((p, n) => h('img', { src: URL.createObjectURL(p), alt: `${c.nome}, pagina ${n + 1}` }));
    await Promise.all(foto.map((f) => f.decode())).finally(() => foto.forEach((f) => URL.revokeObjectURL(f.src)));
    if (giro === vistaGiro) foglio.replaceChildren(h('div', { class: 'vista-pagine' }, foto.map((f) => h('div', { class: 'pagina' }, f))));
    if (giro !== vistaGiro) return;
    const [z, x, y, giri = []] = posizioniCarte[c.id] || [1, 0, 0]; // si riapre dove l'avevi lasciata
    foglio.querySelectorAll('.pagina').forEach((p, n) => giraPagina(p, giri[n] || 0));
    vistaZoom = z; foglio.style.setProperty('--z', z); foglio.scrollLeft = x * foglio.scrollWidth; foglio.scrollTop = y * foglio.scrollHeight;
  } catch (err) { if (giro === vistaGiro) dice(`Non riesco ad aprire «${c.nome}»: ${navigator.onLine ? err.message : 'non è ancora sul telefono e manca la rete'}.`); }
}
