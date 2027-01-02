// Scheda Piano: il cosciale (dal modello cartaceo), i piani salvati su Notion, il piano di volo in PDF e la guida durante il volo
// con timer e frasi per la radio. Il piano aperto e il volo in corso restano sul telefono: in volo non serve la rete.
let piani = carica('piani', null); // i piani salvati (elenco)
let piano = conAlternato(carica('piano', null) || pianoVuoto());
const VOLO_VUOTO = () => ({ partenza: null, ato: [], fine: null, restante: null, ultimo: null, storia: [], com: 0, nav: 0 }); // com e nav: la frequenza in uso
let inVolo = { ...VOLO_VUOTO(), ...carica('inVolo', {}) };
let modoPiano = inVolo.partenza != null ? 'volo' : 'prepara'; // se l'app si riapre a metà volo si torna al volo
let totaliEl = null, avvisato = null, campiMinuti = [];

function pianoVuoto() {
  const aer = { icao: '', ubic: '', elev: '', circuito: '', piste: '' }, s = typeof vista === 'function' ? vista() : null;
  return { id: nuovoId(), titolo: '', aereo: '', data: giornoLocale(new Date()), da: 'LILY', a: 'LILY', ias: CROCIERA_KT, consumo: CONSUMO_LH, carburante: 0, minutiAlternato: 0, minutiExtra: '', persone: 1,
    pilota: carica('pilota', '') || (s && s.pilota) || '', colore: '', oraPartenza: '', meteo: '', qnh: '', dec: '', mappa: '', com: [{ nome: 'Milano Informazioni', freq: '' }], nav: [],
    arrivo: { ...aer }, alt1: { ...aer }, alt2: { ...aer }, tratte: [], carte: [], note: '' };
}
const pianiVista = () => applicaPiani(piani, coda.voci.filter((v) => /Piano$/.test(v.azione)));
const tieni = () => { salva('piano', piano); salva('pilota', piano.pilota); };
const tieniVolo = () => salva('inVolo', inVolo);

// Gli aerei di Notion (tipo, crociera, radio): se non si leggono si usano i valori di partenza di logic.js.
let aereiNotion = carica('aerei', []);
const datiAereo = (reg) => aereiNotion.find((a) => a.reg === reg) || {};
const aereiInApp = () => AEREI.filter((r) => datiAereo(r).vista !== false); // «Vista su app» di Notion: senza spunta l'aereo non compare nelle scelte

async function aggiornaAerei() {
  if (!config().url) return;
  try { const r = await api('aerei'); if (r.ok) { aereiNotion = r.aerei; salva('aerei', aereiNotion); ridisegna(); } } catch (err) { /* offline: restano gli aerei di prima */ }
}

async function aggiornaPiani() {
  if (!config().url) return;
  try { const r = await api('piani'); if (r.ok) { piani = r.piani; salva('piani', piani); ridisegna(); } } catch (err) { /* offline: resta l'elenco di prima */ }
}

async function apriPiano(id) {
  inVolo = VOLO_VUOTO(); tieniVolo();
  if (!id) { piano = conAlternato(pianoVuoto()); tieni(); return disegnaPiano(); }
  try {
    const r = await api('piano', { id });
    if (!r.ok) return mostraErrore('Non riesco ad aprire il piano: ' + r.errore, true);
    piano = conAlternato({ ...pianoVuoto(), ...r.piano, id });
    tieni(); disegnaPiano(); scaricaCartePiano();
  } catch (err) { mostraErrore('Per aprire un piano salvato serve la rete: quello che hai già aperto resta qui.', true); }
}

// ---- campi del cosciale (legati a `piano`, si salvano sul telefono mentre scrivi)
const percorso = (o, chiave) => chiave.split('.').reduce((x, k) => x[k], o);
function imposta(chiave, valore) { const k = chiave.split('.'), ultimo = k.pop(); (k.length ? percorso(piano, k.join('.')) : piano)[ultimo] = valore; if (chiave === 'ias') piano.iasMia = !!valore; tieni(); } // la velocità scritta a mano non la cambia più la scelta dell'aereo
const campo = (testo, chiave, attrs = {}) => h('label', {}, testo, h('input', { value: percorso(piano, chiave) ?? '', autocomplete: 'off', oninput: (e) => { imposta(chiave, attrs.type === 'number' || attrs.inputmode === 'decimal' ? e.target.value.replace(',', '.') : e.target.value); aggiornaTotali(); }, ...attrs }));
// Un blocco della Preparazione: il titolo dice a cosa serve ciò che c'è dentro.
const gruppo = (titolo, aiuto, ...figli) => h('div', { class: 'gruppo' }, h('h3', {}, titolo), h('p', { class: 'meta' }, aiuto), figli);

// L'elenco dei piani salvati, in Preparazione e in In volo: chi è segnato sulla mappa ha la mappetta verde.
let listaAperta = false; // il ridisegno (per esempio dopo una spunta) non richiude l'elenco
const mappetta = (p) => (p && p.segnato ? h('span', { class: 'mappetta', role: 'img', 'aria-label': 'Segnato sulla mappa' }, icona(MAPPA)) : null);
const segnaPiano = (p, segnato) => accoda('segnaPiano', { id: p.id, segnato }, `piano «${p.titolo}» ${segnato ? 'segnato sulla mappa' : 'tolto dalla mappa'}`);
const elencoPiani = (titolo, ...righe) => h('details', { class: 'piani-lista', open: listaAperta, ontoggle: (e) => { listaAperta = e.target.open; } }, h('summary', { class: 'tasto' }, titolo), righe);
const rigaPiano = (p, apri, ...extra) => h('div', { class: 'riga', 'data-attuale': String(p.id === piano.id) },
  h('button', { type: 'button', class: 'apri', onclick: () => { listaAperta = false; apri(p.id); } }, h('div', { class: 'titolo' }, mappetta(p), p.titolo), h('div', { class: 'meta' }, [p.data ? giornoIt(p.data) : '', p.aereo].filter(Boolean).join(', '))),
  extra);

function pianiSalvati() {
  const lista = pianiVista() || [];
  return elencoPiani(`Piani salvati (${lista.length})`,
    h('div', { class: 'riga' }, h('button', { type: 'button', class: 'apri', onclick: () => apriPiano('') }, h('div', { class: 'titolo' }, 'Nuovo piano'), h('div', { class: 'meta' }, 'Parti da un foglio vuoto'))),
    lista.map((p) => rigaPiano(p, apriPiano,
      h('label', { class: 'segna' }, h('input', { type: 'checkbox', checked: !!p.segnato, 'aria-label': `${p.titolo}: segnato sulla mappa`, onchange: (e) => segnaPiano(p, e.target.checked) }), 'Sulla mappa'),
      h('button', { type: 'button', class: 'icona-tasto piccolo cestino', 'aria-label': `Elimina il piano ${p.titolo}`, onclick: () => eliminaPiano(p) }, icona(CESTINO)))));
}

function sceltaAereo() {
  const a = PESI[piano.aereo];
  return [h('span', { class: 'etichetta' }, 'Aereo'),
    h('div', { class: 'scelta aerei' }, aereiInApp().map((r) => h('button', { type: 'button', 'data-club': clubDiAereo(r), 'aria-pressed': String(piano.aereo === r), onclick: () => { piano = impostaAereoPiano(piano, r, undefined, datiAereo(r)); tieni(); disegnaPiano(); } }, r))),
    a ? h('p', { class: 'modello' }, `${datiAereo(piano.aereo).tipo || a.modello}, club ${clubDiAereo(piano.aereo)}`) : null,
    a && a.falso ? h('p', { class: 'dati-falsi', role: 'alert' }, icona(AVVISO), 'Attenzione: dati falsi') : null];
}

// COM e NAV: due tabelle distinte, nome e frequenza. Quasi tutto si chiama «Milano Informazioni».
function tabellaCoppie(titolo, chiave, nomeNuovo) {
  const righe = piano[chiave];
  return h('div', { class: 'tabella' }, h('h3', {}, titolo),
    righe.length ? h('div', { class: 'tab-riga tab-testa' }, h('span', {}, 'Nome'), h('span', {}, 'Frequenza'), h('span')) : null,
    righe.map((r, i) => {
      const freq = h('input', { value: r.freq, inputmode: 'decimal', 'aria-label': `${titolo} ${i + 1}, frequenza`, oninput: (e) => { r.freq = e.target.value.replace(',', '.'); tieni(); } });
      return h('div', { class: 'tab-riga' },
      h('input', { value: r.nome, 'aria-label': `${titolo} ${i + 1}, nome`, oninput: (e) => { r.nome = e.target.value; if (chiave === 'nav' && !r.freq) freq.value = r.freq = freqVor(r.nome); tieni(); } }),
      freq,
      h('button', { type: 'button', class: 'icona-tasto piccolo cestino', 'aria-label': `Togli ${r.nome || titolo + ' ' + (i + 1)}`, onclick: () => { righe.splice(i, 1); tieni(); disegnaPiano(); } }, icona(CESTINO))); }),
    h('button', { type: 'button', class: 'secondario', onclick: () => { righe.push({ nome: nomeNuovo, freq: '' }); tieni(); disegnaPiano(); } }, icona(PIU), `Aggiungi a ${titolo}`));
}

function campiAeroporto(titolo, chiave) {
  return h('details', {}, h('summary', {}, titolo), h('div', { class: 'campi griglia' }, campo('Codice', `${chiave}.icao`), campo('Ubicazione', `${chiave}.ubic`), campo('Elevazione', `${chiave}.elev`),
    campo('Circuito', `${chiave}.circuito`), campo('Piste e lunghezza', `${chiave}.piste`)));
}

function rigaTratta(t, i) {
  const et = (ico, testo) => h('span', { class: 'et' }, ico ? icona(ico) : null, testo);
  const casella = (k) => h('input', { value: t[k] ?? '', inputmode: 'decimal', oninput: (e) => { t[k] = e.target.value.replace(',', '.'); tieni(); aggiornaTotali(); } });
  const num = (k, ico, testo) => h('label', {}, et(ico, testo), casella(k)), minuti = casella('tempo');
  campiMinuti.push([minuti, t]);
  return h('div', { class: 'tratta' }, h('div', { class: 'freccia-tratta', 'aria-hidden': 'true' }),
    h('div', {},
      h('div', { class: 'campi' }, h('label', {}, `Punto ${i + 1}`, h('input', { value: t.punto, oninput: (e) => { t.punto = e.target.value; tieni(); } })),
        h('button', { type: 'button', class: 'icona-tasto piccolo cestino', style: 'align-self:end', 'aria-label': `Togli ${t.punto || 'il punto ' + (i + 1)}`, onclick: () => { piano.tratte.splice(i, 1); tieni(); disegnaPiano(); } }, icona(CESTINO))),
      h('div', { class: 'campi quattro' }, num('quota', QUOTA, 'Quota ft'), num('rm', BUSSOLA, 'RM'), num('dist', VELOCITA, 'Miglia'), h('label', {}, et(OROLOGIO, 'Minuti'), minuti)),
      h('label', {}, 'Note per il cosciale', h('textarea', { class: 'nota-lunga', rows: 3, maxlength: 600, placeholder: 'VOR Trezzo (117.25) 333° OUT, 153° IN', oninput: (e) => { t.nota = e.target.value; tieni(); } }, t.nota ?? ''))));
}

function aggiornaTotali() {
  if (!totaliEl) return;
  campiMinuti.forEach(([el, tr]) => { el.placeholder = String(tempoTratta({ dist: tr.dist }, piano.ias) || ''); }); // lo stimato segue miglia e velocità; quello scritto a mano resta
  const t = totaliPiano(piano);
  totaliEl.replaceChildren(
    h('p', { class: 'meta' }, `Distanza ${virgola(t.dist)} miglia, tempo ${oreMinuti(Math.round(t.minuti))}${t.generale > t.minuti ? `, con i minuti in più ${oreMinuti(Math.round(t.generale))}` : ''}.`),
    h('p', { class: 'meta' }, `Carburante: viaggio ${virgola(t.viaggio)} L, riserva 30 minuti ${virgola(t.riserva)} L, alternato ${virgola(t.alternato)} L, in tutto ${virgola(t.totale)} L.`),
    h('div', { class: 'verdetto ' + (t.sufficiente ? 'si' : 'no'), role: 'status' }, icona(t.sufficiente ? SPUNTA : AVVISO),
      h('div', {}, h('strong', {}, t.sufficiente ? 'Carburante sufficiente' : 'Carburante non sufficiente'), h('div', {}, `A bordo ${virgola(Number(piano.carburante) || 0)} L (${NON_PESCABILI} non pescabili): autonomia ${oreMinuti(t.autonomiaMin)}.`))));
}

// Il modello del tipo di aereo: quello del database Aerei; senza, il modello dei pesi (non per i dati falsi di Venegono).
const tipoAereo = (reg) => datiAereo(reg).tipo || (PESI[reg] && !PESI[reg].falso ? PESI[reg].modello : '');

function scaricaFile(bytes, nome) { // parte il download di un PDF vero (niente finestra di stampa)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = h('a', { href: url, download: nome });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const nomeFile = (testo) => (testo || 'piano').replace(/[^\w-]+/g, '-');
async function scaricaEnav(nome, riempi) { // il piano ENAV si scrive sopra il modulo: se il file del modulo non c'è (offline e non ancora scaricato) lo dico
  try {
    const r = await fetch('modello-fpl.pdf');
    if (!r.ok) throw new Error('modello-fpl.pdf non trovato');
    scaricaFile(riempi(new Uint8Array(await r.arrayBuffer())), nome);
  } catch (e) { mostraErrore('Non riesco a preparare il piano di volo ENAV: ' + e.message, true); }
}
const scaricaPdf = () => scaricaEnav(`${nomeFile(piano.titolo)}-ENAV.pdf`, (modulo) => pdfPiano(piano, modulo, tipoAereo(piano.aereo)));
const scaricaEnavVuoto = () => scaricaEnav('flight-plan-vuoto.pdf', (modulo) => modulo); // il modulo ufficiale, così com'è
const scaricaCosciale = () => scaricaFile(pdfCosciale(piano, tipoAereo(piano.aereo) || piano.tipo || '', (PESI[piano.aereo] || {}).modello || ''), `${nomeFile(piano.titolo)}-cosciale.pdf`);
const scaricaVuoto = () => scaricaFile(pdfCoscialeVuoto(), 'cosciale-vuoto.pdf');

function fissaPiano() {
  if (!piano.titolo.trim()) return mostraErrore('Scrivi un titolo per il piano.', true);
  chiudiErrore();
  accoda('salvaPiano', { id: piano.id, piano: { ...piano, titolo: piano.titolo.trim() } }, `piano «${piano.titolo.trim()}» fissato`);
}

async function eliminaPiano(p = piano) {
  if (!(await confermaEliminazione(`Elimino il piano «${p.titolo}»? Si recupera dal cestino di Notion.`))) return;
  accoda('eliminaPiano', { id: p.id }, `piano «${p.titolo}» eliminato`);
  if (p.id === piano.id) { piano = conAlternato(pianoVuoto()); inVolo = VOLO_VUOTO(); tieniVolo(); tieni(); }
  disegnaPiano();
}

// SkyVector: il percorso che hai salvato, altrimenti la carta centrata sul campo di partenza.
const urlMappa = () => (/^https?:\/\//.test(piano.mappa) ? piano.mappa : `https://skyvector.com/?ll=${piano.da === 'LILN' ? '45.741,8.890' : '45.808,9.090'}&zoom=3`);

function disegnaPrepara() {
  const salvati = pianiVista();
  if (!piano.pilota) { const s = vista(); if (s && s.pilota) { piano.pilota = s.pilota; tieni(); } }
  totaliEl = h('div', {}); campiMinuti = [];
  return [
    pianiSalvati(),
    campo('Titolo', 'titolo', { maxlength: 200, placeholder: 'Como, Pusiano, Como' }),
    gruppo('Per il piano di volo ENAV', 'Questi campi riempiono il piano di volo in PDF.',
      sceltaAereo(),
      h('div', { class: 'campi' }, campo('Data', 'data', { type: 'date' }), campo('Colore dell\'aereo', 'colore')),
      h('div', { class: 'campi' }, campo('Da (ICAO)', 'da'), campo('A (ICAO)', 'a')),
      campo('Comandante', 'pilota')),
    gruppo('Si scrive la mattina del volo', 'Li compili poco prima di partire.',
      h('div', { class: 'campi' }, campo('Partenza (UTC)', 'oraPartenza', { placeholder: '0830', inputmode: 'numeric' }), campo('Persone a bordo', 'persone', { inputmode: 'numeric' })),
      h('div', { class: 'campi' }, campo('Carburante a bordo (L)', 'carburante', { inputmode: 'decimal' }), campo('QNH', 'qnh', { inputmode: 'decimal' })),
      campo('Meteo', 'meteo')),
    gruppo('Radio e conti dell\'app', 'Consumo e minuti fanno il calcolo dei consumi del cosciale; le frequenze servono anche per le frasi alla radio.',
      h('div', { class: 'campi' }, campo('Consumo (L/h)', 'consumo', { inputmode: 'decimal' }), campo('Minuti all\'alternato', 'minutiAlternato', { inputmode: 'decimal' })),
      campo('Minuti in più (circuiti, touch and go)', 'minutiExtra', { inputmode: 'decimal' }),
      tabellaCoppie('COM', 'com', 'Milano Informazioni')),
    gruppo('Tratte', 'I minuti in grigio si calcolano da miglia e velocità di crociera, arrotondati al minuto. Se li scrivi tu, valgono i tuoi (7,5 è 7 minuti e 30 secondi); cancellandoli tornano quelli calcolati. Le note di ogni punto si stampano in fondo al cosciale, a capo come le scrivi: VOR, rotta, attenzioni.',
      campo('Velocità di crociera (kt)', 'ias', { inputmode: 'decimal' }),
      piano.tratte.map(rigaTratta),
      h('button', { type: 'button', class: 'secondario', onclick: () => { piano.tratte.push({ punto: '', quota: piano.tratte.at(-1)?.quota ?? '', rm: '', dist: '', tempo: '', nota: '' }); tieni(); disegnaPiano(); } }, icona(PIU), 'Aggiungi un punto'),
      totaliEl),
    sezioneCarte(),
    gruppo('Per il cosciale', 'Questi campi riempiono il cosciale da stampare. Il codice dell\'aeroporto serve anche al piano ENAV.',
      tabellaCoppie('NAV', 'nav', ''),
      campo('Declinazione (DEC)', 'dec', { inputmode: 'decimal' }),
      campiAeroporto('Aeroporto di arrivo', 'arrivo'), campiAeroporto('Primo alternato', 'alt1'), campiAeroporto('Secondo alternato', 'alt2'),
      h('a', { class: 'link', href: urlMappa(), target: '_blank', rel: 'noopener', style: 'margin-top:12px' }, icona(MAPPA), 'Apri la mappa su SkyVector'),
      h('label', {}, 'Link del percorso su SkyVector (facoltativo)', h('input', { value: piano.mappa, inputmode: 'url', autocapitalize: 'none', oninput: (e) => { piano.mappa = e.target.value.trim(); tieni(); } })),
      h('label', {}, 'Note generali, per ultime sul cosciale', h('textarea', { class: 'nota-lunga', rows: 6, maxlength: 2000, oninput: (e) => { piano.note = e.target.value; tieni(); } }, piano.note))),
    h('button', { type: 'button', class: 'grande conferma', onclick: fissaPiano }, icona(SPUNTA), 'Fissa il piano'),
    h('div', { class: 'campi' }, h('button', { type: 'button', class: 'secondario', onclick: scaricaPdf }, 'Piano di volo ENAV (PDF)'), h('button', { type: 'button', class: 'secondario', onclick: scaricaCosciale }, 'Cosciale (PDF)')),
    h('div', { class: 'campi' }, h('button', { type: 'button', class: 'secondario', onclick: scaricaEnavVuoto }, 'Flight plan vuoto (PDF)'), h('button', { type: 'button', class: 'secondario', onclick: scaricaVuoto }, 'Cosciale vuoto (PDF)')),
    (salvati || []).some((p) => p.id === piano.id) ? h('button', { type: 'button', class: 'secondario elimina', onclick: () => eliminaPiano() }, icona(CESTINO), 'Elimina il piano') : null];
}

// ---- in volo: un tocco per ogni punto, il timer della tratta e le frasi per la radio
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${due(s / 60)}:${due(s % 60)}`; };
const oraDa = (ms) => new Date(ms).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

function avviaTimer(minuti) { inVolo.fine = Date.now() + minuti * 60000; inVolo.restante = null; tieniVolo(); }
function aggiornaTimer() {
  const ms = inVolo.fine ? inVolo.fine - Date.now() : inVolo.restante;
  document.querySelectorAll('.timer-volo').forEach((el) => { // nel cruscotto e sopra la cartina aperta
    el.textContent = ms == null ? '--:--' : (ms <= -1000 ? '+' : '') + mmss(Math.abs(ms)); // dopo lo zero conta il ritardo
    el.dataset.scaduto = String(ms != null && ms <= 0);
  });
  if (inVolo.fine && ms <= 0 && avvisato !== inVolo.fine) { avvisato = inVolo.fine; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } // nessun suono, solo una vibrazione
}
// In volo lo schermo resta acceso: il timer si deve vedere senza toccare il telefono.
let schermoAcceso = null;
async function tieniAcceso() {
  const serve = inviandoFoto || scheda === 'piano' && modoPiano === 'volo' && inVolo.partenza != null && piano.tratte.some((t, i) => inVolo.ato[i] == null);
  if (!serve) { if (schermoAcceso) { schermoAcceso.release(); schermoAcceso = null; } return; }
  if (!navigator.wakeLock || document.hidden || (schermoAcceso && !schermoAcceso.released)) return;
  try { schermoAcceso = await navigator.wakeLock.request('screen'); } catch (err) { /* batteria scarica: decide il telefono */ }
}
setInterval(() => { tieniAcceso(); if (scheda === 'piano' && modoPiano === 'volo') aggiornaTimer(); }, 1000);

let radioViva = false; // la frase da dire adesso: compare a ogni punto confermato, un tocco la toglie; si riscrive se cambi frequenza
const passaggio = (i) => { inVolo = passaggioVolo(inVolo, piano, i, Date.now()); radioViva = true; tieniVolo(); disegnaPiano(); };
const annullaPassato = () => { inVolo = annullaPassaggio(inVolo); radioViva = false; tieniVolo(); disegnaPiano(); };
const avvisoRadio = () => (radioViva && inVolo.ultimo != null ? h('button', { type: 'button', class: 'vista-radio', onclick: () => { radioViva = false; disegnaPiano(); } }, h('strong', {}, (inUso('com') || {}).freq || 'Radio'), ' ', fraseRadio().it, h('small', {}, 'Tocca per nascondere')) : null);
function fermaORiavvia() {
  if (inVolo.fine) { inVolo.restante = inVolo.fine - Date.now(); inVolo.fine = null; } else if (inVolo.restante != null) { inVolo.fine = Date.now() + inVolo.restante; inVolo.restante = null; }
  tieniVolo(); disegnaPiano();
}
const aggiungiTempo = (ms) => { inVolo.fine ? (inVolo.fine += ms) : (inVolo.restante = (inVolo.restante ?? 0) + ms); tieniVolo(); aggiornaTimer(); };

const biglietto = (t) => h('div', { class: 'nota-box ticket' }, h('span', {}, h('strong', { class: 'lingua' }, icona(BANDIERA_IT), 'IT '), t.it), h('span', {}, h('strong', {}, 'EN '), t.en));
const frequenze = (chiave) => (piano[chiave] || []).filter((v) => v.nome || v.freq);
const inUso = (chiave) => { const voci = frequenze(chiave); return voci[inVolo[chiave]] || voci[0] || null; };
const prossimoPunto = () => piano.tratte.findIndex((t, i) => inVolo.ato[i] == null);
// Cosa dire adesso: la chiamata di partenza, poi il riporto sull'ultimo punto confermato. Parla con la COM in uso.
function fraseRadio() {
  const com = (inUso('com') || {}).nome, i = inVolo.ultimo, dopo = piano.tratte[i + 1];
  return inVolo.partenza != null && i != null ? ticketPunto(piano, i, dopo ? tempoTratta(dopo, piano.ias) : 0, com || undefined) : ticketPartenza(piano, com || undefined);
}
// In volo la pagina si ferma col cruscotto in cima: sotto restano la frase per la radio e i prossimi punti. La scelta del piano è appena sopra.
function alCruscotto() { requestAnimationFrame(() => { const c = document.querySelector('#s-piano .cruscotto'), prima = c && c.previousElementSibling; if (prima) scrollTo(0, prima.getBoundingClientRect().bottom + scrollY - 48); }); } // al fotogramma dopo: prima il teatrino appende le carte
function conferma(i) { passaggio(i); alCruscotto(); }
const tastoPassato = (i) => h('button', { type: 'button', class: 'grande conferma', onclick: () => conferma(i) }, icona(SPUNTA), `Sono su ${piano.tratte[i].punto || 'punto ' + (i + 1)}`);
const tastoAnnulla = () => (inVolo.storia.length ? h('button', { type: 'button', class: 'icona-tasto annulla-passa', 'aria-label': `Annulla il passaggio su ${piano.tratte[inVolo.ultimo]?.punto || 'l\'ultimo punto'}`, onclick: annullaPassato }, icona(INDIETRO)) : null);

// Il cruscotto resta fermo in alto mentre scorri: timer, prossimo riporto, conferma, radio in uso e cartina.
function cruscotto(orari) {
  const partito = inVolo.partenza != null, i = prossimoPunto(), t = piano.tratte[i], finito = partito && !t, com = inUso('com');
  const dati = t ? [t.quota && `${t.quota} ft`, t.rm && `RM ${t.rm}`, t.dist && `${virgola(t.dist)} NM`].filter(Boolean).join(', ') : '';
  return h('div', { class: 'foglio-carta timer-card cruscotto', 'data-st': !partito || finito ? '' : inVolo.fine ? 'corre' : 'fermo' },
    h('div', { class: 'cr-alto' },
      h('div', { class: 'cr-tempo' }, h('div', { class: 'timer-volo', role: 'timer', 'aria-live': 'off' }, '--:--'), partito && t ? h('div', { class: 'cr-comandi' },
        h('button', { type: 'button', 'aria-label': inVolo.fine ? 'Ferma il timer' : 'Riavvia il timer', onclick: fermaORiavvia }, icona(inVolo.fine ? PAUSA : PLAY)),
        h('button', { type: 'button', 'aria-label': 'Aggiungi 30 secondi', onclick: () => aggiungiTempo(30000) }, '+30s'), h('button', { type: 'button', 'aria-label': 'Aggiungi 1 minuto', onclick: () => aggiungiTempo(60000) }, '+1m')) : null),
      h('div', { class: 'cr-punto' }, h('div', { class: 'meta' }, finito ? 'Volo' : `Prossimo riporto, ${i + 1} di ${piano.tratte.length}`), h('strong', {}, finito ? 'Tutti i punti passati' : t.punto || `Punto ${i + 1}`), h('div', { class: 'cr-dati' }, dati), partito && t ? h('div', { class: 'meta' }, inVolo.fine ? `stimato ${oraDa(orari[i].reto)}` : 'timer fermo') : null)),
    h('div', { class: 'cr-riga' }, !partito ? h('button', { type: 'button', class: 'grande conferma', onclick: () => { inVolo = { ...VOLO_VUOTO(), com: inVolo.com, nav: inVolo.nav, partenza: Date.now() }; avviaTimer(tempoTratta(piano.tratte[0], piano.ias)); disegnaPiano(); alCruscotto(); } }, 'Parti: fai correre il timer') : t ? tastoPassato(i) : null, partito ? tastoAnnulla() : null),
    h('div', { class: 'cr-riga' },
      h('button', { type: 'button', class: 'tira', 'data-lato': 'sx', 'aria-haspopup': 'dialog', 'aria-label': `Apri la radio${com ? `: in uso ${com.nome} ${com.freq}` : ''}`, onclick: () => apriTenda('sx') }, h('span', {}, com ? com.nome : 'Radio'), com ? h('strong', {}, com.freq || '-') : null),
      h('button', { type: 'button', class: 'tira', 'data-lato': 'dx', 'aria-haspopup': 'dialog', onclick: () => apriTenda('dx') }, 'Cartine')));
}

const tastiFrequenze = () => h('div', { class: 'com-nav' }, [['COM', 'com'], ['NAV', 'nav']].map(([titolo, chiave]) => h('div', {}, h('h3', {}, titolo),
  frequenze(chiave).map((v, i) => h('button', { type: 'button', class: 'frequenza', 'aria-pressed': String(v === inUso(chiave)), onclick: () => { inVolo[chiave] = i; tieniVolo(); disegnaPiano(); } }, h('strong', {}, v.freq || '-'), h('span', {}, v.nome))),
  frequenze(chiave).length ? null : h('span', { class: 'tenue' }, 'Nessuna nel piano'))));

// ---- le due tende di In volo: la radio entra da sinistra, le cartine da destra. Si aprono dai tasti del cruscotto o trascinando il dito, si chiudono col tasto, fuori o trascinando indietro.
let tendaEl = null, tendaLato = '';
const chiudiTenda = () => { if (tendaEl && tendaEl.open) tendaEl.close(); };
function trascina(el, fai) { // fai('dx' | 'sx'): il verso del dito
  let da = null;
  el.addEventListener('touchstart', (e) => { da = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  el.addEventListener('touchend', (e) => { if (!da) return; const a = e.changedTouches[0], x = a.clientX - da.clientX, y = a.clientY - da.clientY; da = null; if (Math.abs(x) > 70 && Math.abs(x) > 2 * Math.abs(y)) fai(x > 0 ? 'dx' : 'sx'); }, { passive: true });
}
trascina($('s-piano'), (verso) => { if (modoPiano === 'volo' && piano.tratte.length) apriTenda(verso === 'dx' ? 'sx' : 'dx'); });
// Tutte le note stanno nella tenda della radio: quella generale sotto la frase da dire, quelle dei punti sotto le frequenze (prima da raggiungere, in fondo già passati).
const foglietto = (titolo, testo, classe = '') => h('p', { class: 'nota-punto ' + classe }, titolo ? h('strong', {}, titolo) : null, testo);
function noteVolo() {
  const davanti = prossimoPunto(), punti = piano.tratte.map((t, i) => [t, i]).filter(([t]) => t.nota), passato = ([, i]) => davanti < 0 || i < davanti;
  return punti.length ? h('section', {}, h('h2', {}, 'Note dei punti'),
    [...punti.filter((p) => !passato(p)), ...punti.filter(passato)].map((p) => foglietto(`${p[1] + 1}. ${p[0].punto}${p[1] === davanti ? ', prossimo' : passato(p) ? ', passato' : ''}`, p[0].nota, passato(p) ? 'passata' : ''))) : null;
}
function disegnaTenda() {
  if (!tendaEl || !tendaEl.open) return;
  const radio = tendaLato === 'sx', corpo = tendaEl.querySelector('.tenda-corpo'), alto = corpo ? corpo.scrollTop : 0;
  tendaEl.replaceChildren(
    h('div', { class: 'tenda-testa' }, rigaVolo([h('strong', {}, radio ? 'Radio' : 'Cartine')], chiudiTenda)),
    h('div', { class: 'tenda-corpo' }, radio
      ? [h('section', {}, h('h2', {}, inVolo.partenza != null && inVolo.ultimo != null ? `Da dire su ${piano.tratte[inVolo.ultimo].punto}` : 'Da dire in partenza'), biglietto(fraseRadio())),
        piano.note ? h('section', {}, h('h2', {}, 'Note del piano'), foglietto('', piano.note)) : null,
        h('section', {}, h('h2', {}, 'Frequenze'), h('p', { class: 'meta' }, 'Tocca quella che stai usando: va nel cruscotto e nelle frasi.'), tastiFrequenze()), noteVolo()]
      : [h('section', {}, h('h2', {}, 'Cartine del piano'), carteInVolo()),
        h('section', {}, h('h2', {}, 'Mappa'), h('a', { class: 'link', href: urlMappa(), target: '_blank', rel: 'noopener' }, icona(MAPPA), 'Apri la rotta su SkyVector'))]));
  tendaEl.querySelector('.tenda-corpo').scrollTop = alto;
  aggiornaTimer();
}
function apriTenda(lato) {
  if (!tendaEl) {
    tendaEl = h('dialog', { onclick: (e) => { if (e.target === tendaEl) chiudiTenda(); } }); // il tocco fuori arriva al dialog stesso
    trascina(tendaEl, (verso) => { if (verso === tendaLato) chiudiTenda(); });
  }
  tendaLato = lato; tendaEl.className = 'tenda'; tendaEl.dataset.lato = lato; tendaEl.setAttribute('aria-label', lato === 'sx' ? 'Radio' : 'Cartine');
  tendaEl.replaceChildren();
  if (!tendaEl.open) apriFinestra(tendaEl);
  disegnaTenda();
}

function disegnaInVolo() {
  if (!piano.tratte.length) return [sceltaPianoInVolo(), h('p', { class: 'tenue' }, 'Scegli un piano salvato, oppure aggiungi i punti nella scheda Preparazione.')];
  const partito = inVolo.partenza != null, orari = partito ? orariPiano(piano, inVolo.partenza, inVolo.ato) : [], prossimo = prossimoPunto();
  setTimeout(aggiornaTimer, 0);
  const riga = (t, i) => {
    const o = orari[i];
    return h('div', { class: 'riga', 'data-prossimo': String(partito && i === prossimo) },
      h('div', { class: 'testo' }, h('div', { class: 'titolo' }, `${i + 1}. ${t.punto}`),
        h('div', { class: 'meta' }, [t.quota && `${t.quota} ft`, t.rm && `RM ${t.rm}`, t.dist && `${virgola(t.dist)} NM`, minSec(tempoTratta(t, piano.ias))].filter(Boolean).join(', ')),
        partito ? h('div', { class: 'meta' }, `Stimato ${oraDa(o.eto)}${oraDa(o.reto) !== oraDa(o.eto) ? `, aggiornato ${oraDa(o.reto)}` : ''}`) : null),
      partito && i !== prossimo ? h('button', { type: 'button', class: 'passa', 'aria-label': `Sono già su ${t.punto}, salto i punti prima`, onclick: () => conferma(i) }, 'Sono qui') : null);
  };
  const davanti = !partito ? 0 : prossimo < 0 ? piano.tratte.length : prossimo; // quelli passati diventano cartellini con l'ora: i prossimi restano vicini al cruscotto
  return [
    sceltaPianoInVolo(),
    cruscotto(orari),
    partito ? avvisoRadio() : null,
    h('h2', {}, 'Punti'),
    davanti ? h('ul', { class: 'passati', 'aria-label': 'Punti passati' }, piano.tratte.slice(0, davanti).map((t, i) => h('li', {}, icona(SPUNTA), t.punto || `Punto ${i + 1}`, inVolo.ato[i] != null ? h('time', {}, oraDa(inVolo.ato[i])) : null))) : null,
    piano.tratte.map(riga).slice(davanti),
    partito ? [h('h2', {}, 'Volo in corso'),
      h('button', { type: 'button', class: 'secondario', onclick: async () => { if (await confermaEliminazione('Azzero il volo in corso? Si perdono gli orari registrati.', 'Sei sicuro?', 'Azzera')) { inVolo = VOLO_VUOTO(); tieniVolo(); disegnaPiano(); } } }, 'Azzera il volo')] : null,
  ];
}

// In volo: il piano si sceglie dallo stesso elenco (un menu nativo non può mostrare la mappetta).
async function cambiaPianoInVolo(id) {
  if (id === piano.id) return disegnaPiano(); // è già quello aperto: il volo in corso resta
  if (inVolo.partenza != null && !(await confermaEliminazione('Cambiando piano si azzera il volo in corso. Continuo?', 'Sei sicuro?', 'Cambia piano', false))) return disegnaPiano();
  apriPiano(id);
}
function sceltaPianoInVolo() {
  const lista = pianiVista() || [], scelto = lista.find((p) => p.id === piano.id);
  const nome = scelto ? scelto.titolo : piano.titolo ? `${piano.titolo} (non fissato)` : 'scegli un piano';
  return elencoPiani([mappetta(scelto), `Piano di volo: ${nome}`], lista.map((p) => rigaPiano(p, cambiaPianoInVolo)));
}

const MODI = [['prepara', 'Preparazione', MAPPA], ['volo', 'In volo', AEREO]];
function disegnaPiano() {
  $('s-piano').replaceChildren(barraAnnulla(),
    h('div', { class: 'scelta modi' }, MODI.map(([m, et, ico]) => h('button', { type: 'button', 'aria-pressed': String(modoPiano === m), onclick: () => { modoPiano = m; listaAperta = false; disegnaPiano(); } }, icona(ico), et))),
    modoPiano === 'prepara' ? disegnaPrepara() : disegnaInVolo());
  if (modoPiano === 'prepara') aggiornaTotali();
  disegnaTenda(); testaVista(); // se una cartina è aperta, il suo timer e il prossimo punto seguono il volo
}
