// Scheda Piuma: registrare il volo appena fatto, logbook (ultime 10 righe e CSV) e grafici.
// Il modulo «Registra un volo» e quello della finestra di modifica sono lo stesso modulo (campiForm).
let logbook = carica('logbook', null); // l'ultima risposta di «logbook»
let registra = nuovoForm();
let modifica = null; // il modulo nella finestra
let logInModifica = null;
let segreteria = 'Como';
let tendinaLog = false, tendinaGrafici = false;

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
  return r ? { aereo: r.aereo, da: r.da, a: r.a, data: giornoDi(r.quando), ora: r.partenza, tachOn: String(r.tachOn ?? ''), tachOff: String(r.tachOff ?? ''),
    carburante: String(r.carburante ?? ''), otov: String(r.otov ?? ''), ruolo: r.ruolo, istruttore: r.istruttore, nota: r.nota }
    : { aereo: '', da: AEROPORTI.Como, a: AEROPORTI.Como, data: giornoLocale(ora), ora: `${due(ora.getHours())}:${due(Math.floor(ora.getMinutes() / 5) * 5)}`,
      tachOn: '', tachOff: '', carburante: '', otov: '', ruolo: 'PIC', istruttore: '', nota: '' };
}

// Il corpo dell'azione dal modulo, oppure {errore}.
function corpoDa(f, id) {
  const on = num(f.tachOn), off = num(f.tachOff);
  if (!f.aereo) return { errore: 'Scegli l\'aereo.' };
  if (!f.data || !f.ora) return { errore: 'Scrivi data e ora di inizio.' };
  if (on === null || off === null || Number.isNaN(on) || Number.isNaN(off)) return { errore: 'Scrivi il tachimetro prima e dopo.' };
  if (minutiDaTach(on, off) < 1) return { errore: 'Il tachimetro dopo deve essere più alto di quello prima.' };
  if (minutiDaTach(on, off) > 600) return { errore: 'Più di 10 ore di volo: controlla il tachimetro.' }; // lo stesso limite dello script
  if (f.ruolo === 'Duale' && !f.istruttore.trim()) return { errore: 'Scrivi il nome dell\'istruttore.' };
  const carburante = num(f.carburante), otov = num(f.otov);
  if ([carburante, otov].some((n) => Number.isNaN(n))) return { errore: 'Carburante e OTOV sono numeri.' };
  return { corpo: { id, quando: quandoDa(f.data, f.ora), aereo: f.aereo, da: f.da, a: f.a, ruolo: f.ruolo, istruttore: f.ruolo === 'Duale' ? f.istruttore.trim() : '',
    tachOn: on, tachOff: off, carburante, otov, nota: f.nota.trim(), ...(datiAereo(f.aereo).tipo ? { modello: datiAereo(f.aereo).tipo } : {}) } }; // il tipo di aeromobile (EU FCL.050) è quello del database Aerei
}

// Minuti e ora di fine sotto al tachimetro, e il messaggio per la segreteria: si aggiornano mentre scrivi.
function anteprima(f, pre) {
  const { corpo } = corpoDa(f, 'x');
  const el = document.getElementById(pre + 'anteprima');
  if (el) el.textContent = corpo ? `Minuti volati: ${minutiVolati(rigaDaCorpo(corpo).minuti)}, fine alle ${rigaDaCorpo(corpo).arrivo}` : 'Minuti volati: scrivi il tachimetro prima e dopo.';
  const msg = document.getElementById(pre + 'messaggio');
  if (msg) msg.replaceChildren(...(corpo ? riquadroSegreteria(corpo) : [h('div', { class: 'meta' }, 'Compila aereo e tachimetro per vedere cosa scrivere in segreteria.')]));
}

// In segreteria: partenza e arrivo impilati, a destra i due tachimetri, a destra ancora i minuti volati; le altre righe sopra e sotto.
function riquadroSegreteria(corpo) {
  const v = rigaDaCorpo(corpo), righe = messaggioSegreteria(corpo, segreteria).filter((r) => !/^(Partenza|Arrivo|Tachimetro):/.test(r));
  const dato = (etichetta, ...valore) => h('div', {}, h('div', { class: 'meta' }, etichetta), h('strong', {}, ...valore));
  return [...righe.slice(0, 3).map((r) => h('div', {}, r)),
    h('div', { class: 'segr' },
      h('div', {}, dato('Partenza', v.partenza, h('small', {}, ' ' + v.da)), dato('Arrivo', v.arrivo, h('small', {}, ' ' + v.a))),
      h('div', {}, dato('TACH ON', virgola(v.tachOn.toFixed(2))), dato('TACH OFF', virgola(v.tachOff.toFixed(2)))),
      h('div', { class: 'minuti' }, dato('Minuti volati', minutiVolati(v.minuti)))),
    ...righe.slice(3).map((r) => h('div', {}, r))];
}

function campiForm(f, pre, rifai) {
  const scelta = (valori, chiave, etichetta = (x) => x, dopo = () => {}) => h('div', { class: chiave === 'aereo' ? 'scelta aerei' : 'scelta' }, valori.map((v) => h('button', { type: 'button', 'data-club': chiave === 'aereo' ? clubDiAereo(v) : false, 'aria-pressed': String(f[chiave] === v), onclick: () => { f[chiave] = v; dopo(v); rifai(); } }, etichetta(v))));
  // scelto un aereo, si parte e si arriva dal suo aeroclub
  const suAereo = (r) => { const c = clubDiAereo(r); if (c) { f.da = f.a = AEROPORTI[c]; if (pre === 'r-') segreteria = c; } }; // la segreteria è quella del suo aeroclub
  const campo = (id, testo, chiave, attrs) => h('label', { for: pre + id }, testo, h('input', { id: pre + id, value: f[chiave], autocomplete: 'off', oninput: (e) => { f[chiave] = e.target.value; anteprima(f, pre); }, ...attrs }));
  const nomi = [...new Set((logbook || []).map((r) => r.istruttore).filter(Boolean))];
  const codici = Object.values(AEROPORTI), nomeAeroporto = (c) => Object.keys(AEROPORTI).find((k) => AEROPORTI[k] === c);
  return [
    h('span', { class: 'etichetta' }, 'Aereo'), scelta(aereiInApp(), 'aereo', (x) => x, suAereo),
    h('div', { class: 'campi' }, h('div', {}, h('span', { class: 'etichetta' }, 'Da'), scelta(codici, 'da', nomeAeroporto)), h('div', {}, h('span', { class: 'etichetta' }, 'A'), scelta(codici, 'a', nomeAeroporto))),
    h('div', { class: 'campi' }, campo('data', 'Data', 'data', { type: 'date' }), campo('ora', 'Ora di inizio', 'ora', { type: 'time' })),
    h('div', { class: 'campi' }, campo('on', 'Tachimetro prima', 'tachOn', { inputmode: 'decimal', placeholder: '123,45' }), campo('off', 'Tachimetro dopo', 'tachOff', { inputmode: 'decimal', placeholder: '123,70' })),
    h('p', { class: 'meta', id: pre + 'anteprima', 'aria-live': 'polite' }),
    h('div', { class: 'campi' }, campo('carb', 'Carburante a bordo (L)', 'carburante', { inputmode: 'decimal' }), campo('otov', 'OTOV', 'otov', { inputmode: 'decimal' })),
    h('span', { class: 'etichetta' }, 'Ruolo'), scelta(['PIC', 'Duale'], 'ruolo', (r) => (r === 'PIC' ? [icona(OMINO), 'PIC'] : [icona(OMINO), icona(OMINO), 'Duale'])),
    f.ruolo === 'Duale' ? [campo('istr', 'Istruttore', 'istruttore', { list: pre + 'istruttori' }), h('datalist', { id: pre + 'istruttori' }, nomi.map((n) => h('option', { value: n })))] : null,
    h('label', { for: pre + 'nota' }, 'Note', h('textarea', { id: pre + 'nota', rows: 2, maxlength: 500, oninput: (e) => { f.nota = e.target.value; adattaNota(e.target); } }, f.nota)),
  ];
}

function rigaLogbook(r) {
  const nome = `${giornoIt(r.quando)} ${r.aereo}`;
  return h('div', { class: 'riga' },
    h('div', { class: 'testo' }, h('div', { class: 'titolo' }, nome),
      h('div', { class: 'meta' }, `da ${r.da} a ${r.a}, ${oreMinuti(r.minuti)}, ${r.ruolo === 'Duale' ? 'duale con ' + r.istruttore : 'comandante'}`)),
    bottoniRiga(nome, () => apriLog(r), () => eliminaLog(r)));
}

async function esportaCsv() {
  try {
    const r = await api('logbook', { tutti: true });
    if (!r.ok) return mostraErrore('Non riesco a leggere il logbook: ' + r.errore, true);
    const url = URL.createObjectURL(new Blob(['\ufeff' + righeCsv(r.logbook, (vista() || {}).pilota || '')], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: 'Ore di Volo.csv' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (err) { mostraErrore('Il CSV ha bisogno della rete: riprova quando sei collegato.', true); }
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

function disegnaPiuma() {
  const s = vista();
  const righe = logbookVista();
  $('s-piuma').replaceChildren(
    barraAnnulla(),
    h('details', { open: tendinaLog, ontoggle: (e) => { tendinaLog = e.target.open; } }, h('summary', { class: 'tasto' }, 'Logbook, ultime 10 righe'),
      righe ? (righe.length ? righe.map(rigaLogbook) : h('p', { class: 'tenue' }, 'Il logbook è vuoto.')) : h('p', { class: 'tenue' }, config().url ? 'Carico il logbook…' : 'Collega lo script nelle impostazioni.'),
      h('button', { type: 'button', class: 'secondario', onclick: esportaCsv }, 'Esporta file CSV')),
    h('details', { open: tendinaGrafici, ontoggle: (e) => { tendinaGrafici = e.target.open; if (tendinaGrafici) aggiornaGrafici(); } }, h('summary', { class: 'tasto' }, 'Grafici di volo'), disegnaGraficiPiuma()),
    h('h2', {}, 'Registra un volo'),
    campiForm(registra, 'r-', disegnaPiuma),
    h('div', { class: 'riquadro viola' }, h('h2', {}, 'In segreteria'),
      h('div', { class: 'scelta' }, LUOGHI.map((club) => h('button', { type: 'button', 'aria-pressed': String(club === segreteria), onclick: () => { segreteria = club; disegnaPiuma(); } }, club))),
      h('div', { class: 'messaggio', id: 'r-messaggio' })),
    h('button', { type: 'button', class: 'grande conferma', onclick: salvaRegistrazione }, icona(SPUNTA), 'Segna sul logbook'));
  anteprima(registra, 'r-');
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
  $('l-annulla').onclick = () => $('f-log').close();
  $('l-salva').onclick = salvaLog;
  $('l-elimina').onclick = () => eliminaLog(logInModifica);
}
