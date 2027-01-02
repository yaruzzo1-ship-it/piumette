// Scheda Volo: scadenze per aeroclub, calendario, voli da organizzare e scadenze di volo.
// Ogni modifica passa da accoda() (30 secondi per annullare), come in Nodino e Allorino.
const FLIGHT_LOGGER = 'intent://app.flightlogger.net/a/acc/bookings/overview#Intent;scheme=https;package=com.microsoft.emmx;S.browser_fallback_url=https%3A%2F%2Fapp.flightlogger.net%2Fa%2Facc%2Fbookings%2Foverview;end';
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const SETTIMANA = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const SOGLIA_ROSSA = 7; // un documento o un volo mensile con meno di una settimana è rosso
const SOGLIA_DOCUMENTI = 60; // un documento è giallo fino a 60 giorni, poi neutro

let calMese = 0; // 0 = questo mese, 1 = il prossimo
let calGiorno = null;
let voloAperto = null; // il volo in modifica; null = nuovo volo
let scadenzaAperta = null;
let luogoScelto = 'Como';
let personeScelte = new Set();
let personeNuove = []; // scritte in «Chi viene» e non ancora su Notion: partono con il volo
let dcScelto = false;

const dataIt = (g, opzioni) => new Date(g + 'T12:00:00').toLocaleDateString('it-IT', opzioni);
const giornoLungo = (g) => dataIt(g, { weekday: 'long', day: 'numeric', month: 'long' });
const giornoMese = (g) => dataIt(g, { day: 'numeric', month: 'long' });
const giornoAnno = (g) => dataIt(g, { day: 'numeric', month: 'long', year: 'numeric' });
const oraDi = (q) => (q && q.length > 10 ? new Date(q).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '');
const quandoTesto = (q) => (q ? [giornoLungo(giornoDi(q)), oraDi(q)].filter(Boolean).join(', ') : 'Da programmare');
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Rosso se manca una settimana (o è scaduta), giallo altrimenti, neutro senza data.
const coloreScadenza = (p) => (p.urgenza === 'nessuna' ? 'neutra' : ['scaduta', 'oggi', 'presto'].includes(p.urgenza) ? 'rosso' : 'giallo');

function errore(id, testo) {
  $(id).textContent = testo;
  $(id).hidden = !testo;
}

// Una finestra «Sei sicuro?» con il pulsante rosso. Risponde true solo se si preme «Elimina».
function confermaEliminazione(testo, titolo = 'Sei sicuro?', bottone = 'Elimina', rosso = true) {
  return new Promise((risolvi) => {
    const d = $('f-conferma');
    $('c-testo').textContent = testo;
    $('c-titolo').textContent = titolo;
    $('c-si').textContent = bottone;
    $('c-si').className = rosso ? 'elimina' : 'conferma';
    d.returnValue = 'no';
    d.addEventListener('close', () => risolvi(d.returnValue === 'si'), { once: true });
    apriFinestra(d);
  });
}

// ---- parti della scheda
function barraAnnulla() {
  const ultima = coda.voci.at(-1);
  if (!ultima) return null;
  return h('div', { class: 'annulla-barra' }, h('span', {}, `Parte tra poco: ${ultima.descrizione}`),
    h('button', { type: 'button', onclick: () => annullaUltimo() }, 'Annulla modifica'));
}

// Una scadenza per aeroclub: rossa se manca una settimana, gialla altrimenti.
function scadenzeClub(s) {
  return h('div', { class: 'scadenze-club' }, LUOGHI.map((club) => {
    const r = regolaDelClub(s.regole, club);
    const entro = r ? r.volaEntro.slice(0, 10) : '';
    const p = pillolaScadenza(entro, s.oggi, SOGLIA_ROSSA);
    return h('div', { class: 'scadenza', 'data-colore': coloreScadenza(p) },
      h('div', { class: 'nome' }, club),
      h('div', { class: 'quando' }, maiuscola(p.testo)),
      h('p', {}, entro ? `Vola entro ${giornoMese(entro)}` : r ? 'Nessun volo registrato' : 'Manca la regola su Notion'));
  }));
}

const punto = (e) => h('span', { class: 'punto ' + e.tipo, 'data-club': e.club || false, 'data-ist': e.istruttore || false });
// Cosa significa ogni quadratino: tipo, club (colore), istruttore (bordo).
const VOCI_LEGENDA = [[{ tipo: 'volo', club: 'Como' }, 'Volo da Como'], [{ tipo: 'volo', club: 'Venegono' }, 'Volo da Venegono'],
  [{ tipo: 'volo', club: 'Como', istruttore: 'manuale' }, 'Con istruttore (DC)'], [{ tipo: 'volo', club: 'Como', istruttore: 'oltre' }, 'Oltre la scadenza'],
  [{ tipo: 'studio' }, 'Esame o scadenza di studio'], [{ tipo: 'evento' }, 'Altro evento']];
const nomeElemento = (e) => (e.tipo === 'volo' ? `Volo da ${e.club}${e.istruttore === 'manuale' ? ' con istruttore (DC)' : e.istruttore === 'oltre' ? ', oltre la scadenza' : ''}` : e.tipo === 'studio' ? 'Esame o scadenza di studio' : 'Evento');

function calendario(s) {
  const [a, m] = s.oggi.split('-').map(Number);
  const mesi = [[a, m], m === 12 ? [a + 1, 1] : [a, m + 1]];
  const [anno, mese] = mesi[calMese];
  const elementi = elementiCalendario(s);
  const griglia = meseGriglia(anno, mese, elementi, s.oggi);
  const delGiorno = calGiorno ? elementi.filter((e) => e.giorno === calGiorno) : [];
  return [
    h('div', { class: 'scelta' }, mesi.map(([an, me], i) => h('button', { type: 'button', 'aria-pressed': String(i === calMese),
      onclick: () => { calMese = i; calGiorno = null; disegnaVolo(); } }, maiuscola(MESI[me - 1]) + (an !== a ? ' ' + an : '')))),
    h('div', { class: 'cal-testa', 'aria-hidden': 'true' }, SETTIMANA.map((g) => h('span', {}, g))),
    h('div', { class: 'cal' }, griglia.flat().map((c) => h('button', {
      type: 'button', 'aria-pressed': String(c.giorno === calGiorno), 'data-fuori': !c.delMese, 'data-oggi': c.oggi,
      'aria-label': giornoLungo(c.giorno) + (c.oggi ? ', oggi' : '') + (c.elementi.length ? `, ${c.elementi.length} ${c.elementi.length === 1 ? 'impegno' : 'impegni'}` : ''),
      onclick: () => { calGiorno = c.giorno; disegnaVolo(); },
    }, String(Number(c.giorno.slice(8))), h('span', { class: 'punti' }, c.elementi.slice(0, 3).map(punto))))),
    h('div', { class: 'legenda', 'aria-label': 'Legenda dei quadratini' }, VOCI_LEGENDA.map(([e, testo]) => h('span', { class: 'voce' }, punto(e), testo))),
    h('div', { class: 'giorno-elenco', 'aria-live': 'polite' },
      !calGiorno ? h('p', { class: 'meta' }, 'Tocca un giorno per vedere cosa c\'è.')
        : [h('p', { class: 'meta' }, maiuscola(giornoLungo(calGiorno))),
          ...(delGiorno.length ? delGiorno.map((e) => h('p', { class: 'voce' }, punto(e), h('span', {}, h('strong', {}, nomeElemento(e) + ': '), e.ora ? e.ora + ' ' : '', senzaDC(e.titolo)))) : [h('p', {}, 'Niente in programma.')])]),
  ];
}

const bottoniRiga = (nome, modifica, elimina) => [
  h('button', { type: 'button', class: 'icona-tasto piccolo', 'aria-label': `Modifica ${nome}`, onclick: modifica }, icona(PENNA)),
  h('button', { type: 'button', class: 'icona-tasto piccolo cestino', 'aria-label': `Elimina ${nome}`, onclick: elimina }, icona(CESTINO)),
];

const nomiDi = (v) => v.passeggeri.map((p) => p.nome).filter(Boolean);
const notaBox = (t) => (t ? h('div', { class: 'nota-box' }, icona(NOTA), h('span', {}, t)) : null);

// La spunta di un volo, come un promemoria: si illumina di verde, il testo si barra e dopo 30 secondi il volo sparisce. Un secondo tocco la toglie.
const spuntaVolo = (v, titolo) => h('button', { type: 'button', class: v.spuntato ? 'spunta conferma' : 'spunta', 'aria-pressed': String(!!v.spuntato), 'aria-label': `Spunta: ${titolo}`,
  onclick: () => (v.spuntato ? annullaVoce((x) => x.azione === 'volato' && x.corpo.id === v.id) : accoda('volato', { id: v.id }, `spuntato «${titolo}»`)) }, icona(SPUNTA));

// Volo con una data: riquadro del colore dell'aeroclub (blu Como, terra Venegono). Il tasto DC accanto alla penna segna il volo con istruttore (si colora e basta); riquadro giallo se è oltre la scadenza e non l'hai segnato.
function rigaProgrammato(s, v) {
  const ist = istruttoreDi(v, s.regole), titolo = senzaDC(v.titolo), nomi = nomiDi(v);
  return h('div', { class: v.spuntato ? 'riga cornice fatta' : 'riga cornice', 'data-club': v.luogo || 'Como' },
    spuntaVolo(v, titolo),
    h('div', { class: 'testo' },
      h('div', { class: 'titolo' }, titolo),
      h('div', { class: 'meta' }, [quandoTesto(v.quando), v.luogo].filter(Boolean).join(', ')),
      nomi.length ? h('div', { class: 'meta' }, 'Con ' + nomi.join(', ')) : null,
      ist === 'oltre' ? h('div', { class: 'sotto giallo' }, icona(AVVISO), h('span', {}, h('strong', {}, 'Attenzione: '), 'Oltre la scadenza: volare con l\'istruttore')) : null,
      notaBox(v.nota)),
    h('button', { type: 'button', class: 'icona-tasto piccolo dc', 'aria-label': `Volo con istruttore (DC): ${titolo}`, 'aria-pressed': String(ist === 'manuale'),
      onclick: () => accoda('modificaVolo', { id: v.id, titolo: ist === 'manuale' ? senzaDC(v.titolo) : conDC(v.titolo) }, `volo «${titolo}» ${ist === 'manuale' ? 'senza' : 'con'} istruttore`) }, 'DC'),
    bottoniRiga(titolo, () => apriVolo(v), () => eliminaVolo(v)));
}

// Volo senza data: riga semplice, come le scadenze di volo.
function rigaDaOrganizzare(v) {
  const titolo = senzaDC(v.titolo), nomi = nomiDi(v);
  return h('div', { class: v.spuntato ? 'riga fatta' : 'riga' }, spuntaVolo(v, titolo),
    h('div', { class: 'testo' }, h('div', { class: 'titolo' }, titolo), h('div', { class: 'meta' }, ['Da programmare', v.luogo].filter(Boolean).join(', ')),
      nomi.length ? h('div', { class: 'meta' }, 'Con ' + nomi.join(', ')) : null, notaBox(v.nota)),
    bottoniRiga(titolo, () => apriVolo(v), () => eliminaVolo(v)));
}

function rigaScadenza(s, x) {
  const giorni = x.rinnovo ? giorniTra(s.oggi, x.rinnovo) : null;
  const colore = giorni === null ? '' : giorni <= SOGLIA_ROSSA ? 'rosso' : giorni <= SOGLIA_DOCUMENTI ? 'giallo' : 'neutra';
  return h('div', { class: 'riga' },
    h('div', { class: 'testo' },
      h('div', { class: 'titolo' }, x.documento),
      h('div', { class: 'meta' }, x.rinnovo ? `Rinnovo entro ${giornoAnno(x.rinnovo)}` : 'Nessuna data di rinnovo'),
      colore ? h('span', { class: 'pillola ' + colore }, pillolaScadenza(x.rinnovo, s.oggi).testo) : null,
      x.nota ? h('div', { class: 'nota-box' }, icona(NOTA), h('span', {}, x.nota)) : null),
    bottoniRiga(x.documento, () => apriScadenza(x), () => eliminaScadenza(x)));
}

// Titolo di sezione con il + verde per aggiungere.
const testaSezione = (titolo, aria, aggiungi) => h('div', { class: 'testa-sezione' }, h('h2', {}, titolo),
  h('button', { type: 'button', class: 'aggiungi', 'aria-label': aria, onclick: aggiungi }, icona(PIU)));

function disegnaVolo() {
  const el = $('s-volo');
  const s = vista();
  if (!s) {
    el.replaceChildren(h('p', { class: 'tenue' }, config().url ? 'Carico i dati…' : 'Apri le impostazioni e scrivi indirizzo e chiave dello script.'));
    return;
  }
  const voli = ordinaVoli(s.voli), programmati = voli.filter((v) => v.quando), daOrganizzare = voli.filter((v) => !v.quando);
  el.replaceChildren(
    barraAnnulla(),
    scadenzeClub(s),
    h('div', { class: 'testa-sezione' }, h('h2', {}, 'Calendario'), h('a', { class: 'link', href: FLIGHT_LOGGER }, icona(ORGANIGRAMMA), 'Flight Logger')),
    calendario(s),
    h('button', { type: 'button', class: 'grande conferma', onclick: () => apriVolo(null, calGiorno) }, icona(PIU), 'Nuovo volo'),
    h('h2', {}, 'Voli programmati'),
    programmati.length ? programmati.map((v) => rigaProgrammato(s, v)) : h('p', { class: 'tenue' }, 'Nessun volo con una data. Premi «Nuovo volo».'),
    testaSezione('Voli da organizzare', 'Aggiungi un volo da organizzare', () => apriVolo(null)),
    daOrganizzare.length ? daOrganizzare.map(rigaDaOrganizzare) : h('p', { class: 'tenue' }, 'Nessun volo da organizzare. Premi + per aggiungerne uno.'),
    testaSezione('Scadenze di volo', 'Aggiungi una scadenza', () => apriScadenza(null)),
    s.scadenze.length ? s.scadenze.map((x) => rigaScadenza(s, x)) : h('p', { class: 'tenue' }, 'Nessuna scadenza. Premi + per aggiungere licenza, visita medica, rinnovi.'));
}

// ---- finestra del volo
function disegnaLuogo() {
  $('v-luogo').replaceChildren(...LUOGHI.map((l) => h('button', { type: 'button', 'aria-pressed': String(l === luogoScelto), onclick: () => { luogoScelto = l; disegnaLuogo(); aggiornaAvviso(); } }, l)));
}

const senzaAccenti = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// Le persone da scegliere, filtrate da quello che scrivi; chi è già scelto resta sempre in vista.
function disegnaPersone() {
  const scritto = $('v-cerca').value.trim(), cerca = senzaAccenti(scritto);
  const persone = [...(vista() || { persone: [] }).persone, ...personeNuove];
  const visibili = persone.filter((p) => personeScelte.has(p.id) || senzaAccenti(p.nome).includes(cerca));
  const nuovo = scritto && !persone.some((p) => senzaAccenti(p.nome) === cerca);
  const aggiungi = () => {
    const p = { id: nuovoId(), nome: scritto };
    personeNuove.push(p); personeScelte.add(p.id);
    $('v-cerca').value = '';
    disegnaPersone();
  };
  $('v-persone').replaceChildren(
    visibili.map((p) => h('button', { type: 'button', 'aria-pressed': String(personeScelte.has(p.id)),
      onclick: () => { personeScelte.has(p.id) ? personeScelte.delete(p.id) : personeScelte.add(p.id); disegnaPersone(); } }, p.nome)),
    nuovo ? h('button', { type: 'button', class: 'nuova-persona', onclick: aggiungi }, icona(PIU), `Aggiungi «${scritto}»`) : null,
    !visibili.length && !nuovo ? h('p', { class: 'meta' }, 'Nessuna persona in Notion: scrivi un nome per aggiungerla.') : null);
}

// Giallo con il segnale di attenzione se la data cade oltre la scadenza mensile dell'aeroclub scelto.
function aggiornaAvviso() {
  const s = vista();
  const giorno = $('v-data').value;
  const oltre = s && giorno && istruttoreDi({ titolo: dcScelto ? DC : '', quando: giorno, luogo: luogoScelto }, s.regole) === 'oltre';
  $('v-avviso').hidden = !oltre;
  if (oltre) $('v-avviso-testo').textContent = `Oltre la scadenza del ${giornoMese(volaEntroDelClub(s.regole, luogoScelto || 'Como'))} (${luogoScelto || 'Como'}). Questo è un volo con l'istruttore.`;
}

function apriVolo(v, giorno = '') {
  voloAperto = v;
  $('v-intestazione').textContent = v ? 'Modifica volo' : 'Nuovo volo';
  $('v-titolo').value = v ? senzaDC(v.titolo) : '';
  dcScelto = v ? haDC(v.titolo) : false;
  $('v-dc').setAttribute('aria-pressed', String(dcScelto));
  luogoScelto = v ? v.luogo : LUOGHI[0]; // un volo vecchio senza luogo resta senza finché non ne scegli uno
  disegnaLuogo();
  $('v-data').value = v && v.quando ? giornoDi(v.quando) : giorno;
  $('v-ora').value = v ? oraDi(v.quando) : '';
  personeScelte = new Set(v ? v.passeggeri.map((p) => p.id) : []);
  personeNuove = [];
  $('v-cerca').value = '';
  disegnaPersone();
  $('v-nota').value = v ? v.nota : '';
  errore('v-errore', '');
  $('v-elimina').hidden = !v;
  aggiornaAvviso();
  apriFinestra($('f-volo'));
  adattaNota($('v-nota'));
}

function salvaVolo() {
  const nome = $('v-titolo').value.trim();
  if (!nome) return errore('v-errore', 'Scrivi un titolo per il volo.');
  const titolo = dcScelto ? conDC(nome) : nome;
  const quando = quandoDa($('v-data').value, $('v-data').value ? $('v-ora').value : '');
  const nota = $('v-nota').value.trim();
  const passeggeri = [...personeScelte];
  const v = voloAperto, gruppo = nuovoId(); // persone nuove e volo: un solo gesto, si annullano insieme
  personeNuove.filter((p) => personeScelte.has(p.id)).forEach((p) => accoda('nuovaPersona', p, `nuova persona «${p.nome}»`, gruppo));
  if (!v) {
    accoda('nuovoVolo', { id: nuovoId(), titolo, luogo: luogoScelto, quando, passeggeri, nota }, `nuovo volo «${nome}»`, gruppo);
  } else {
    const cambi = {};
    if (titolo !== v.titolo) cambi.titolo = titolo;
    if (luogoScelto !== v.luogo) cambi.luogo = luogoScelto;
    if (quando !== v.quando) cambi.quando = quando;
    if (nota !== v.nota) cambi.nota = nota;
    const prima = v.passeggeri.map((p) => p.id);
    if (prima.length !== passeggeri.length || prima.some((id) => !personeScelte.has(id))) cambi.passeggeri = passeggeri;
    if (Object.keys(cambi).length) accoda('modificaVolo', { id: v.id, ...cambi }, `volo «${nome}» modificato`, gruppo);
  }
  $('f-volo').close();
}

async function eliminaVolo(v) {
  const nome = senzaDC(v.titolo);
  if (!(await confermaEliminazione(`Elimino il volo «${nome}»? Sparirà da Notion e dal calendario.`))) return;
  accoda('eliminaVolo', { id: v.id }, `volo «${nome}» eliminato`);
  $('f-volo').close();
}

// ---- finestra della scadenza
function apriScadenza(x) {
  scadenzaAperta = x;
  $('s-intestazione').textContent = x ? 'Modifica scadenza' : 'Nuova scadenza';
  $('s-documento').value = x ? x.documento : '';
  $('s-rilasciata').value = x ? x.rilasciata : '';
  $('s-rinnovo').value = x ? x.rinnovo : '';
  $('s-nota').value = x ? x.nota : '';
  errore('s-errore', '');
  $('s-elimina').hidden = !x;
  apriFinestra($('f-scadenza'));
  adattaNota($('s-nota'));
}

function salvaScadenza() {
  const documento = $('s-documento').value.trim();
  if (!documento) return errore('s-errore', 'Scrivi il nome del documento.');
  const campi = { documento, rilasciata: $('s-rilasciata').value, rinnovo: $('s-rinnovo').value, nota: $('s-nota').value.trim() };
  const x = scadenzaAperta;
  if (!x) {
    accoda('nuovaScadenza', { id: nuovoId(), ...campi }, `nuova scadenza «${documento}»`);
  } else {
    const cambi = Object.fromEntries(Object.entries(campi).filter(([k, v]) => v !== x[k]));
    if (Object.keys(cambi).length) accoda('modificaScadenza', { id: x.id, ...cambi }, `scadenza «${documento}» modificata`);
  }
  $('f-scadenza').close();
}

async function eliminaScadenza(x) {
  if (!(await confermaEliminazione(`Elimino la scadenza «${x.documento}»? Sparirà da Notion.`))) return;
  accoda('eliminaScadenza', { id: x.id }, `scadenza «${x.documento}» eliminata`);
  $('f-scadenza').close();
}

function iniziaVolo() {
  $('v-data').oninput = aggiornaAvviso;
  $('v-cerca').oninput = disegnaPersone;
  $('v-dc').onclick = () => { dcScelto = !dcScelto; $('v-dc').setAttribute('aria-pressed', String(dcScelto)); aggiornaAvviso(); };
  $('v-nota').oninput = () => adattaNota($('v-nota'));
  $('s-nota').oninput = () => adattaNota($('s-nota'));
  $('v-annulla').onclick = () => $('f-volo').close();
  $('v-salva').onclick = salvaVolo;
  $('v-elimina').onclick = () => eliminaVolo(voloAperto);
  $('s-annulla').onclick = () => $('f-scadenza').close();
  $('s-salva').onclick = salvaScadenza;
  $('s-elimina').onclick = () => eliminaScadenza(scadenzaAperta);
}
