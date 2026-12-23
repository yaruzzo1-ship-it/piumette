// Scheda Piuma: registrare il volo appena fatto, logbook (ultime 10 righe ed Excel) e grafici.
// Il modulo «Registra un volo» e quello della finestra di modifica sono lo stesso modulo (campiForm).
let logbook = carica('logbook', null); // l'ultima risposta di «logbook»
let registra = nuovoForm();
let modifica = null; // il modulo nella finestra
let logInModifica = null;
let segreteria = 'Como';
let foglio = ''; // la tendina aperta: 'log', 'grafici' o ''
const FOGLI = [['log', 'Logbook', 'Logbook, ultime 10 righe'], ['grafici', 'Grafici', 'Grafici di volo']];

const logbookVista = () => (logbook ? applicaLogbook(logbook, coda.voci.filter((v) => /Logbook$/.test(v.azione))).slice(0, 10) : null);
const num = (s) => (String(s).trim() === '' ? null : Number(String(s).replace(',', '.')));

async function aggiornaLogbook() {
  if (!config().url) return;
  try {
    const r = await api('logbook');
    if (r.ok) { logbook = r.logbook; salva('logbook', logbook); ridisegna(); }
  } catch (err) { /* senza rete restano le righe di prima */ }
}

function nuovoForm(r) {
  const ora = new Date();
  return r ? { aereo: r.aereo, da: r.da, a: r.a, data: giornoDi(r.quando), ora: r.partenza, fine: r.arrivo || (r.partenza ? oraDopo(r.partenza, r.minuti) : ''), fineAuto: false,
    decolli: String(r.decolli ?? 1), ammaraggi: String(r.ammaraggi ?? 1), decolliNotte: String(r.decolliNotte ?? 0), ammaraggiNotte: String(r.ammaraggiNotte ?? 0),
    tachOn: String(r.tachOn ?? ''), tachOff: String(r.tachOff ?? ''), carburante: String(r.carburante ?? ''), otov: String(r.otov ?? ''), ruolo: r.ruolo, istruttore: r.istruttore, nota: r.nota }
    : { aereo: '', da: AEROPORTI.Como, a: AEROPORTI.Como, data: giornoLocale(ora), ora: `${due(ora.getHours())}:${due(Math.floor(ora.getMinutes() / 5) * 5)}`, fine: '', fineAuto: false,
      decolli: '1', ammaraggi: '1', decolliNotte: '0', ammaraggiNotte: '0', tachOn: '', tachOff: '', carburante: '', otov: '', ruolo: 'PIC', istruttore: '', nota: '' };
}

// L'ora di fine che viene dal tachimetro, oppure '' se non si può calcolare.
function fineDaTach(f) {
  const on = num(f.tachOn), off = num(f.tachOff);
  if (!f.ora || on === null || off === null || !(off > on) || !tachValido(on) || !tachValido(off)) return '';
  const minuti = minutiDaTach(on, off);
  return minuti >= 1 && minuti <= 600 ? oraDopo(f.ora, minuti) : '';
}

// Il corpo dell'azione dal modulo, oppure {errore}.
function corpoDa(f, id) {
  const on = num(f.tachOn), off = num(f.tachOff), carburante = num(f.carburante), otov = num(f.otov);
  if (!f.aereo) return { errore: 'Scegli l\'aereo.' };
  if (!f.data || !f.ora || !f.fine) return { errore: 'Scrivi data, ora di inizio e ora di fine.' };
  const minuti = minutiTra(f.ora, f.fine);
  if (minuti < 1 || minuti > 600) return { errore: 'Controlla l\'ora di fine: il volo deve durare tra 1 minuto e 10 ore.' }; // lo stesso limite dello script
  if (f.ruolo === 'Duale' && !f.istruttore.trim()) return { errore: 'Scrivi il nome dell\'istruttore.' };
  const giri = Object.fromEntries(['decolli', 'ammaraggi', 'decolliNotte', 'ammaraggiNotte'].map((k) => [k, Number(f[k].trim() || 0)]));
  if (Object.values(giri).some((n) => !Number.isInteger(n) || n < 0 || n > 99)) return { errore: 'Decolli e ammaraggi sono numeri interi.' };
  if ([on, off, carburante, otov].some((n) => Number.isNaN(n))) return { errore: 'Tach, carburante e OTOV sono numeri.' };
  if ([on, off].some((n) => n !== null && !tachValido(n))) return { errore: 'Nel Tach dopo la virgola ci sono i minuti: da 00 a 59.' };
  if (on !== null && off !== null && off <= on) return { errore: 'Il Tach off deve essere più alto del Tach on.' };
  return { corpo: { id, quando: quandoDa(f.data, f.ora), arrivo: f.fine, aereo: f.aereo, da: f.da, a: f.a, ruolo: f.ruolo, istruttore: f.ruolo === 'Duale' ? f.istruttore.trim() : '',
    ...giri, tachOn: on, tachOff: off, carburante, otov, nota: f.nota.trim(), ...(datiAereo(f.aereo).tipo ? { modello: datiAereo(f.aereo).tipo } : {}) } }; // il tipo di aeromobile (EU FCL.050) è quello del database Aerei
}

// Minuti volati sotto le ore, e il messaggio per la segreteria: si aggiornano mentre scrivi.
function anteprima(f, pre) {
  const { corpo } = corpoDa(f, 'x');
  const el = document.getElementById(pre + 'anteprima');
  if (el) el.textContent = f.ora && f.fine ? `Minuti volati: ${minutiVolati(minutiTra(f.ora, f.fine))}` : 'Minuti volati: scrivi l\'ora di fine (o il Tach on e off).';
  const msg = document.getElementById(pre + 'messaggio');
  if (msg) msg.replaceChildren(...(corpo ? riquadroSegreteria(corpo) : [h('div', { class: 'meta' }, 'Compila aereo e ore per vedere cosa scrivere in segreteria.')]));
}

// In segreteria: partenza e arrivo impilati, a destra i due tachimetri, a destra ancora i minuti volati; le altre righe sopra e sotto.
function riquadroSegreteria(corpo) {
  const tach = (n) => (n === null ? '-' : virgola(n.toFixed(2)));
  const v = rigaDaCorpo(corpo), righe = messaggioSegreteria(corpo, segreteria).filter((r) => !/^(Partenza|Arrivo|Tachimetro):/.test(r));
  const dato = (etichetta, ...valore) => h('div', {}, h('div', { class: 'meta' }, etichetta), h('strong', {}, ...valore));
  return [...righe.slice(0, 3).map((r) => h('div', {}, r)),
    h('div', { class: 'segr' },
      h('div', {}, dato('Partenza', v.partenza, h('small', {}, ' ' + v.da)), dato('Arrivo', v.arrivo, h('small', {}, ' ' + v.a))),
      h('div', {}, dato('TACH ON', tach(v.tachOn)), dato('TACH OFF', tach(v.tachOff))),
      h('div', { class: 'minuti' }, dato('Minuti volati', minutiVolati(v.minuti)))),
    ...righe.slice(3).map((r) => h('div', {}, r))];
}

function campiForm(f, pre, rifai) {
  const scelta = (valori, chiave, etichetta = (x) => x, dopo = () => {}) => h('div', { class: chiave === 'aereo' ? 'scelta aerei' : 'scelta' }, valori.map((v) => h('button', { type: 'button', 'data-club': chiave === 'aereo' ? clubDiAereo(v) : false, 'aria-pressed': String(f[chiave] === v), onclick: () => { f[chiave] = v; dopo(v); rifai(); } }, etichetta(v))));
  // scelto un aereo, si parte e si arriva dal suo aeroclub
  const suAereo = (r) => { const c = clubDiAereo(r); if (c) { f.da = f.a = AEROPORTI[c]; if (pre === 'r-') segreteria = c; } }; // la segreteria è quella del suo aeroclub
  const campo = (id, testo, chiave, attrs, dopo = () => {}) => h('label', { for: pre + id }, testo, h('input', { id: pre + id, value: f[chiave], autocomplete: 'off', oninput: (e) => { f[chiave] = e.target.value; dopo(); anteprima(f, pre); }, ...attrs }));
  // l'ora di fine si compila dal tachimetro; scritta a mano resta finché il tachimetro non ne dà un'altra
  const daTach = () => {
    const fine = fineDaTach(f);
    if (!fine && !f.fineAuto) return;
    f.fine = fine; f.fineAuto = !!fine;
    const el = document.getElementById(pre + 'fine');
    if (el) el.value = fine;
  };
  const conteggio = (id, testo, chiave) => campo(id, testo, chiave, { inputmode: 'numeric' });
  const nomi = [...new Set((logbook || []).map((r) => r.istruttore).filter(Boolean))];
  const codici = Object.values(AEROPORTI), nomeAeroporto = (c) => Object.keys(AEROPORTI).find((k) => AEROPORTI[k] === c);
  return [
    h('span', { class: 'etichetta' }, 'Aereo'), scelta(aereiInApp(), 'aereo', (x) => x, suAereo),
    h('div', { class: 'campi' }, h('div', {}, h('span', { class: 'etichetta' }, 'Da'), scelta(codici, 'da', nomeAeroporto)), h('div', {}, h('span', { class: 'etichetta' }, 'A'), scelta(codici, 'a', nomeAeroporto))),
    campo('data', 'Data', 'data', { type: 'date' }),
    h('div', { class: 'campi' }, campo('ora', 'Ora di inizio', 'ora', { type: 'time' }, () => { if (f.fineAuto || !f.fine) daTach(); }), campo('fine', 'Ora di fine', 'fine', { type: 'time' }, () => { f.fineAuto = false; })),
    h('p', { class: 'meta', id: pre + 'anteprima', 'aria-live': 'polite' }),
    h('span', { class: 'etichetta' }, 'Ruolo'), scelta(['PIC', 'Duale'], 'ruolo', (r) => (r === 'PIC' ? [icona(OMINO), 'PIC'] : [icona(OMINO), icona(OMINO), 'Duale'])),
    f.ruolo === 'Duale' ? [campo('istr', 'Istruttore', 'istruttore', { list: pre + 'istruttori' }), h('datalist', { id: pre + 'istruttori' }, nomi.map((n) => h('option', { value: n })))] : null,
    h('div', { class: 'campi' }, conteggio('deco', 'Decolli di giorno', 'decolli'), conteggio('amm', 'Ammaraggi di giorno', 'ammaraggi')),
    h('div', { class: 'campi' }, conteggio('deco-n', 'Decolli di notte', 'decolliNotte'), conteggio('amm-n', 'Ammaraggi di notte', 'ammaraggiNotte')),
    h('label', { for: pre + 'nota' }, 'Note', h('textarea', { id: pre + 'nota', rows: 2, maxlength: 500, oninput: (e) => { f.nota = e.target.value; adattaNota(e.target); } }, f.nota)),
    h('h3', { class: 'per-segreteria' }, 'Per la segreteria'),
    h('p', { class: 'meta' }, 'Facoltativi, non vanno nell\'Excel. Nel Tach dopo la virgola sono minuti (123,45 = 123 ore e 45). Con Tach on e Tach off l\'ora di fine si compila da sola.'),
    h('div', { class: 'campi' }, campo('on', 'Tach on', 'tachOn', { inputmode: 'decimal', placeholder: '123,45' }, daTach), campo('off', 'Tach off', 'tachOff', { inputmode: 'decimal', placeholder: '124,30' }, daTach)),
    h('div', { class: 'campi' }, campo('carb', 'Carburante a bordo (L)', 'carburante', { inputmode: 'decimal' }), campo('otov', 'OTOV', 'otov', { inputmode: 'decimal' })),
  ];
}

function rigaLogbook(r) {
  const nome = `${giornoIt(r.quando)} ${r.aereo}`;
  return h('div', { class: 'riga' },
    h('div', { class: 'testo' }, h('div', { class: 'titolo' }, nome),
      h('div', { class: 'meta' }, `da ${r.da} a ${r.a}, ${oreMinuti(r.minuti)}, ${r.ruolo === 'Duale' ? 'duale con ' + r.istruttore : 'comandante'}`)),
    bottoniRiga(nome, () => apriLog(r), () => eliminaLog(r)));
}

// Il tuo Excel delle ore di volo, con in fondo i voli che gli mancano: lo compila lo script partendo dal file che hai messo su Notion.
async function esportaExcel() {
  const fallito = (testo) => { $('foglio').close(); mostraErrore(testo, true); }; // l'errore sta nella pagina, sotto il foglio
  const inCoda = () => coda.voci.some((v) => /Logbook$/.test(v.azione));
  try {
    if (inCoda()) await invia(true); // il volo appena segnato deve entrare nel file: parte subito
    if (inCoda()) return fallito('Un volo del logbook non è ancora salvato: riprova tra poco.');
    const r = await api('excel');
    if (!r.ok) return fallito('Excel non pronto: ' + r.errore);
    const bytes = Uint8Array.from(atob(r.file), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = h('a', { href: url, download: r.nome });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (err) { fallito('Per l\'Excel serve la rete: riprova quando sei collegato.'); }
}

function salvaRegistrazione() {
  const { corpo, errore: e } = corpoDa(registra, nuovoId());
  if (e) return mostraErrore(e, true);
  chiudiErrore();
  accoda('nuovoLogbook', corpo, `volo registrato sul logbook (${corpo.aereo})`, nuovoId()); // Piuma scrive solo sul Logbook; i voli in programma si spuntano dalla scheda Volo
  registra = nuovoForm();
  disegnaPiuma();
  window.scrollTo(0, 0);
}

// Logbook e grafici: ognuno nel suo blocco, dentro un foglio che sale dal basso (come le tendine di Pesetto).
function corpoLogbook() {
  const righe = logbookVista();
  return [righe ? (righe.length ? righe.map(rigaLogbook) : h('p', { class: 'tenue' }, 'Il logbook è vuoto.')) : h('p', { class: 'tenue' }, config().url ? 'Carico il logbook…' : 'Collega lo script nelle impostazioni.'),
    h('button', { type: 'button', class: 'secondario', onclick: esportaExcel }, 'Esporta Excel')];
}
function disegnaFoglio() {
  if (!foglio) return;
  $('fg-titolo').textContent = FOGLI.find(([id]) => id === foglio)[2];
  $('fg-corpo').replaceChildren(barraAnnulla(), h('div', { class: 'blocco' }, foglio === 'log' ? corpoLogbook() : disegnaGraficiPiuma()));
}
function apriFoglio(id) {
  foglio = id;
  disegnaPiuma();
  apriFinestra($('foglio'));
  if (id === 'grafici') aggiornaGrafici();
}

function disegnaPiuma() {
  const s = vista();
  $('s-piuma').replaceChildren(
    barraAnnulla(),
    h('div', { class: 'tendine' }, FOGLI.map(([id, nome]) => h('button', { type: 'button', 'data-foglio': id, 'aria-haspopup': 'dialog', 'aria-expanded': String(foglio === id), onclick: () => apriFoglio(id) }, nome, icona(SU)))),
    h('h2', {}, 'Registra un volo'),
    campiForm(registra, 'r-', disegnaPiuma),
    h('div', { class: 'riquadro viola' }, h('h2', {}, 'In segreteria'),
      h('div', { class: 'scelta' }, LUOGHI.map((club) => h('button', { type: 'button', 'aria-pressed': String(club === segreteria), onclick: () => { segreteria = club; disegnaPiuma(); } }, club))),
      h('div', { class: 'messaggio', id: 'r-messaggio' })),
    h('button', { type: 'button', class: 'grande conferma', onclick: salvaRegistrazione }, icona(SPUNTA), 'Segna sul logbook'));
  anteprima(registra, 'r-');
  disegnaFoglio();
}

// Grafici: le immagini che l'automazione su GitHub tiene aggiornate in Notion (gli indirizzi durano un'ora: si chiedono quando si apre la tendina).
let grafici = null;
async function aggiornaGrafici() {
  if (!config().url) return;
  try { const r = await api('grafici'); grafici = r.ok ? r : { errore: r.errore }; ridisegna(); } catch (err) { /* senza rete restano quelli di prima */ }
}
function disegnaGraficiPiuma() {
  if (!grafici) return h('p', { class: 'tenue' }, config().url ? 'Carico i grafici…' : 'Collega lo script nelle impostazioni.');
  if (grafici.errore) return h('p', { class: 'tenue' }, 'I grafici non sono ancora pronti: ' + grafici.errore);
  return [grafici.gruppi.map((g) => [h('h2', {}, g.titolo),
    g.immagini.map((i) => h('figure', { class: 'grafico' }, h('img', { src: i.url, alt: i.didascalia, loading: 'lazy' }), h('figcaption', { class: 'meta' }, i.didascalia)))]), h('p', { class: 'meta' }, grafici.aggiornati)]; // quando sono stati aggiornati, in fondo
}

// ---- modifica di una riga del logbook
function rifaiModifica() {
  $('l-form').replaceChildren(...campiForm(modifica, 'm-', rifaiModifica));
  anteprima(modifica, 'm-');
}
function apriLog(r) {
  logInModifica = r; modifica = nuovoForm(r);
  errore('l-errore', '');
  rifaiModifica();
  apriFinestra($('f-log'));
}
async function salvaLog() {
  const { corpo, errore: e } = corpoDa(modifica, logInModifica.id);
  if (e) return errore('l-errore', e);
  if (!(await confermaEliminazione(`Salvo le modifiche alla riga «${giornoIt(logInModifica.quando)} ${logInModifica.aereo}» del logbook?`, 'Sei sicuro?', 'Salva', false))) return;
  accoda('modificaLogbook', corpo, `riga del logbook (${corpo.aereo}) modificata`);
  $('f-log').close();
}
async function eliminaLog(r) {
  const nome = `${giornoIt(r.quando)} ${r.aereo}`;
  if (!(await confermaEliminazione(`Elimino la riga «${nome}» dal logbook? Si recupera dal cestino di Notion.`))) return;
  accoda('eliminaLogbook', { id: r.id }, `riga del logbook «${nome}» eliminata`);
  $('f-log').close();
}

function iniziaPiuma() {
  $('fg-chiudi').onclick = () => $('foglio').close();
  $('foglio').onclose = () => { foglio = ''; disegnaPiuma(); };
  $('l-annulla').onclick = () => $('f-log').close();
  $('l-salva').onclick = salvaLog;
  $('l-elimina').onclick = () => eliminaLog(logInModifica);
}
