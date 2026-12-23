// Scheda Piano: il cosciale (dal modello cartaceo), i piani salvati su Notion, il piano di volo in PDF e la guida durante il volo
// con timer e frasi per la radio. Il piano aperto e il volo in corso restano sul telefono: in volo non serve la rete.
let piani = carica('piani', null); // i piani salvati (elenco)
let piano = carica('piano', null) || pianoVuoto();
let modoPiano = 'prepara'; // 'prepara' o 'volo'
const VOLO_VUOTO = () => ({ partenza: null, ato: [], fine: null, restante: null, ultimo: null, storia: [] });
let inVolo = { ...VOLO_VUOTO(), ...carica('inVolo', {}) };
let totaliEl = null, timerEl = null, avvisato = null;

function pianoVuoto() {
  const aer = { icao: '', ubic: '', elev: '', circuito: '', piste: '' }, s = typeof vista === 'function' ? vista() : null;
  return { id: nuovoId(), titolo: '', aereo: '', data: giornoLocale(new Date()), da: 'LILY', a: 'LILY', ias: CROCIERA_KT, consumo: CONSUMO_LH, carburante: 0, minutiAlternato: 0, persone: 1,
    pilota: carica('pilota', '') || (s && s.pilota) || '', colore: '', oraPartenza: '', meteo: '', qnh: '', dec: '', mappa: '', com: [{ nome: 'Milano Informazioni', freq: '' }], nav: [],
    arrivo: { ...aer }, alt1: { ...aer }, alt2: { ...aer }, tratte: [], note: '' };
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
  if (!id) { piano = pianoVuoto(); tieni(); return disegnaPiano(); }
  try {
    const r = await api('piano', { id });
    if (!r.ok) return mostraErrore('Non riesco ad aprire il piano: ' + r.errore, true);
    piano = { ...pianoVuoto(), ...r.piano, id };
    tieni(); disegnaPiano();
  } catch (err) { mostraErrore('Per aprire un piano salvato serve la rete: quello che hai già aperto resta qui.', true); }
}

// ---- campi del cosciale (legati a `piano`, si salvano sul telefono mentre scrivi)
const percorso = (o, chiave) => chiave.split('.').reduce((x, k) => x[k], o);
function imposta(chiave, valore) { const k = chiave.split('.'), ultimo = k.pop(); (k.length ? percorso(piano, k.join('.')) : piano)[ultimo] = valore; tieni(); }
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
    righe.map((r, i) => h('div', { class: 'tab-riga' },
      h('input', { value: r.nome, 'aria-label': `${titolo} ${i + 1}, nome`, oninput: (e) => { r.nome = e.target.value; tieni(); } }),
      h('input', { value: r.freq, inputmode: 'decimal', 'aria-label': `${titolo} ${i + 1}, frequenza`, oninput: (e) => { r.freq = e.target.value.replace(',', '.'); tieni(); } }),
      h('button', { type: 'button', class: 'icona-tasto piccolo cestino', 'aria-label': `Togli ${r.nome || titolo + ' ' + (i + 1)}`, onclick: () => { righe.splice(i, 1); tieni(); disegnaPiano(); } }, icona(CESTINO)))),
    h('button', { type: 'button', class: 'secondario', onclick: () => { righe.push({ nome: nomeNuovo, freq: '' }); tieni(); disegnaPiano(); } }, icona(PIU), `Aggiungi a ${titolo}`));
}

function campiAeroporto(titolo, chiave) {
  return h('details', {}, h('summary', {}, titolo), h('div', { class: 'campi griglia' }, campo('Codice', `${chiave}.icao`), campo('Ubicazione', `${chiave}.ubic`), campo('Elevazione', `${chiave}.elev`),
    campo('Circuito', `${chiave}.circuito`), campo('Piste e lunghezza', `${chiave}.piste`)));
}

function rigaTratta(t, i) {
  const et = (ico, testo) => h('span', { class: 'et' }, ico ? icona(ico) : null, testo);
  const num = (k, ico, testo, ph = '') => h('label', {}, et(ico, testo), h('input', { value: t[k] ?? '', inputmode: 'decimal', placeholder: ph, oninput: (e) => { t[k] = e.target.value.replace(',', '.'); tieni(); aggiornaTotali(); } }));
  return h('div', { class: 'tratta' }, h('div', { class: 'freccia-tratta', 'aria-hidden': 'true' }),
    h('div', {},
      h('div', { class: 'campi' }, h('label', {}, `Punto ${i + 1}`, h('input', { value: t.punto, oninput: (e) => { t.punto = e.target.value; tieni(); } })),
        h('button', { type: 'button', class: 'icona-tasto piccolo cestino', style: 'align-self:end', 'aria-label': `Togli ${t.punto || 'il punto ' + (i + 1)}`, onclick: () => { piano.tratte.splice(i, 1); tieni(); disegnaPiano(); } }, icona(CESTINO))),
      h('div', { class: 'campi quattro' }, num('quota', QUOTA, 'Quota ft'), num('rm', BUSSOLA, 'RM'), num('dist', VELOCITA, 'Miglia'), num('tempo', OROLOGIO, 'Minuti', String(tempoTratta(t, piano.ias)))),
      h('label', {}, 'Nota su questo punto', h('input', { value: t.nota ?? '', maxlength: 200, oninput: (e) => { t.nota = e.target.value; tieni(); } }))));
}

function aggiornaTotali() {
  if (!totaliEl) return;
  const t = totaliPiano(piano);
  totaliEl.replaceChildren(
    h('p', { class: 'meta' }, `Distanza ${virgola(t.dist)} miglia, tempo ${oreMinuti(Math.round(t.minuti))}.`),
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
async function scaricaPdf() { // il piano ENAV si scrive sopra il modulo: se il file del modulo non c'è (offline e non ancora scaricato) lo dico
  try {
    const r = await fetch('modello-fpl.pdf');
    if (!r.ok) throw new Error('modello-fpl.pdf non trovato');
    scaricaFile(pdfPiano(piano, new Uint8Array(await r.arrayBuffer()), tipoAereo(piano.aereo)), `${nomeFile(piano.titolo)}-ENAV.pdf`);
  } catch (e) { mostraErrore('Non riesco a preparare il piano di volo ENAV: ' + e.message, true); }
}
const scaricaCosciale = () => scaricaFile(pdfCosciale(piano, tipoAereo(piano.aereo)), `${nomeFile(piano.titolo)}-cosciale.pdf`);

function fissaPiano() {
  if (!piano.titolo.trim()) return mostraErrore('Scrivi un titolo per il piano.', true);
  chiudiErrore();
  accoda('salvaPiano', { id: piano.id, piano: { ...piano, titolo: piano.titolo.trim() } }, `piano «${piano.titolo.trim()}» fissato`);
}

async function eliminaPiano(p = piano) {
  if (!(await confermaEliminazione(`Elimino il piano «${p.titolo}»? Si recupera dal cestino di Notion.`))) return;
  accoda('eliminaPiano', { id: p.id }, `piano «${p.titolo}» eliminato`);
  if (p.id === piano.id) { piano = pianoVuoto(); inVolo = VOLO_VUOTO(); tieniVolo(); tieni(); }
  disegnaPiano();
}

// SkyVector: il percorso che hai salvato, altrimenti la carta centrata sul campo di partenza.
const urlMappa = () => (/^https?:\/\//.test(piano.mappa) ? piano.mappa : `https://skyvector.com/?ll=${piano.da === 'LILN' ? '45.741,8.890' : '45.808,9.090'}&zoom=3`);

function disegnaPrepara() {
  const salvati = pianiVista();
  if (!piano.pilota) { const s = vista(); if (s && s.pilota) { piano.pilota = s.pilota; tieni(); } }
  totaliEl = h('div', {});
  return [
    pianiSalvati(),
    campo('Titolo', 'titolo', { maxlength: 200, placeholder: 'Como, Pusiano, Como' }),
    gruppo('Per il piano di volo ENAV', 'Questi campi riempiono il piano di volo in PDF.',
      sceltaAereo(),
      h('div', { class: 'campi' }, campo('Data', 'data', { type: 'date' }), campo('Colore dell\'aereo', 'colore')),
      h('div', { class: 'campi' }, campo('Da (ICAO)', 'da'), campo('A (ICAO)', 'a')),
      h('div', { class: 'campi' }, campo('Velocità IAS (kt)', 'ias', { inputmode: 'decimal' }), campo('Comandante', 'pilota'))),
    gruppo('Si scrive la mattina del volo', 'Li compili poco prima di partire.',
      h('div', { class: 'campi' }, campo('Partenza (UTC)', 'oraPartenza', { placeholder: '0830', inputmode: 'numeric' }), campo('Persone a bordo', 'persone', { inputmode: 'numeric' })),
      h('div', { class: 'campi' }, campo('Carburante a bordo (L)', 'carburante', { inputmode: 'decimal' }), campo('QNH', 'qnh', { inputmode: 'decimal' })),
      campo('Meteo', 'meteo')),
    gruppo('Radio e conti dell\'app', 'Non finiscono sui fogli: servono per i calcoli e per le frasi alla radio.',
      h('div', { class: 'campi' }, campo('Consumo (L/h)', 'consumo', { inputmode: 'decimal' }), campo('Minuti all\'alternato', 'minutiAlternato', { inputmode: 'decimal' })),
      tabellaCoppie('COM', 'com', 'Milano Informazioni')),
    gruppo('Tratte', 'Punto e quota servono al piano ENAV, il resto serve al cosciale. Nei minuti scrivi 7,5 per 7 minuti e 30 secondi.',
      piano.tratte.map(rigaTratta),
      h('button', { type: 'button', class: 'secondario', onclick: () => { piano.tratte.push({ punto: '', quota: piano.tratte.at(-1)?.quota ?? '', rm: '', dist: '', tempo: '', nota: '' }); tieni(); disegnaPiano(); } }, icona(PIU), 'Aggiungi un punto'),
      totaliEl),
    gruppo('Per il cosciale', 'Questi campi riempiono il cosciale da stampare. Il codice dell\'aeroporto serve anche al piano ENAV.',
      tabellaCoppie('NAV', 'nav', ''),
      campo('Declinazione (DEC)', 'dec', { inputmode: 'decimal' }),
      campiAeroporto('Aeroporto di arrivo', 'arrivo'), campiAeroporto('Primo alternato', 'alt1'), campiAeroporto('Secondo alternato', 'alt2'),
      h('a', { class: 'link', href: urlMappa(), target: '_blank', rel: 'noopener', style: 'margin-top:12px' }, icona(MAPPA), 'Apri la mappa su SkyVector'),
      h('label', {}, 'Link del percorso su SkyVector (facoltativo)', h('input', { value: piano.mappa, inputmode: 'url', autocapitalize: 'none', oninput: (e) => { piano.mappa = e.target.value.trim(); tieni(); } })),
      h('label', {}, 'Note', h('textarea', { rows: 2, maxlength: 2000, oninput: (e) => { piano.note = e.target.value; tieni(); adattaNota(e.target); } }, piano.note))),
    h('button', { type: 'button', class: 'grande conferma', onclick: fissaPiano }, icona(SPUNTA), 'Fissa il piano'),
    h('div', { class: 'campi' }, h('button', { type: 'button', class: 'secondario', onclick: scaricaPdf }, 'Piano di volo ENAV (PDF)'), h('button', { type: 'button', class: 'secondario', onclick: scaricaCosciale }, 'Cosciale (PDF)')),
    (salvati || []).some((p) => p.id === piano.id) ? h('button', { type: 'button', class: 'secondario elimina', onclick: () => eliminaPiano() }, icona(CESTINO), 'Elimina il piano') : null];
}

// ---- in volo: un tocco per ogni punto, il timer della tratta e le frasi per la radio
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${due(s / 60)}:${due(s % 60)}`; };
const oraDa = (ms) => new Date(ms).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

function avviaTimer(minuti) { inVolo.fine = Date.now() + minuti * 60000; inVolo.restante = null; tieniVolo(); }
function aggiornaTimer() {
  if (!timerEl) return;
  const ms = inVolo.fine ? inVolo.fine - Date.now() : inVolo.restante;
  timerEl.textContent = ms == null ? '--:--' : mmss(ms);
  timerEl.dataset.scaduto = String(ms != null && ms <= 0);
  if (inVolo.fine && ms <= 0 && avvisato !== inVolo.fine) { avvisato = inVolo.fine; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } // nessun suono, solo una vibrazione
}
setInterval(() => { if (scheda === 'piano' && modoPiano === 'volo') aggiornaTimer(); }, 1000);

const passaggio = (i) => { inVolo = passaggioVolo(inVolo, piano, i, Date.now()); tieniVolo(); disegnaPiano(); };
const annullaPassato = () => { inVolo = annullaPassaggio(inVolo); tieniVolo(); disegnaPiano(); };
function fermaORiavvia() {
  if (inVolo.fine) { inVolo.restante = inVolo.fine - Date.now(); inVolo.fine = null; } else if (inVolo.restante != null) { inVolo.fine = Date.now() + inVolo.restante; inVolo.restante = null; }
  tieniVolo(); disegnaPiano();
}
const aggiungiTempo = (ms) => { inVolo.fine ? (inVolo.fine += ms) : (inVolo.restante = (inVolo.restante ?? 0) + ms); tieniVolo(); aggiornaTimer(); };

function disegnaInVolo() {
  const partito = inVolo.partenza != null, orari = partito ? orariPiano(piano, inVolo.partenza, inVolo.ato) : [];
  const prossimo = piano.tratte.findIndex((t, i) => inVolo.ato[i] == null), finito = partito && prossimo === -1;
  const st = !partito || finito ? '' : inVolo.fine ? 'corre' : 'fermo';
  const nomeStato = { '': partito ? 'Tutti i punti passati' : 'In attesa del PIN', corre: 'In corso', fermo: 'Fermo' }[st];
  timerEl = h('div', { class: 'timer-volo', 'aria-live': 'off' }, '--:--');
  const biglietto = (t) => h('div', { class: 'nota-box ticket' }, h('span', {}, h('strong', { class: 'lingua' }, icona(BANDIERA_IT), 'IT '), t.it), h('span', {}, h('strong', {}, 'EN '), t.en));
  const tk = partito && inVolo.ultimo != null ? ticketPunto(piano, inVolo.ultimo, piano.tratte[inVolo.ultimo + 1] ? tempoTratta(piano.tratte[inVolo.ultimo + 1], piano.ias) : 0) : null;
  const els = [
    sceltaPianoInVolo(),
    !piano.tratte.length ? h('p', { class: 'tenue' }, 'Scegli un piano salvato, oppure aggiungi i punti nella scheda Preparazione.') : null,
    h('a', { class: 'link', href: urlMappa(), target: '_blank', rel: 'noopener', style: 'margin:10px 0' }, icona(MAPPA), 'Apri la mappa su SkyVector'),
    h('div', { class: 'com-nav' }, [['COM', piano.com], ['NAV', piano.nav]].map(([titolo, voci]) => h('div', {}, h('h3', {}, titolo),
      (voci || []).filter((v) => v.nome || v.freq).map((v) => h('div', { class: 'radio-riga' }, h('span', {}, v.nome), h('strong', {}, v.freq))), (voci || []).some((v) => v.nome || v.freq) ? null : h('span', { class: 'tenue' }, '-')))),
    h('div', { class: 'timer-card', 'data-st': st },
      h('div', { class: 'stato-timer', role: 'status' }, st === 'corre' ? icona(PLAY) : st === 'fermo' ? icona(PAUSA) : null, nomeStato),
      timerEl,
      partito && !finito ? [h('p', { class: 'prossimo' }, 'Prossimo punto: ', h('strong', {}, piano.tratte[prossimo].punto || prossimo + 1)),
        h('div', { class: 'scelta' },
          h('button', { type: 'button', onclick: fermaORiavvia }, inVolo.fine ? [icona(PAUSA), 'Stop'] : [icona(PLAY), 'Riavvia']),
          h('button', { type: 'button', onclick: () => aggiungiTempo(30000) }, '+30 s'), h('button', { type: 'button', onclick: () => aggiungiTempo(60000) }, '+1 min'))] : null,
      !partito ? h('button', { type: 'button', class: 'grande conferma', onclick: () => { inVolo = { ...VOLO_VUOTO(), partenza: Date.now() }; if (piano.tratte[0]) avviaTimer(tempoTratta(piano.tratte[0], piano.ias)); tieniVolo(); disegnaPiano(); } }, 'Sei sul PIN: parte il conto') : null),
    h('h2', {}, 'Punti'),
    piano.tratte.map((t, i) => {
      const passato = partito && inVolo.ato[i] != null;
      return h('div', { class: 'riga' },
        h('div', { class: 'testo' }, h('div', { class: 'titolo' }, `${i + 1}. ${t.punto}`),
          h('div', { class: 'meta' }, `${t.quota} ft, RM ${t.rm || '-'}, ${t.dist || '-'} miglia, ${minSec(tempoTratta(t, piano.ias))}`),
          partito ? h('div', { class: 'meta' }, `ETO ${oraDa(orari[i].eto)}, R ETO ${oraDa(orari[i].reto)}${passato ? ', ATO ' + oraDa(inVolo.ato[i]) : ''}`) : null,
          t.nota ? h('div', { class: 'meta' }, t.nota) : null),
        passato ? [h('span', { class: 'pillola verde' }, 'Passato'),
          inVolo.ultimo === i ? h('button', { type: 'button', class: 'icona-tasto annulla-passa', 'aria-label': `Annulla il passaggio su ${t.punto}`, onclick: annullaPassato }, icona(INDIETRO)) : null]
          : h('button', { type: 'button', class: 'passa' + (partito ? ' conferma' : ''), disabled: !partito, 'aria-label': partito ? `Sto passando ${t.punto}` : `Sto passando ${t.punto}, disponibile dopo il PIN`, onclick: () => passaggio(i) }, partito ? 'Sto passando' : '-'));
    }),
    h('h2', {}, 'Alla radio'),
    biglietto(ticketPartenza(piano)), tk ? biglietto(tk) : null,
    partito ? h('button', { type: 'button', class: 'secondario', onclick: async () => { if (await confermaEliminazione('Azzero il volo in corso? Si perdono gli orari registrati.', 'Sei sicuro?', 'Azzera')) { inVolo = VOLO_VUOTO(); tieniVolo(); disegnaPiano(); } } }, 'Azzera il volo') : null,
  ];
  setTimeout(aggiornaTimer, 0);
  return els;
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
}
