// Scheda Galleria: foto e video degli idrovolanti (su Drive), logbook e grafici. Tre quadri appesi, ognuno apre il suo foglio.
// Foto e video si chiedono SOLO toccando il quadro «Foto e video»: mai quando si apre l'app, nemmeno se riparte da questa scheda.
let foglio = ''; // il foglio aperto: 'foto', 'log', 'grafici' o ''
const FOGLI = [['foto', 'Foto e video', 'Foto e video'], ['log', 'Logbook', 'Logbook, ultime 10 righe'], ['grafici', 'Grafici', 'Grafici di volo']];

// ---- i quadri: carta ritagliata, come la scena. quadretto() disegna un idrovolante sul lago, sempre diverso; lo usano anche le foto finte della prova.
function quadretto(n) {
  const [cielo, sole, monti, bosco, lago, onda] = [['#9fd3dc', '#f4c542', '#6b9fb5', '#3f7f74', '#2c86a0', '#1f6884'], ['#f6cdb8', '#f9a04e', '#a98fb0', '#5d7d7c', '#7c86a8', '#5d6a92'],
    ['#f3a35f', '#ee4f2c', '#8a5f86', '#4b5a66', '#8a5a7c', '#643f68'], ['#cfe3e6', '#fbfaf4', '#9db6c2', '#5f8a80', '#5c9db0', '#3f7f97']][n % 4];
  const tinta = ['#c8382f', '#2f6fb4', '#e0a01c'][n % 3], p = (c, d) => `<path fill="${c}" d="${d}"/>`, m = (n * 41) % 90;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${p(cielo, 'M0 0h400v400H0z')}<circle cx="${60 + (n * 97) % 280}" cy="${60 + (n * 31) % 50}" r="30" fill="${sole}"/>`
    + `<g transform="translate(${-m} 0)">${p(monti, 'M0 400V230l50-50 40 24 60-74 52 50 44-26 66 70 48-40 60 44 70-70v242z')}</g><g transform="translate(${m - 90} 0)">${p(bosco, 'M0 400V290l60-30 70 26 60-40 80 44 70-26 80 20 70-30v146z')}</g>${p(lago, 'M0 300q50-14 100 0t100 0 100 0 100 0v100H0z')}`
    + `<g transform="translate(${40 + (n * 37) % 90} ${[150, 236, 190][n % 3]}) rotate(${n % 3 === 1 ? 0 : -12 + (n * 7) % 9}) scale(${(1.5 + (n * 7) % 6 / 10).toFixed(1)})">${p(tinta, 'M18 22l-8-18h10l14 16h34l8-8h22l10 12c14 1 24 5 24 10s-8 8-20 8H42z')}${p('#fbfaf4', 'M44 6h66v7H44zM42 56h74c6 0 10-3 12-6l-86-1c-6 0-12 2-18 7z')}${p(cielo, 'M70 21l6-6h9v8H70zM88 15h9l7 8H88z')}${p('#1d3a4c', 'M58 42h3l-4 8h-3zM92 42h3l5 8h-3zM131 20h3v28h-3z')}</g>${p(onda, 'M0 352q40-16 80 0t80 0 80 0 80 0 80 0v48H0z')}</svg>`;
}
const stampa_ = (n, x, y, l, giro) => `<g transform="rotate(${giro} ${x + l / 2} ${y + l / 2})"><path fill="#00101c" fill-opacity=".3" d="M${x + 2} ${y + 4}h${l}v${l + 12}h-${l}z"/><path fill="#fffdf6" d="M${x} ${y}h${l}v${l + 12}h-${l}z"/>${quadretto(n).replace('<svg ', `<svg x="${x + 6}" y="${y + 6}" width="${l - 12}" height="${l - 12}" `)}</g>`;
const QUADRI = {
  foto: () => `<svg viewBox="0 0 320 150" aria-hidden="true"><path fill="#1f4660" d="M0 0h320v150H0z"/>${stampa_(1, 20, 20, 92, -7)}${stampa_(2, 208, 18, 92, 6)}${stampa_(12, 107, 12, 106, -1.5)}<circle cx="281" cy="88" r="13" fill="#fffdf6"/><path fill="#1d3a4c" d="M277 81v14l11-7z"/></svg>`,
  log: () => `<svg viewBox="0 0 150 100" aria-hidden="true"><path fill="#2c5a54" d="M0 0h150v100H0z"/><g transform="rotate(-3 75 54)"><path fill="#00101c" fill-opacity=".3" d="M24 17h107v92H24z"/><path fill="#fffdf6" d="M21 13h107v92H21z"/><path fill="#e7d9f5" d="M21 13h107v15H21z"/><path stroke="#c9d0cb" stroke-width="1.5" d="M21 43h107M21 58h107M21 73h107M21 88h107"/><path stroke="#c8382f" stroke-width="1.500" d="M52 13v92"/><path stroke="#1d3a4c" stroke-width="2.500" stroke-linecap="round" fill="none" d="M28 37h17M28 52h14M28 67h17M28 82h15M59 37q5-5 9 0t9 0 9 0 9 0h20M59 52q5-5 9 0t9 0h12M59 67q5-5 9 0t9 0 9 0h30M59 82q5-5 9 0t9 0h20"/></g></svg>`,
  grafici: () => `<svg viewBox="0 0 150 100" aria-hidden="true"><path fill="#fffdf6" d="M0 0h150v100H0z"/><path stroke="#dcd6c2" stroke-width="1.500" d="M0 24h150M0 48h150M0 72h150"/>${[[14, 36, '#2f6fb4'], [40, 54, '#20747d'], [66, 42, '#e0822c'], [92, 70, '#3f8f5c'], [118, 82, '#8f64b8']].map(([x, a, c]) => `<path fill="#00101c" fill-opacity=".22" d="M${x + 2} ${102 - a}h18v${a}h-18z"/><path fill="${c}" d="M${x} ${100 - a}h18v${a}H${x}z"/>`).join('')}<path fill="none" stroke="#c8382f" stroke-width="3" stroke-linejoin="round" d="M6 66l26-16 26 5 26-20 26-12 34-14"/></svg>`,
};

function disegnaGalleria() {
  $('s-galleria').replaceChildren(
    barraAnnulla(),
    h('div', { class: 'tendine quadri' }, FOGLI.map(([id, nome]) => h('button', { type: 'button', 'data-foglio': id, 'aria-haspopup': 'dialog', 'aria-expanded': String(foglio === id), onclick: () => apriFoglio(id) },
      icona(QUADRI[id]()), h('span', {}, nome), id === 'foto' && invii.length ? h('small', {}, `${invii.length} da inviare`) : null))));
  disegnaFoglio();
}
function disegnaFoglio() {
  if (!foglio || foglio === 'foto') return; // le foto si ridisegnano da sole: qui si perderebbero scorrimento e miniature
  $('fg-corpo').replaceChildren(barraAnnulla(), h('div', { class: 'blocco' }, foglio === 'log' ? corpoLogbook() : disegnaGraficiPiuma()));
}
function apriFoglio(id) {
  foglio = id;
  $('fg-titolo').textContent = FOGLI.find(([x]) => x === id)[2];
  $('fg-aggiungi').hidden = id !== 'foto';
  disegnaGalleria();
  if (id === 'foto') disegnaFoto();
  apriFinestra($('foglio'));
  if (id === 'log') aggiornaLogbook();
  if (id === 'grafici') aggiornaGrafici();
  if (id === 'foto') { aggiornaFoto(); inviaFoto(); } // un invio rimasto a metà riprende da qui
}

// ---- foto e video
let foto = null; // l'elenco: { id, nome, tipo, peso, quando, secondi }
let fotoErrore = '', filtroFoto = {};
const miniature = new Map(); // id → indirizzo dell'immagine, finché l'app è aperta
const miniChieste = new Set();
const senzaNome = (persona) => senzaVolta(persona) || 'Senza nome';
const eVideo = (f) => f.tipo.startsWith('video/');
const daBase64 = (dati) => Uint8Array.from(atob(dati), (c) => c.charCodeAt(0));

async function apiFoto(azione, corpo = {}) { // un pezzo di video sul telefono può metterci più dei 30 secondi delle altre richieste
  const r = await api(azione, corpo, false, 180000).catch(() => { throw new Error(navigator.onLine ? 'Lo script non risponde.' : 'Serve la rete.'); });
  if (!r.ok) throw new Error(r.errore || 'lo script non risponde');
  return r;
}
async function aggiornaFoto() {
  try { foto = (await apiFoto('foto')).foto; fotoErrore = ''; } catch (err) { fotoErrore = `Foto non lette. ${err.message}`; }
  disegnaFoto();
}

function disegnaFoto() {
  if (foglio !== 'foto') return;
  $('fg-corpo').replaceChildren(h('div', { id: 'ft-invio', 'aria-live': 'polite' }), h('div', { class: 'cerca-foto', role: 'group', 'aria-label': 'Cerca le foto' }), h('div', { id: 'ft-barra' }), h('div', { id: 'ft-griglia' }));
  disegnaInvio(); disegnaCercaFoto(); disegnaGriglia();
}
function disegnaCercaFoto() {
  const tutte = foto || [], anni = [...new Set(tutte.map((f) => f.quando.slice(0, 4)))].sort().reverse();
  const mesi = [...new Set(filtraFoto(tutte, { anno: filtroFoto.anno }).map((f) => f.quando.slice(5, 7)))].sort();
  const persone = [...new Set(tutte.flatMap((f) => personeDi(personaDaNome(f.nome).persona)))].sort((a, b) => (b === DA_SOLO) - (a === DA_SOLO) || a.localeCompare(b, 'it'));
  const menu = (chiave, nome, voci) => {
    const s = h('select', { 'aria-label': nome, disabled: !foto, 'data-attivo': !!filtroFoto[chiave], onchange: (e) => {
      filtroFoto = { ...filtroFoto, [chiave]: e.target.value };
      if (chiave === 'anno' && !filtraFoto(tutte, { anno: filtroFoto.anno, mese: filtroFoto.mese }).length) filtroFoto.mese = ''; // quell'anno non ha quel mese
      disegnaCercaFoto(); disegnaGriglia();
    } }, h('option', { value: '' }, nome), voci.map(([v, t]) => h('option', { value: v }, t)));
    s.value = filtroFoto[chiave] || '';
    return s;
  };
  document.querySelector('.cerca-foto').replaceChildren(menu('anno', 'Anno', anni.map((a) => [a, a])), menu('mese', 'Mese', mesi.map((m) => [m, maiuscola(MESI[m - 1])])),
    menu('persona', 'Persona', [...persone.map((p) => [p, p]), ...(tutte.some((f) => !personaDaNome(f.nome).persona) ? [['?', senzaNome('')]] : [])]));
}
function disegnaGriglia() {
  const el = document.querySelector('#ft-griglia');
  if (!el) return;
  occhioFoto.disconnect();
  disegnaBarra();
  const messaggio = (testo, tasto, fai) => h('div', { class: 'foto-vuoto' }, h('p', {}, testo), tasto ? h('button', { type: 'button', onclick: fai }, tasto) : null);
  if (!foto) return el.replaceChildren(fotoErrore ? messaggio(fotoErrore, 'Riprova', aggiornaFoto) : h('div', { class: 'album', role: 'status', 'aria-label': 'Carico le foto' }, Array.from({ length: 12 }, () => h('span', { class: 'scatto' }))));
  const viste = filtraFoto(foto, filtroFoto);
  el.replaceChildren(
    fotoErrore ? messaggio(fotoErrore, 'Riprova', aggiornaFoto) : null,
    !foto.length ? messaggio('Qui vanno le foto dei tuoi voli: premi Aggiungi.') : !viste.length ? messaggio('Nessuna foto con questa ricerca.', 'Mostra tutte', () => { filtroFoto = {}; disegnaCercaFoto(); disegnaGriglia(); }) : null,
    gruppiFoto(viste).map(([mese, lista]) => [h('h3', { class: 'mese-foto' }, `${maiuscola(MESI[mese.slice(5) - 1])} ${mese.slice(0, 4)}`, h('small', {}, String(lista.length))), h('div', { class: 'album' }, lista.map(scatto))]));
  el.querySelectorAll('button[data-id]').forEach((b) => { if (!miniature.has(b.dataset.id)) occhioFoto.observe(b); });
}
function scatto(f) {
  const { persona } = personaDaNome(f.nome);
  return h('button', { type: 'button', class: 'scatto', 'data-id': f.id, 'aria-label': `${eVideo(f) ? 'Video' : 'Foto'}, ${senzaNome(persona)}, ${giornoAnno(f.quando)}`, 'aria-pressed': scelta ? String(scelta.has(f.id)) : false, onclick: () => (scelta ? toccaScelta(f) : apriScatto(f)) },
    miniature.has(f.id) ? h('img', { src: miniature.get(f.id), alt: '' }) : null,
    eVideo(f) ? h('span', { class: 'durata' }, icona(PLAY), f.secondi ? `${Math.floor(f.secondi / 60)}:${due(f.secondi % 60)}` : '') : null);
}
// Le miniature si chiedono quando stanno per entrare nel foglio, a mazzi: lo script ne dà al massimo 24 alla volta.
let miniInAttesa = [], miniTimer = 0;
const occhioFoto = new IntersectionObserver((voci) => {
  voci.filter((v) => v.isIntersecting && !miniChieste.has(v.target.dataset.id)).forEach((v) => { miniChieste.add(v.target.dataset.id); miniInAttesa.push(v.target.dataset.id); });
  clearTimeout(miniTimer); miniTimer = setTimeout(chiediMiniature, 120);
}, { root: document.getElementById('foglio'), rootMargin: '250px 0px' });
async function chiediMiniature() {
  while (miniInAttesa.length && foglio === 'foto') {
    const ids = miniInAttesa.splice(0, 24);
    try {
      const r = await apiFoto('miniature', { ids });
      for (const [id, dati] of Object.entries(r.miniature)) {
        miniature.set(id, `data:${r.tipo || 'image/jpeg'};base64,${dati}`);
        const b = document.querySelector(`#ft-griglia [data-id="${id}"]`);
        if (b && !b.querySelector('img')) b.prepend(h('img', { src: miniature.get(id), alt: '' }));
        const grande = scattoAperto === id && document.querySelector('#sc-corpo img:not([src])'); // aperta prima che arrivasse la miniatura
        if (grande) grande.src = miniature.get(id);
      }
    } catch (err) { ids.forEach((id) => miniChieste.delete(id)); break; } // si richiedono alla prossima volta
  }
  miniInAttesa.forEach((id) => miniChieste.delete(id)); miniInAttesa = []; // foglio chiuso a metà
}

// ---- una foto a tutto schermo: prima la miniatura, poi l'originale. I video si guardano in Drive, che li manda mentre li vedi.
const CHIUDI = icona_('i-chiudi'), CONDIVIDI = icona_('i-condividi');
let scattoAperto = null, originale = '';
const miei = new Map(); // id → file aggiunto adesso da questo telefono: si vede e si condivide senza riscaricarlo
let scattoFile = null; // l'originale già qui: si condivide subito
// L'originale, a pezzi (un video può pesare decine di MB). Resta un file con il suo nome: «Anna (3).jpg».
async function scaricaOriginale(f, avanti = () => {}) {
  if (miei.has(f.id)) return new File([miei.get(f.id)], f.nome, { type: f.tipo });
  const pezzi = [];
  for (let da = 0, r; !r || !r.completo;) {
    r = await apiFoto('fotoIntera', { id: f.id, da });
    const byte = daBase64(r.dati);
    if (!byte.length) throw new Error('Drive non dà il file.');
    pezzi.push(byte); da += byte.length; avanti(Math.min(1, da / f.peso));
    if (r.completo) return new File(pezzi, f.nome, { type: r.tipo });
  }
}
async function apriScatto(f) {
  const { persona } = personaDaNome(f.nome), mio = miei.get(f.id), dati = `${giornoAnno(f.quando)}, ${pesoTesto(f.peso)}`, daScaricare = !eVideo(f) && !mio;
  scattoAperto = f.id; scattoFile = null;
  $('sc-chi').textContent = senzaNome(persona);
  $('sc-dati').textContent = daScaricare ? 'Carico l\'originale…' : dati;
  $('sc-condividi').disabled = daScaricare;
  $('sc-condividi').onclick = async () => {
    if (scattoFile) { const no = await condividi([scattoFile]); if (no) $('sc-dati').textContent = no; return; }
    $('f-scatto').close(); iniziaScelta(f); // un video va prima scaricato: si prepara nella barra, con la percentuale
  };
  const img = h('img', { src: miniature.get(f.id) || false, alt: `Foto con ${senzaNome(persona)}, ${giornoAnno(f.quando)}` });
  if (eVideo(f) && mio) originale = URL.createObjectURL(mio);
  $('sc-corpo').replaceChildren(eVideo(f) && mio ? h('video', { src: originale, controls: true, playsinline: true })
    : [img, eVideo(f) ? h('a', { class: 'grande', href: `https://drive.google.com/file/d/${f.id}/view`, target: '_blank', rel: 'noopener' }, icona(PLAY), 'Guarda il video') : null]);
  apriFinestra($('f-scatto'));
  if (eVideo(f)) return;
  try {
    const file = await scaricaOriginale(f);
    if (scattoAperto !== f.id) return;
    scattoFile = file; originale = URL.createObjectURL(file);
    $('sc-condividi').disabled = false;
    const grande = new Image();
    grande.onload = () => { img.src = grande.src; }; // un formato che il telefono non apre lascia la miniatura
    grande.src = originale;
    $('sc-dati').textContent = dati;
  } catch (err) { if (scattoAperto === f.id) $('sc-dati').textContent = 'Originale non caricato: chiudi e riprova.'; }
}

// ---- condividere: si mandano i file, non un link, così la cartella resta privata. Il menù è quello del telefono (WhatsApp, Gmail…).
// Il menù si apre solo subito dopo un tocco: per questo i file si scaricano mentre scegli, e il tasto si accende quando sono pronti.
let scelta = null, avvisoScelta = ''; // null = si guarda; altrimenti id → { f, file, parte, corso, errore }, nell'ordine dei tocchi
async function condividi(file) { // '' se è andata, o se hai chiuso tu il menù
  if (!navigator.canShare || !navigator.canShare({ files: file })) return 'Questo browser non condivide questi file.';
  try { await navigator.share({ files: file }); return ''; } catch (err) { return err.name === 'AbortError' ? ANNULLATO : 'Non condiviso: riprova.'; }
}
const ANNULLATO = ' '; // menù chiuso senza scegliere: niente messaggio, ma la scelta resta
const gruppoScelto = () => { const primi = primoGruppo([...scelta.values()].map((x) => x.f)); return primi.map((f) => scelta.get(f.id)); };
function iniziaScelta(f) { scelta = new Map(); avvisoScelta = ''; if (f) toccaScelta(f); disegnaGriglia(); }
function fineScelta() { scelta = null; avvisoScelta = ''; disegnaGriglia(); }
function toccaScelta(f) {
  avvisoScelta = '';
  if (scelta.has(f.id)) scelta.delete(f.id);
  else if (f.peso > MAX_CONDIVISI_BYTE) avvisoScelta = `Pesa ${pesoTesto(f.peso)}: oltre 50 MB si condivide da Drive.`;
  else scelta.set(f.id, { f, file: null, parte: 0, corso: false, errore: false });
  segnaScelte();
}
function scegliTutte() {
  const tutte = filtraFoto(foto, filtroFoto), grandi = tutte.filter((f) => f.peso > MAX_CONDIVISI_BYTE).length;
  gruppiFoto(tutte).flatMap(([, l]) => l).filter((f) => f.peso <= MAX_CONDIVISI_BYTE && !scelta.has(f.id)).forEach((f) => scelta.set(f.id, { f, file: null, parte: 0, corso: false, errore: false }));
  avvisoScelta = grandi ? `${grandi} oltre 50 MB: ${plurale(grandi, 'si condivide', 'si condividono')} da Drive.` : '';
  segnaScelte();
}
function segnaScelte() {
  document.querySelectorAll('#ft-griglia button[data-id]').forEach((b) => b.setAttribute('aria-pressed', String(scelta.has(b.dataset.id))));
  preparaGruppo(); disegnaBarra();
}
// Scarica solo il gruppo che sta per partire, tre file alla volta.
function preparaGruppo() {
  if (!scelta) return;
  for (const x of gruppoScelto()) {
    if (x.file || x.corso || x.errore || [...scelta.values()].filter((y) => y.corso).length >= 3) continue;
    x.corso = true;
    scaricaOriginale(x.f, (p) => { x.parte = p; disegnaBarra(); }).then((file) => { x.file = file; }, () => { x.errore = true; }).then(() => { x.corso = false; if (scelta) { preparaGruppo(); disegnaBarra(); } });
  }
}
function disegnaBarra() {
  const el = document.querySelector('#ft-barra');
  if (!el) return;
  el.hidden = !foto || !foto.length;
  el.dataset.scelta = String(!!scelta);
  if (!scelta) return el.replaceChildren(h('small', {}, `${filtraFoto(foto || [], filtroFoto).length} file`), h('button', { type: 'button', onclick: () => iniziaScelta() }, icona(CONDIVIDI), 'Condividi'));
  const gruppo = gruppoScelto(), pronti = gruppo.length && gruppo.every((x) => x.file), rotti = gruppo.some((x) => x.errore) && !gruppo.some((x) => x.corso);
  const parte = gruppo.reduce((n, x) => n + (x.file ? 1 : x.parte) * x.f.peso, 0) / (gruppo.reduce((n, x) => n + x.f.peso, 0) || 1);
  const parti = async () => {
    if (rotti) { gruppo.forEach((x) => { x.errore = false; }); preparaGruppo(); return disegnaBarra(); }
    const no = await condividi(gruppo.map((x) => x.file));
    if (!scelta) return;
    if (no) { avvisoScelta = no.trim(); return disegnaBarra(); }
    gruppo.forEach((x) => scelta.delete(x.f.id)); // mandati: si passa al gruppo dopo
    if (scelta.size) segnaScelte(); else fineScelta();
  };
  el.replaceChildren(h('small', { 'aria-live': 'polite' }, avvisoScelta || (rotti ? 'Un file non si è scaricato.' : !gruppo.length ? 'Tocca foto e video da mandare.' : gruppo.length < scelta.size ? `${scelta.size} scelti, ${gruppo.length} per volta` : `${scelta.size} ${plurale(scelta.size, 'scelto', 'scelti')}`)),
    h('button', { type: 'button', onclick: fineScelta }, 'Annulla'), h('button', { type: 'button', onclick: scegliTutte }, 'Tutte'),
    h('button', { type: 'button', class: 'conferma', disabled: !pronti && !rotti, onclick: parti }, icona(CONDIVIDI), rotti ? 'Riprova' : !gruppo.length ? 'Condividi' : pronti ? `Condividi ${gruppo.length}` : `Preparo ${Math.floor(parte * 100)}%`));
}

// ---- aggiungere: scelta multipla dalla galleria del telefono, conferma dei video pesanti, con chi volavi
let scelti = [], conChi = new Set(), nomiNuovi = [];
const inTesto = (byte) => { let s = ''; for (let i = 0; i < byte.length; i += 32768) s += String.fromCharCode(...byte.subarray(i, i + 32768)); return s; }; // un carattere per byte
const byteDi = async (file, da, a) => new Uint8Array(await file.slice(da, a).arrayBuffer());

async function scegliFile(file) {
  const buoni = file.filter((f) => /^(image|video)\//.test(f.type) && f.size), pesanti = buoni.filter((f) => f.type.startsWith('video/') && f.size > VIDEO_PESANTE), no = new Set();
  for (const [i, f] of pesanti.entries()) {
    if (!(await confermaEliminazione(`«${f.name}» pesa ${pesoTesto(f.size)}. Lo aggiungo lo stesso?`, pesanti.length > 1 ? `Video pesante, ${i + 1} di ${pesanti.length}` : 'Video pesante', 'Aggiungi', false))) no.add(f);
  }
  const nuovi = [];
  for (const f of buoni.filter((x) => !no.has(x))) {
    const testa = await byteDi(f, 0, 1e6), coda_ = await byteDi(f, Math.max(1e6, f.size - 1e6), f.size);
    const pezzi = await new Blob([f.size + ' ', testa, coda_]).arrayBuffer(); // l'impronta: peso, primo e ultimo MB. Lo stesso file dà sempre la stessa, così non entra due volte
    const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', pezzi))].map((x) => x.toString(16).padStart(2, '0')).join('');
    if (nuovi.some((x) => x.id === id) || invii.some((x) => x.id === id)) continue;
    nuovi.push({ id, file: f, tipo: f.type, peso: f.size, quando: dataScatto(inTesto(testa) + inTesto(coda_), f.lastModified).toISOString(), vista: f.type.startsWith('image/') ? URL.createObjectURL(f) : '' });
  }
  if (!nuovi.length) { if (!no.size) avvisoFoto(file.length > buoni.length ? 'Scegli foto o video.' : 'Questi file sono già in arrivo.'); return; }
  scelti = nuovi; conChi = new Set(); nomiNuovi = [];
  $('a-cerca').value = '';
  disegnaAggiungi();
  apriFinestra($('f-foto'));
}
let avvisoInvio = '';
function avvisoFoto(testo) { avvisoInvio = testo; disegnaInvio(); }

function disegnaAggiungi() {
  $('a-lista').replaceChildren(...scelti.map((v, i) => h('div', { class: 'scelto' },
    h('span', { class: 'scatto' }, v.vista ? h('img', { src: v.vista, alt: '' }) : h('span', { class: 'durata' }, icona(PLAY)),
      h('button', { type: 'button', class: 'togli', 'aria-label': `Togli ${v.file.name}`, onclick: () => { URL.revokeObjectURL(v.vista); scelti.splice(i, 1); if (scelti.length) disegnaAggiungi(); else $('f-foto').close(); } }, icona(CHIUDI))),
    h('small', {}, dataIt(giornoLocale(new Date(v.quando)), { day: 'numeric', month: 'short', year: 'numeric' }), h('br'), pesoTesto(v.peso)))));
  const scritto = $('a-cerca').value.trim(), cerca = senzaAccenti(scritto), recenti = [...(foto || [])].sort((a, b) => b.quando.localeCompare(a.quando));
  // prima chi è già nelle foto, dal più recente, poi le persone di Notion; senza cercare se ne vedono otto
  const nomi = [...new Map([...nomiNuovi, ...recenti.flatMap((f) => personeDi(personaDaNome(f.nome).persona)), ...(vista() || { persone: [] }).persone.map((p) => p.nome)].filter((n) => n && n !== DA_SOLO).reverse().map((n) => [senzaAccenti(n), n])).values()].reverse();
  const visibili = nomi.filter((n) => conChi.has(n) || senzaAccenti(n).includes(cerca)).filter((n, i) => cerca || i < 8 || conChi.has(n));
  const tocca = (n) => { conChi.has(n) ? conChi.delete(n) : conChi.add(n); disegnaAggiungi(); };
  $('a-persone').replaceChildren(
    h('button', { type: 'button', 'aria-pressed': String(!conChi.size), onclick: () => { conChi.clear(); disegnaAggiungi(); } }, 'Da solo'),
    visibili.map((n) => h('button', { type: 'button', 'aria-pressed': String(conChi.has(n)), onclick: () => tocca(n) }, n)),
    scritto && !nomi.some((n) => senzaAccenti(n) === cerca) ? h('button', { type: 'button', class: 'nuova-persona', onclick: () => { nomiNuovi.push(scritto); $('a-cerca').value = ''; tocca(scritto); } }, icona(PIU), `Aggiungi «${scritto}»`) : null);
  const persona = personaScelta(), primo = prossimoNumero((foto || []).map((f) => f.nome), persona) + invii.filter((v) => v.persona === persona).length;
  $('a-nomi').textContent = foto ? `${persona} (${primo})${scelti.length > 1 ? ` … (${primo + scelti.length - 1})` : ''}` : persona; // il numero vero lo dà lo script, quando il file è arrivato
  $('a-salva').textContent = `Aggiungi ${scelti.length}`;
}
const personaScelta = () => unisciPersone([...conChi], conChi.size ? (foto || []).map((f) => personaDaNome(f.nome).persona) : []);
async function salvaScelti() {
  const persona = personaScelta(), nuovi = scelti.map(({ vista: v, ...x }) => { if (v) URL.revokeObjectURL(v); return { ...x, persona }; });
  scelti = [];
  $('f-foto').close();
  invii.push(...nuovi); inviiTotale += nuovi.length;
  avvisoInvio = '';
  try { for (const v of nuovi) await archivioFoto('readwrite', (a) => a.put(v)); } catch (err) { avvisoInvio = 'Tieni aperta l\'app finché non ha finito.'; } // memoria del telefono piena
  disegnaInvio();
  inviaFoto();
}

// ---- invio: uno alla volta, a pezzi. I file aspettano anche nella memoria del telefono: se l'app si chiude a metà, riaprendo le foto l'invio riprende da dov'era.
let invii = [], inviiTotale = 0, inviandoFoto = false, avanzamento = 0;
function archivioFoto(modo, fai) {
  return new Promise((ok, ko) => {
    const db = indexedDB.open(PREFISSO + 'foto', 1);
    db.onupgradeneeded = () => db.result.createObjectStore('invii', { keyPath: 'id' });
    db.onerror = () => ko(db.error);
    db.onsuccess = () => {
      const t = db.result.transaction('invii', modo), r = fai(t.objectStore('invii'));
      t.oncomplete = () => { db.result.close(); ok(r.result); };
      t.onerror = t.onabort = () => { db.result.close(); ko(t.error); };
    };
  });
}
function togliInvio(v) {
  invii = invii.filter((x) => x !== v);
  if (!invii.length) inviiTotale = 0;
  return archivioFoto('readwrite', (a) => a.delete(v.id)).catch(() => {});
}
function disegnaInvio() {
  const el = document.querySelector('#ft-invio');
  if (!el) return;
  const v = invii[0], n = inviiTotale - invii.length + 1;
  el.replaceChildren(v ? h('div', { class: 'invio' }, h('div', {}, h('strong', {}, inviandoFoto ? `Invio ${n} di ${inviiTotale}` : `Fermo a ${n} di ${inviiTotale}`), h('small', {}, avvisoInvio || `${v.persona}, ${pesoTesto(v.peso)}`)),
    inviandoFoto ? null : [h('button', { type: 'button', onclick: () => { avvisoInvio = ''; inviaFoto(); } }, 'Riprendi'), h('button', { type: 'button', class: 'cestino', 'aria-label': 'Non inviare questo file', onclick: async () => { await togliInvio(v); avvisoInvio = ''; disegnaInvio(); inviaFoto(); } }, icona(CESTINO))],
    h('progress', { max: 1, value: avanzamento, 'aria-label': 'Invio del file' })) : avvisoInvio ? h('p', { class: 'foto-avviso' }, avvisoInvio) : null);
}
async function inviaFoto() {
  if (inviandoFoto || !invii.length) return;
  inviandoFoto = true;
  let falliti = 0;
  while (invii.length) {
    const v = invii[0];
    try {
      const r = await inviaFile(v, apiFoto, async (da, a) => btoa(inTesto(await byteDi(v.file, da, a))), (p) => { avanzamento = p; disegnaInvio(); });
      falliti = 0; avanzamento = 0;
      miei.set(r.foto.id, v.file); if (!eVideo(v)) miniature.set(r.foto.id, URL.createObjectURL(v.file)); // Drive prepara la miniatura con calma: intanto si vede la foto del telefono
      if (foto) foto = [...foto.filter((f) => f.id !== r.foto.id), r.foto];
      await togliInvio(v);
      disegnaInvio(); if (foglio === 'foto') { disegnaCercaFoto(); disegnaGriglia(); }
    } catch (err) {
      if (++falliti > 2 || !navigator.onLine) { avvisoInvio = err.message; break; }
      await new Promise((ok) => setTimeout(ok, falliti * 3000)); // riprova da solo due volte, dal byte a cui era arrivato
    }
  }
  inviandoFoto = false;
  disegnaInvio();
  if (!foglio && scheda === 'galleria') disegnaGalleria();
}

function iniziaGalleria() {
  $('fg-chiudi').onclick = () => $('foglio').close();
  $('foglio').onclose = () => { if ($('foglio').open) return; foglio = ''; scelta = null; avvisoScelta = ''; occhioFoto.disconnect(); disegnaGalleria(); };
  $('fg-aggiungi').onclick = () => $('ft-file').click();
  $('ft-file').onchange = (e) => { const file = [...e.target.files]; e.target.value = ''; scegliFile(file); };
  $('a-cerca').oninput = disegnaAggiungi;
  $('a-annulla').onclick = () => $('f-foto').close();
  $('a-salva').onclick = salvaScelti;
  $('f-foto').onclose = () => { scelti.forEach((v) => URL.revokeObjectURL(v.vista)); scelti = []; };
  $('sc-chiudi').onclick = () => $('f-scatto').close();
  $('f-scatto').onclose = () => { scattoAperto = scattoFile = null; URL.revokeObjectURL(originale); $('sc-corpo').replaceChildren(); };
  addEventListener('online', inviaFoto);
  archivioFoto('readonly', (a) => a.getAll()).then((v) => { invii = [...v, ...invii]; inviiTotale = invii.length; if (v.length && scheda === 'galleria') disegnaGalleria(); }).catch(() => {}); // solo memoria del telefono, niente rete
}
