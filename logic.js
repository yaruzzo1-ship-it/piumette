// Logica pura dell'app: nel browser sono funzioni globali, in Node un modulo. I fusi orari sono quelli del telefono (Roma).
const ATTESA_MS = 30000; // le modifiche partono dopo 30 secondi e si annullano

const due = (n) => String(Math.floor(Math.abs(n))).padStart(2, '0');
const giornoLocale = (d) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;

function piuGiorni(giorno, n) {
  const [a, m, g] = giorno.split('-').map(Number);
  return giornoLocale(new Date(a, m - 1, g + n, 12));
}

const giorniTra = (da, a) => Math.round((new Date(`${a}T12:00:00Z`) - new Date(`${da}T12:00:00Z`)) / 86400000);

function fusoDi(d) {
  const fuso = -d.getTimezoneOffset();
  return `${fuso < 0 ? '-' : '+'}${due(fuso / 60)}:${due(fuso % 60)}`;
}

// Data e ora dei campi del telefono nel formato di Notion, con il fuso di quel giorno (ora legale compresa).
function quandoDa(data, ora) {
  if (!data) return '';
  if (!ora) return data;
  const [a, m, g] = data.split('-').map(Number);
  const [h, min] = ora.split(':').map(Number);
  return `${data}T${ora.slice(0, 5)}:00${fusoDi(new Date(a, m - 1, g, h, min))}`;
}

// Le date con l'ora arrivano da Notion anche in UTC: contano giorno e ora del telefono.
const giornoDi = (quando) => (quando.length > 10 ? giornoLocale(new Date(quando)) : quando);

const quandoOra = (quando) => { const d = new Date(quando); return `${due(d.getHours())}:${due(d.getMinutes())}`; };

const nuovoId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));

// ---- coda: le modifiche partono dopo 30 secondi e si annullano; uscendo dall'app partono subito.
class Coda {
  constructor() { this.voci = []; this.storico = []; }

  aggiungi(op, adesso) {
    const voce = { ...op, id: nuovoId(), creata: adesso, inviata: false }; // l'id è della voce, non della pagina: due modifiche alla stessa pagina sono due voci
    this.voci.push(voce);
    this.storico.unshift(voce);
    return voce;
  }

  // Annulla l'ultimo gesto: più operazioni dello stesso gesto (stesso `gruppo`) si annullano insieme.
  annullaUltimo() {
    const voce = this.voci.at(-1);
    if (!voce) return null;
    const tolte = voce.gruppo ? this.voci.filter((v) => v.gruppo === voce.gruppo) : [voce];
    this.voci = this.voci.filter((v) => !tolte.includes(v));
    this.storico = this.storico.filter((v) => !tolte.includes(v));
    return voce;
  }

  // Toglie le modifiche non ancora partite che `scarta` riconosce.
  togli(scarta) {
    this.voci = this.voci.filter((v) => !scarta(v));
    this.storico = this.storico.filter((v) => v.inviata || !scarta(v));
  }

  pronte(adesso) { return this.voci.filter((v) => adesso - v.creata >= ATTESA_MS); }

  tutte() { return [...this.voci]; }

  inviate(ids) {
    this.voci = this.voci.filter((v) => !ids.includes(v.id));
    this.storico.filter((v) => ids.includes(v.id)).forEach((v) => { v.inviata = true; });
  }

  ultime(n) { return this.storico.slice(0, n); }
}

// ---- scheda Volo
const LUOGHI = ['Como', 'Venegono'];

// Il volo mensile è scaduto se il volo cade dopo «Vola entro»: allora serve l'istruttore.
const istruttoreRichiesto = (giorno, volaEntro) => volaEntro !== '' && giorno > volaEntro;

function pillolaScadenza(volaEntro, oggi, soglia = 7) { // «presto» = entro `soglia` giorni
  if (!volaEntro) return { testo: 'nessuna scadenza', urgenza: 'nessuna' };
  const d = giorniTra(oggi, volaEntro);
  if (d < 0) return { testo: d === -1 ? 'scaduta ieri' : `scaduta da ${-d} giorni`, urgenza: 'scaduta' };
  if (d === 0) return { testo: 'oggi', urgenza: 'oggi' };
  return { testo: d === 1 ? 'domani' : `tra ${d} giorni`, urgenza: d <= soglia ? 'presto' : 'ok' };
}

// Le settimane (da lunedì) che coprono il mese; mese da 1 a 12.
function meseGriglia(anno, mese, elementi, oggi) {
  const primo = `${anno}-${due(mese)}-01`;
  const sfasamento = (new Date(anno, mese - 1, 1).getDay() + 6) % 7;
  const giorniDelMese = new Date(anno, mese, 0).getDate();
  const settimane = Math.ceil((sfasamento + giorniDelMese) / 7);
  const inizio = piuGiorni(primo, -sfasamento);
  return Array.from({ length: settimane }, (_, s) => Array.from({ length: 7 }, (_, k) => {
    const giorno = piuGiorni(inizio, s * 7 + k);
    return { giorno, delMese: giorno.slice(0, 7) === primo.slice(0, 7), oggi: giorno === oggi, elementi: elementi.filter((e) => e.giorno === giorno) };
  }));
}

// Aeroclub di una regola di «Scadenza volo»: dal nome («Volo mensile Venegono»); senza un club nel nome vale Como.
const clubDellaRegola = (r) => (/venegono/i.test(r.regola) ? 'Venegono' : 'Como');
const regolaDelClub = (regole, club) => regole.find((r) => clubDellaRegola(r) === club) || null;
const volaEntroDelClub = (regole, club) => { const r = regolaDelClub(regole, club); return r ? r.volaEntro.slice(0, 10) : ''; };

// Un volo con l'istruttore (doppio comando) si segna con «DC: » davanti al titolo, su Notion e su Calendar.
const DC = 'DC: ';
const haDC = (t) => t.startsWith(DC);
const conDC = (t) => (haDC(t) ? t : DC + t);
const senzaDC = (t) => (haDC(t) ? t.slice(DC.length) : t);
// 'manuale' = scelto da te; 'oltre' = oltre la scadenza mensile del suo aeroclub (senza luogo vale Como); '' = nessuno dei due.
const istruttoreDi = (v, regole) => (haDC(v.titolo) ? 'manuale'
  : v.quando && istruttoreRichiesto(giornoDi(v.quando), volaEntroDelClub(regole, v.luogo || 'Como')) ? 'oltre' : '');

// Per data, i voli senza data in fondo.
const ordinaVoli = (voli) => [...voli].sort((a, b) => (a.quando || '9999').localeCompare(b.quando || '9999'));

// «Oggi» è quello del telefono: offline, quello dell'ultima lettura può essere di ieri.
const conOggi = (stato, oggi) => (stato ? { ...stato, oggi } : stato);

// Voli con data ed eventi, in una sola lista per il calendario.
function elementiCalendario(stato) {
  if (!stato) return [];
  const di = (lista, extra) => (lista || []).filter((x) => x.quando).map((x) => ({ id: x.id, giorno: giornoDi(x.quando), ora: x.quando.length > 10 ? quandoOra(x.quando) : '', titolo: x.titolo, ...extra(x) }));
  return [...di(stato.voli, (v) => ({ tipo: 'volo', club: v.luogo || 'Como', istruttore: istruttoreDi(v, stato.regole || []) })), ...di(stato.eventi, (e) => ({ tipo: e.esame ? 'studio' : 'evento' }))]; // «studio»: esami e scadenze di studio
}

// Lo stato di Notion con sopra le operazioni ancora in coda: così l'app mostra subito quello che hai fatto.
function applicaOperazioni(stato, ops) {
  if (!stato) return stato;
  const s = JSON.parse(JSON.stringify(stato));
  const volo = (id) => s.voli.find((x) => x.id === id);
  const passeggeri = (ids) => ids.map((id) => ({ id, nome: (s.persone.find((p) => p.id === id) || {}).nome || '' }));
  const presenti = (c, campi) => Object.fromEntries(campi.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
  ops.forEach(({ azione, corpo: c }) => {
    if (azione === 'nuovaPersona') {
      s.persone.push({ id: c.id, nome: c.nome });
    } else if (azione === 'nuovoVolo') {
      s.voli.push({ id: c.id, titolo: c.titolo, quando: c.quando, luogo: c.luogo, passeggeri: passeggeri(c.passeggeri || []),
        stato: c.quando ? 'organizzato' : 'da organizzare', nota: c.nota || '', calendario: '' });
    } else if (azione === 'modificaVolo' && volo(c.id)) {
      const v = volo(c.id);
      Object.assign(v, presenti(c, ['titolo', 'luogo', 'quando', 'nota']));
      if (c.quando !== undefined) v.stato = c.quando ? 'organizzato' : 'da organizzare';
      if (c.passeggeri !== undefined) v.passeggeri = passeggeri(c.passeggeri);
    } else if (azione === 'volato') {
      if (volo(c.id)) volo(c.id).spuntato = true; // resta in lista, spuntato e barrato, finché la modifica non parte
    } else if (azione === 'eliminaVolo') {
      s.voli = s.voli.filter((x) => x.id !== c.id);
    } else if (azione === 'nuovaScadenza') {
      s.scadenze.push({ id: c.id, documento: c.documento, rilasciata: c.rilasciata || '', rinnovo: c.rinnovo || '', stato: '', nota: c.nota || '' });
    } else if (azione === 'modificaScadenza') {
      Object.assign(s.scadenze.find((x) => x.id === c.id) || {}, presenti(c, ['documento', 'rilasciata', 'rinnovo', 'nota']));
    } else if (azione === 'eliminaScadenza') {
      s.scadenze = s.scadenze.filter((x) => x.id !== c.id);
    }
  });
  return s;
}

// Colore di una misura del meteo (stesse soglie del semaforo in gas/Meteo.gs): le nuvole non hanno un giudizio.
// Il vento: a Como (idrovolante) già sopra i 4 nodi di vento medio c'è attenzione (stessa regola di gas/Meteo.gs).
const coloreVento = (club, vento, raffiche) => (raffiche >= 20 ? 'rosso' : raffiche >= 12 || (club === 'Como' && vento > 4) ? 'giallo' : 'verde');
const coloreMeteo = (misura, v) => ({ vento: v >= 20 ? 'rosso' : v >= 12 ? 'giallo' : 'verde', visibilita: v < 5 ? 'rosso' : v < 8 ? 'giallo' : 'verde', pioggia: v >= 10 ? 'rosso' : v > 0.1 ? 'giallo' : 'verde' }[misura] || 'neutra');

// ---- Piuma (logbook). Il tachimetro è in ore e minuti: 123,45 = 123 ore e 45 minuti (stessa regola in gas/Logbook.gs).
const AEREI_VENEGONO = ['I-ISEB', 'I-CCBF', 'I-ROCO']; // modello, peso e bilanciamento di questi mancano ancora
const AEREI = ['I-BISB', 'I-GDRX', 'I-PVLC', 'I-GABU', 'I-SAAB', 'I-GNHR', ...AEREI_VENEGONO];
const CLUB_AEREI = Object.fromEntries(AEREI.map((r) => [r, AEREI_VENEGONO.includes(r) ? 'Venegono' : 'Como']));
const clubDiAereo = (r) => CLUB_AEREI[r] || '';
const AEROPORTI = { Como: 'LILY', Venegono: 'LILN' };
const minutiTach = (t) => { const c = Math.round(t * 100); return Math.floor(c / 100) * 60 + (c % 100); };
const tachValido = (t) => Math.round(t * 100) % 100 < 60; // dopo la virgola i minuti, da 00 a 59
const minutiDaTach = (on, off) => Math.max(0, minutiTach(off) - minutiTach(on));
function oraDopo(hhmm, minuti) {
  const t = (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) + minuti) % 1440;
  return `${due(t / 60)}:${due(t % 60)}`;
}
// Minuti volati: sotto l'ora «45», da un'ora in su «1'45''».
const minutiVolati = (m) => (m >= 60 ? `${Math.floor(m / 60)}'${due(m % 60)}''` : String(m));
const oreMinuti = (m) => `${Math.floor(m / 60)}:${due(m % 60)}`;
const virgola = (n) => String(n).replace('.', ',');
const giornoIt = (quando) => quando.slice(0, 10).split('-').reverse().join('/');
const inMinuti = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const minutiTra = (da, a) => (inMinuti(a) - inMinuti(da) + 1440) % 1440; // un volo può finire dopo mezzanotte

// Ogni riga del logbook come la scrive lo script: minuti tra inizio e fine (dal tachimetro solo se la fine manca).
function rigaDaCorpo(c) {
  const partenza = c.quando.slice(11, 16), minuti = c.arrivo ? minutiTra(partenza, c.arrivo) : minutiDaTach(c.tachOn, c.tachOff);
  return { ...c, minuti, partenza, arrivo: c.arrivo || oraDopo(partenza, minuti), modello: c.modello || (AEREI_VENEGONO.includes(c.aereo) ? '' : c.aereo === 'I-GNHR' ? 'C-172 M' : 'C-172 IDRO'),
    decolli: c.decolli ?? 1, ammaraggi: c.ammaraggi ?? 1, decolliNotte: c.decolliNotte ?? 0, ammaraggiNotte: c.ammaraggiNotte ?? 0, istruttore: c.ruolo === 'Duale' ? c.istruttore : '' };
}

// Il logbook con sopra le operazioni ancora in coda.
function applicaLogbook(righe, ops) {
  if (!righe) return righe;
  let r = [...righe];
  ops.forEach(({ azione, corpo: c }) => {
    if (azione === 'nuovoLogbook') r.unshift(rigaDaCorpo(c));
    else if (azione === 'modificaLogbook') r = r.map((x) => (x.id === c.id ? rigaDaCorpo(c) : x));
    else if (azione === 'eliminaLogbook') r = r.filter((x) => x.id !== c.id);
  });
  return r.sort((a, b) => b.quando.localeCompare(a.quando));
}

// Le righe da riportare in segreteria dopo il volo (per ora uguali per Como e Venegono).
function messaggioSegreteria(c, club) {
  const v = rigaDaCorpo(c), tach = (n) => (n == null ? '-' : virgola(n.toFixed(2)));
  return [`Aeroclub ${club}`, `Aereo: ${v.aereo}`, `Data: ${giornoIt(v.quando)}`, `Partenza: ${v.partenza} da ${v.da}`, `Arrivo: ${v.arrivo} a ${v.a}`,
    v.tachOn != null || v.tachOff != null ? `Tachimetro: ${tach(v.tachOn)} prima, ${tach(v.tachOff)} dopo (${oreMinuti(v.minuti)})` : '',
    v.otov !== null && v.otov !== undefined ? `OTOV: ${virgola(v.otov)}` : '',
    v.carburante !== null && v.carburante !== undefined ? `Carburante prima di partire: ${v.carburante} L` : '',
    v.ruolo === 'Duale' ? `Duale con ${v.istruttore}` : 'Comandante: PIC'].filter(Boolean);
}

// Avvisi sul peso delle persone: davanti (pilota e copilota) giallo da 150 a 200 kg e rosso oltre; dietro giallo oltre 60 kg e rosso oltre 85.
const SOGLIE_KG = { pilota: [150, 200, 'davanti'], pax: [60, 85, 'dietro'] };
function coloreKg(id, kg) {
  const s = SOGLIE_KG[id];
  if (!s) return '';
  return kg > s[1] ? 'rosso' : (id === 'pilota' ? kg >= s[0] : kg > s[0]) ? 'giallo' : '';
}

// ---- Peso e bilanciamento: le formule dell'Excel (carburante: litri × 6,02 / 3,78541 lb; persone e bagagli: kg / 0,45359; baricentro = momento / peso).
const LB_PER_LITRO = 6.02 / 3.78541, KG_PER_LB = 0.45359;

// Braccio minimo e massimo consentiti a quel peso; null se il peso è fuori dall'inviluppo.
// shortcut: bastano il minimo e il massimo perché gli inviluppi dei C-172 sono convessi; con un poligono rientrante servirebbe l'intervallo vero.
function limitiBaricentro(inviluppo, peso) {
  const xs = [];
  inviluppo.forEach(([x1, y1], i) => {
    const [x2, y2] = inviluppo[(i + 1) % inviluppo.length];
    if (y1 !== y2 && (peso - y1) * (peso - y2) <= 0) xs.push(x1 + ((peso - y1) / (y2 - y1)) * (x2 - x1));
  });
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
}

// valori: { idPosto: litri o kg }. Puoi partire solo se non c'è nessun motivo.
function calcolaPeso(a, valori) {
  const posti = a.posti.map((p) => { const lb = (valori[p.id] || 0) * (p.unita === 'L' ? LB_PER_LITRO : 1 / KG_PER_LB); return { ...p, lb, momento: lb * p.braccio }; });
  const pesoLb = a.vuoto.lb + posti.reduce((s, p) => s + p.lb, 0);
  const momento = a.vuoto.lb * a.vuoto.braccio + posti.reduce((s, p) => s + p.momento, 0);
  const cg = momento / pesoLb, limiti = limitiBaricentro(a.inviluppo, pesoLb), motivi = [];
  if (pesoLb >= a.mtow) motivi.push(`Peso oltre il massimo: ${Math.round(pesoLb)} lb su ${a.mtow}`); // come l'Excel: anche a peso pari
  if (limiti && cg < limiti[0]) motivi.push('Baricentro troppo avanti');
  if (limiti && cg > limiti[1]) motivi.push('Baricentro troppo indietro');
  posti.filter((p) => p.maxLb && p.lb > p.maxLb).forEach((p) => motivi.push(`${p.nome} oltre il limite: ${Math.round(p.lb)} lb su ${p.maxLb}`));
  (a.combinati || []).forEach((c) => {
    const lb = posti.filter((p) => c.posti.includes(p.id)).reduce((s, p) => s + p.lb, 0);
    if (lb > c.maxLb) motivi.push(`${c.posti.map((id) => posti.find((p) => p.id === id).nome).join(' e ')} oltre il limite: ${Math.round(lb)} lb su ${c.maxLb}`);
  });
  return { posti, pesoLb, pesoKg: pesoLb * KG_PER_LB, momento, cg, limiti, motivi, ok: motivi.length === 0 };
}

// ---- Piano di navigazione (cosciale): tempi, consumi, orari e frasi per la radio.
// Il tempo di una tratta è quello scritto a mano, altrimenti distanza / velocità di crociera, arrotondato al minuto e mai zero (stessa regola in gas/Piani.gs).
// Minuti con i secondi: 7,5 si legge «7 min 30 s».
const minSec = (m) => { const s = Math.round((m % 1) * 60); return s ? `${Math.floor(m)} min ${s} s` : `${m} min`; };
const tempoTratta = (t, ias) => Number(t.tempo) || (Number(t.dist) > 0 ? Math.max(1, Math.round((Number(t.dist) / (Number(ias) || 75)) * 60)) : 0);

// Dieci litri di carburante non si pescano: contano a bordo ma non per l'autonomia.
const NON_PESCABILI = 10;
const litriUtili = (litri) => Math.max(0, (Number(litri) || 0) - NON_PESCABILI);

function totaliPiano(p) {
  const tempi = p.tratte.map((t) => tempoTratta(t, p.ias)), minuti = Math.round(tempi.reduce((s, m) => s + m, 0) * 100) / 100;
  const dist = Math.round(p.tratte.reduce((s, t) => s + (Number(t.dist) || 0), 0) * 10) / 10, lh = Number(p.consumo) || 0, carb = Number(p.carburante) || 0;
  const litri = (m) => Math.round((m / 60) * lh * 10) / 10;
  const generale = Math.round((minuti + (Number(p.minutiExtra) || 0)) * 100) / 100; // il tempo di volo con i minuti in più (circuiti, touch and go)
  const viaggio = litri(generale), riserva = litri(30), alternato = litri(Number(p.minutiAlternato) || 0);
  const totale = Math.round((viaggio + riserva + alternato) * 10) / 10;
  return { tempi, minuti, generale, dist, viaggio, riserva, alternato, totale, autonomiaMin: lh ? Math.round((litriUtili(carb) / lh) * 60) : 0, sufficiente: litriUtili(carb) >= totale };
}

// ETO previsti dalla partenza (ms) e R ETO rivisti dopo ogni passaggio: ato[i] = istante in cui sei passato sul punto i.
function orariPiano(p, partenza, ato = []) {
  let cumulato = 0;
  return p.tratte.map((t, i) => {
    cumulato += tempoTratta(t, p.ias);
    let k = i;
    while (k >= 0 && ato[k] == null) k--;
    const minuti = p.tratte.slice(k + 1, i + 1).reduce((s, x) => s + tempoTratta(x, p.ias), 0);
    return { punto: t.punto, eto: partenza + cumulato * 60000, reto: (k < 0 ? partenza : ato[k]) + minuti * 60000, ato: ato[i] ?? null };
  });
}

// L'elenco dei piani salvati con sopra le operazioni ancora in coda.
function applicaPiani(piani, ops) {
  if (!piani) return piani;
  let l = [...piani];
  ops.forEach(({ azione, corpo: c }) => {
    if (azione === 'salvaPiano') {
      const e = { id: c.id, titolo: c.piano.titolo, data: c.piano.data || '', aereo: c.piano.aereo || '', da: c.piano.da || '', a: c.piano.a || '' }, i = l.findIndex((x) => x.id === c.id);
      if (i >= 0) l[i] = { ...l[i], ...e }; else l.unshift(e); // salvare di nuovo non toglie la spunta «sulla mappa»
    } else if (azione === 'eliminaPiano') l = l.filter((x) => x.id !== c.id);
    else if (azione === 'segnaPiano') l = l.map((x) => (x.id === c.id ? { ...x, segnato: c.segnato } : x));
  });
  return l;
}

const plurale = (n, uno, molti) => (n === 1 ? uno : molti);
const radioDi = (p) => (p.com && p.com[0] && p.com[0].nome) || 'Milano Informazioni'; // quasi tutto si dice a Milano Informazioni
const NOMI_AEROPORTI = { LILY: 'Como', LILN: 'Venegono', LILE: 'Biella', LIMB: 'Bresso' };
const SENZA_MARCHE = 'I-XXXX'; // il piano non ha l'aereo: al posto della marca
const luogoDi = (icao) => NOMI_AEROPORTI[icao] || icao;
// Chiamata dopo il decollo: destinatario, mittente, chi sei, quanti a bordo, il giro e il primo riporto (la stessa forma per tutta la radio: destinatario e mittente per primi).
function ticketPartenza(p, radio = radioDi(p)) {
  const n = Number(p.persone) || 1, r = `${radio}, ${p.aereo || SENZA_MARCHE}`, da = luogoDi(p.da), a = luogoDi(p.a), via = p.tratte.map((t) => t.punto).join(', ');
  const primo = p.tratte[0], min = primo ? Math.round(tempoTratta(primo, p.ias)) : 0; // alla radio si dicono minuti interi
  return { it: `${r}, buongiorno, sono un Cessna 172 idrovolante senza piano di volo, ${n} ${plurale(n, 'persona', 'persone')} a bordo, per un volo ${da}-${a}${via ? ' via ' + via : ''}.${primo ? ` Attualmente su ${da} riporto ${primo.punto} fra ${min} ${plurale(min, 'primo', 'primi')}.` : ''}`,
    en: `${r}, good morning, Cessna 172 seaplane, no flight plan, ${n} ${plurale(n, 'person', 'persons')} on board, flight ${da}-${a}${via ? ' via ' + via : ''}.${primo ? ` Currently at ${da}, estimating ${primo.punto} in ${min} ${plurale(min, 'minute', 'minutes')}.` : ''}` };
}
// Le frequenze dei VOR usati nei piani: scritto il nome in NAV, la frequenza si riempie da sola se è vuota. Se una cambia, si corregge qui.
const VOR = { Saronno: '113.70', Malpensa: '113.35', Linate: '112.25', Biella: '116.10', Trezzo: '117.25', Bergamo: '114.95', Voghera: '110.45', Aosta: '109.25' };
const freqVor = (nome) => VOR[Object.keys(VOR).find((k) => String(nome || '').toLowerCase().includes(k.toLowerCase()))] || '';
// Scelto l'aereo si parte e si arriva dal suo aeroclub. Se si parte o si arriva a Como il primo alternato è sempre il Lago di Pusiano.
// I minuti all'alternato sono sempre stimati almeno 45, per stare larghi: vale anche per i piani salvati prima.
// Venegono: nessun alternato di partenza, perché non ne ho trovato uno ufficiale (da cercare sull'AIP).
const ALTERNATO_COMO = { ubic: 'Lago di Pusiano', elev: '847 ft' }, MINUTI_ALTERNATO = 45;
function conAlternato(p) {
  const vuoto = !p.alt1 || (!p.alt1.ubic && !p.alt1.icao), codice = (v) => String(v || '').trim().toUpperCase(), da = codice(p.da), a = codice(p.a); // «lily» vale LILY
  return { ...p, da, a, minutiAlternato: Math.max(MINUTI_ALTERNATO, Number(p.minutiAlternato) || 0),
    alt1: vuoto && [da, a].includes(AEROPORTI.Como) ? { ...p.alt1, ...ALTERNATO_COMO } : p.alt1 };
}
// Valori di partenza finché il database «Aerei» di Notion non li dà: 75 kt per tutti; la radio è quella dell'aeroclub (Venegono: frequenza non nota, si scrive in Notion).
const CROCIERA_KT = 75, CONSUMO_LH = 33; // litri all'ora, per tutti gli aerei
const RADIO_CLUB = { Como: { nome: 'Como Radio', freq: '121.005' } };
// `dati` = la riga dell'aereo in Notion ({ ias, consumo, radio, freq }): velocità, consumo e radio del piano seguono l'aereo scelto. La radio messa da noi porta `aereo: true`, così cambiando aereo si sostituisce e non si accumula.
function impostaAereoPiano(p, reg, club = clubDiAereo(reg), dati = {}) {
  const n = { ...p, aereo: reg, ias: p.iasMia ? p.ias : Number(dati.ias) || CROCIERA_KT, // la velocità scritta a mano resta la tua
    consumo: Number(dati.consumo) || CONSUMO_LH };
  const radio = dati.radio ? { nome: dati.radio, freq: dati.freq || '' } : RADIO_CLUB[club];
  n.com = (p.com || []).filter((c) => !c.aereo && !(radio && c.nome === radio.nome));
  if (radio) n.com = [{ ...radio, aereo: true }, ...n.com];
  if (!club) return conAlternato(n);
  n.da = n.a = AEROPORTI[club];
  const automatico = p.alt1 && p.alt1.ubic === ALTERNATO_COMO.ubic;
  if (club !== 'Como' && automatico) n.alt1 = { ...p.alt1, ubic: '', elev: '' };
  return conAlternato(n);
}

// Il volo in corso (v): ogni passaggio avvia il timer della tratta dopo e si può annullare, uno alla volta (storia).
function passaggioVolo(v, p, i, adesso) {
  const prossimo = p.tratte[i + 1], ato = [...v.ato];
  ato[i] = adesso;
  return { ...v, ato, ultimo: i, fine: prossimo ? adesso + tempoTratta(prossimo, p.ias) * 60000 : null, restante: null, storia: [...(v.storia || []), { ato: v.ato, ultimo: v.ultimo, fine: v.fine, restante: v.restante }] };
}
function annullaPassaggio(v) {
  if (!v.storia || !v.storia.length) return v;
  const { ato, ultimo, fine, restante } = v.storia[v.storia.length - 1];
  return { ...v, ato, ultimo, fine, restante, storia: v.storia.slice(0, -1) };
}

// Il riporto sul punto i (fine della tratta i); `minuti` = tempo alla tratta dopo. Sull'ultimo punto si chiede di entrare in circuito.
function ticketPunto(p, i, tempo, radio = radioDi(p)) {
  const t = p.tratte[i], prossimo = p.tratte[i + 1], r = `${radio}, ${p.aereo || SENZA_MARCHE}`, minuti = Math.round(tempo);
  const piedi = t.quota ? `, ${t.quota} piedi` : '', feet = t.quota ? `, ${t.quota} feet` : '';
  return prossimo
    ? { it: `${r}, verticale ${t.punto}${piedi}, riporto ${prossimo.punto} fra ${minuti} ${plurale(minuti, 'primo', 'primi')}.`,
      en: `${r}, over ${t.punto}${feet}, estimating ${prossimo.punto} in ${minuti} ${plurale(minuti, 'minute', 'minutes')}.` }
    : { it: `${r}, verticale ${t.punto}${piedi}, richiedo ingresso in circuito.`, en: `${r}, over ${t.punto}${feet}, request joining the circuit.` };
}

// ---- Cartine: ognuna porta le «zone» (codici, paesi e punti che copre, separati da virgole, scritti in Notion). Da lì si capisce a quale piano e a quale punto serve.
const parolePulite = (t) => ` ${String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const zoneDi = (c) => String(c.zone || '').split(',').map(parolePulite).filter((z) => z.trim().length > 1);
const nomina = (c, testo) => zoneDi(c).some((z) => testo.includes(z));
const codiciPiano = (p) => [...new Set([p.da, p.a, ...['arrivo', 'alt1', 'alt2'].map((k) => (p[k] || {}).icao)].map((x) => String(x || '').trim().toUpperCase()).filter((x) => /^[A-Z]{4}$/.test(x) && x !== 'ZZZZ'))];
function cartePerPiano(carte, p) {
  const testo = [...codiciPiano(p), ...['arrivo', 'alt1', 'alt2'].map((k) => (p[k] || {}).ubic), ...p.tratte.map((t) => t.punto)].map(parolePulite).join('|');
  return carte.filter((c) => nomina(c, testo));
}
const cartineMancanti = (carte, p) => codiciPiano(p).filter((icao) => !carte.some((c) => c.tipo !== 'Area' && nomina(c, parolePulite(icao))));
const cartaVecchia = (c, oggi) => !c.edizione || (new Date(oggi) - new Date(c.edizione)) / 864e5 > 365; // più di un anno, o senza data: va confrontata con quella in vigore
function cartaPerPunto(carte, punto) {
  const adatte = carte.filter((c) => nomina(c, parolePulite(punto)));
  return adatte.find((c) => c.tipo !== 'Area') || adatte[0] || null;
}

// ---- Galleria: foto e video di una cartella di Drive. Il nome del file dice con chi volavi: «Anna (1).mp4», «da solo (2).jpg», «Anna e Luca (2).jpg».
const DA_SOLO = 'da solo', PEZZO_FOTO = 4 * 1024 * 1024; // Drive vuole pezzi multipli di 256 KB; in base64 questo ne pesa 5,6
const VIDEO_PESANTE = 30e6; // 30 MB contati come li conta il telefono
const pesoTesto = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} kB` : `${virgola((n / 1e6).toFixed(1))} MB`);
// Un nome dato dal telefono («IMG-2022…», «20221006_…») non è una persona.
function personaDaNome(nome) {
  const [, base, numero] = nome.normalize('NFC').match(/^(.*?)(?:\s*\((\d+)\))?(?:\.\w+)?$/);
  return { persona: /^([a-z]{3,4}[-_ ]?)?\d{6,}/i.test(base) ? '' : base.trim(), numero: Number(numero || 0) };
}
const senzaVolta = (persona) => persona.replace(/ \d+$/, ''); // «Anna 2» è il secondo volo con Anna, non un'altra persona
const inNomi = (persona) => persona.split(/, | e /).filter(Boolean);
const personeDi = (persona) => inNomi(senzaVolta(persona)); // «Anna e Luca» si trova cercando Anna e cercando Luca
// Le stesse persone in un altro ordine tengono il nome che i file hanno già, o la numerazione ripartirebbe da 1.
const unisciPersone = (nomi, gia = []) => gia.find((p) => inNomi(p).length === nomi.length && nomi.every((n) => inNomi(p).includes(n))) || (nomi.length ? nomi.join(', ').replace(/, ([^,]*)$/, ' e $1') : DA_SOLO);
// Il numero dopo il più alto, contando insieme foto e video: i buchi non si riempiono e niente si sovrascrive.
const prossimoNumero = (nomi, persona) => 1 + Math.max(0, ...nomi.map(personaDaNome).filter((x) => parolePulite(x.persona) === parolePulite(persona)).map((x) => x.numero));
const filtraFoto = (foto, { anno = '', mese = '', persona = '' }) => foto.filter((f) => (!anno || f.quando.slice(0, 4) === anno) && (!mese || f.quando.slice(5, 7) === mese)
  && (!persona || (persona === '?' ? !personaDaNome(f.nome).persona : personeDi(personaDaNome(f.nome).persona).includes(persona)))); // «?» = senza nome
function gruppiFoto(foto) { // un gruppo per mese, dal più recente
  const g = new Map();
  [...foto].sort((a, b) => b.quando.localeCompare(a.quando) || a.nome.localeCompare(b.nome, 'it', { numeric: true })).forEach((f) => { const k = f.quando.slice(0, 7); g.set(k, [...(g.get(k) || []), f]); });
  return [...g];
}
// Quando è stata scattata: la data EXIF delle foto, quella di registrazione dei video, altrimenti la data del file. `testo` sono l'inizio e la fine del file, un carattere per byte.
// shortcut: legge solo il primo e l'ultimo MB; un video che tiene la data altrove prende quella del file.
function dataScatto(testo, dataFile) {
  const exif = (testo.match(/(?:19|20)\d\d:(?:0[1-9]|1[0-2]):(?:0[1-9]|[12]\d|3[01]) [0-2]\d:[0-5]\d:[0-5]\d/g) || []).sort()[0]; // la più vecchia è lo scatto, le altre sono modifiche
  if (exif) return new Date(exif.replace(/^(\d+):(\d+):(\d+) /, '$1-$2-$3T'));
  const i = testo.indexOf('mvhd'), n = (da, byte) => [...testo.slice(da, da + byte)].reduce((s, c) => s * 256 + c.charCodeAt(0), 0);
  const video = i < 0 ? 0 : (n(i + 8, testo.charCodeAt(i + 4) ? 8 : 4) - 2082844800) * 1000; // i video contano i secondi dal 1904
  return new Date(video > 9e11 && video < Date.now() + 864e5 ? video : dataFile);
}
const MAX_CONDIVISI = 10, MAX_CONDIVISI_BYTE = 50 * 1024 * 1024; // i limiti di Chrome per una condivisione
// Quanti file, dal primo, stanno in una condivisione sola; gli altri partono con la successiva.
function primoGruppo(lista) {
  let byte = 0;
  const n = lista.findIndex((f, i) => i >= MAX_CONDIVISI || (byte += f.peso) > MAX_CONDIVISI_BYTE);
  return n < 0 ? lista : lista.slice(0, n);
}
// Manda un file a pezzi. `chiama(azione, corpo)` lancia un errore se non va; `leggi(da, a)` dà i byte in base64.
// Si può ripetere dall'inizio quante volte serve: lo script dice da che byte riprendere, e un file già arrivato non entra due volte.
async function inviaFile(v, chiama, leggi, avanti = () => {}) {
  let r = await chiama('fotoInizio', { id: v.id, tipo: v.tipo, peso: v.peso, quando: v.quando });
  while (!r.completo) {
    const da = r.ricevuti;
    avanti(da / v.peso);
    r = await chiama('fotoPezzo', { id: v.id, da, peso: v.peso, dati: await leggi(da, Math.min(da + PEZZO_FOTO, v.peso)) });
    if (!r.completo && !(r.ricevuti > da)) throw new Error('Drive non riceve il file');
  }
  avanti(1);
  return chiama('fotoFine', { id: v.id, persona: v.persona, quando: v.quando });
}

if (typeof module !== 'undefined') {
  module.exports = { ATTESA_MS, due, giornoLocale, piuGiorni, giorniTra, quandoDa, giornoDi, nuovoId, Coda,
    LUOGHI, istruttoreRichiesto, pillolaScadenza, meseGriglia, elementiCalendario, applicaOperazioni, ordinaVoli, conOggi, clubDellaRegola, regolaDelClub, volaEntroDelClub, haDC, conDC, senzaDC, istruttoreDi,
    coloreMeteo, coloreVento, AEREI, CLUB_AEREI, clubDiAereo, AEROPORTI, minutiDaTach, tachValido, oraDopo, minutiTra, oreMinuti, minutiVolati, applicaLogbook, messaggioSegreteria, calcolaPeso, limitiBaricentro, KG_PER_LB, coloreKg, SOGLIE_KG,
    virgola, giornoIt, minSec, AEREI_VENEGONO, NON_PESCABILI, litriUtili, impostaAereoPiano, conAlternato, freqVor, CROCIERA_KT, CONSUMO_LH, RADIO_CLUB, rigaDaCorpo, passaggioVolo, annullaPassaggio, tempoTratta, luogoDi, totaliPiano, orariPiano, ticketPartenza, ticketPunto, applicaPiani, cartePerPiano, cartineMancanti, cartaPerPunto, cartaVecchia,
    DA_SOLO, PEZZO_FOTO, VIDEO_PESANTE, pesoTesto, personaDaNome, senzaVolta, personeDi, unisciPersone, prossimoNumero, filtraFoto, gruppiFoto, dataScatto, inviaFile, MAX_CONDIVISI_BYTE, primoGruppo };
}
