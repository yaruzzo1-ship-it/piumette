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
  const di = (lista, extra) => (lista || []).filter((x) => x.quando).map((x) => ({ id: x.id, giorno: giornoDi(x.quando), titolo: x.titolo, ...extra(x) }));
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
    if (azione === 'nuovoVolo') {
      s.voli.push({ id: c.id, titolo: c.titolo, quando: c.quando, luogo: c.luogo, passeggeri: passeggeri(c.passeggeri || []),
        stato: c.quando ? 'organizzato' : 'da organizzare', nota: c.nota || '', calendario: '' });
    } else if (azione === 'modificaVolo' && volo(c.id)) {
      const v = volo(c.id);
      Object.assign(v, presenti(c, ['titolo', 'luogo', 'quando', 'nota']));
      if (c.quando !== undefined) v.stato = c.quando ? 'organizzato' : 'da organizzare';
      if (c.passeggeri !== undefined) v.passeggeri = passeggeri(c.passeggeri);
    } else if (azione === 'eliminaVolo' || azione === 'volato') {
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
const coloreMeteo = (misura, v) => ({ vento: v >= 20 ? 'rosso' : v >= 12 ? 'giallo' : 'verde', visibilita: v < 5 ? 'rosso' : v < 8 ? 'giallo' : 'verde', pioggia: v >= 1 ? 'rosso' : v > 0.1 ? 'giallo' : 'verde' }[misura] || 'neutra');

// ---- Piuma (logbook). Il tachimetro è in ore e centesimi: 1 centesimo = 0,6 minuti (stessa regola in gas/Logbook.gs).
const AEREI_VENEGONO = ['I-ISEB', 'I-CCBF', 'I-ROCO']; // modello, peso e bilanciamento di questi mancano ancora
const AEREI = ['I-BISB', 'I-GDRX', 'I-PVLC', 'I-GABU', 'I-SAAB', 'I-GNHR', ...AEREI_VENEGONO];
const CLUB_AEREI = Object.fromEntries(AEREI.map((r) => [r, AEREI_VENEGONO.includes(r) ? 'Venegono' : 'Como']));
const clubDiAereo = (r) => CLUB_AEREI[r] || '';
const AEROPORTI = { Como: 'LILY', Venegono: 'LILN' };
const minutiDaTach = (on, off) => Math.max(0, Math.round((Math.round(off * 100) - Math.round(on * 100)) * 0.6));
function oraDopo(hhmm, minuti) {
  const t = (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) + minuti) % 1440;
  return `${due(t / 60)}:${due(t % 60)}`;
}
// Minuti volati: sotto l'ora «45», da un'ora in su «1'45''».
const minutiVolati = (m) => (m >= 60 ? `${Math.floor(m / 60)}'${due(m % 60)}''` : String(m));
const oreMinuti = (m) => `${Math.floor(m / 60)}:${due(m % 60)}`;
const virgola = (n) => String(n).replace('.', ',');
const giornoIt = (quando) => quando.slice(0, 10).split('-').reverse().join('/');

// Ogni riga del logbook, con i campi calcolati dal tachimetro (come li scrive lo script).
function rigaDaCorpo(c) {
  const minuti = minutiDaTach(c.tachOn, c.tachOff), partenza = c.quando.slice(11, 16);
  return { ...c, minuti, partenza, arrivo: oraDopo(partenza, minuti), modello: c.modello || (AEREI_VENEGONO.includes(c.aereo) ? '' : c.aereo === 'I-GNHR' ? 'C-172 M' : 'C-172 IDRO'), decolli: 1, ammaraggi: 1, istruttore: c.ruolo === 'Duale' ? c.istruttore : '' };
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

// CSV identico al foglio «Ore di Volo» dell'Excel (esportato da Excel in italiano: separatore «;», 21 colonne A-U): riga 1 il nome, righe 2-3 le intestazioni
// (celle unite = vuote), poi i voli dal più vecchio, poi i TOTALI. Orari «h:mm», totali «[h]:mm». Il foglio segna i decolli e gli ammaraggi con «X» fino al 24/07/2022
// (poi con il numero); in colonna R ci sono le note (Primo solo, Esame, Renewal): sono le Note di Notion. Il blocco «Stima del costo» è un conto tuo e non c'è.
const FINE_X = '2022-07-25';
function righeCsv(righe, pilota = '') {
  const riga = (...c) => [...c, ...Array(21 - c.length).fill('')];
  const campo = (x) => (/[;"\r\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : String(x));
  const ordinate = [...righe].sort((a, b) => a.quando.localeCompare(b.quando));
  const x = (r, n) => (r.quando < FINE_X && n === 1 ? 'X' : n || '');
  const tot = { deco: 0, ammar: 0, m: 0, pic: 0, duale: 0 };
  const corpo = ordinate.map((r) => {
    const pic = r.ruolo !== 'Duale', tempo = oreMinuti(r.minuti);
    tot.deco += r.decolli; tot.ammar += r.ammaraggi; // la «X» del foglio vale uno
    tot.m += r.minuti; tot[pic ? 'pic' : 'duale'] += r.minuti;
    return riga(giornoIt(r.quando), r.partenza.replace(/^0/, ''), r.da, r.arrivo.replace(/^0/, ''), r.a, r.modello, r.aereo, pic ? 'Self' : r.istruttore, x(r, r.decolli), '', x(r, r.ammaraggi), '', tempo, pic ? tempo : '', '', pic ? '' : tempo, '',
      r.nota || '');
  });
  const testa = [riga(pilota), riga('Data', 'Partenza', '', 'Arrivo', '', 'Aeromobile', '', 'Nome PIC', 'Decolli', '', 'Ammaraggi', '', 'Tempo di volo'),
    riga('', 'Orario', 'Luogo', 'Orario', 'Luogo', 'Modello', 'Identificativo', '', 'Giorno', 'Notte', 'Giorno ', 'Notte', 'Totale', 'Pilota in comando', 'Copilota', 'Duale', 'Istruttore')];
  const totali = riga('', '', '', '', '', '', 'TOTALI', '', tot.deco, 0, tot.ammar, 0, oreMinuti(tot.m), oreMinuti(tot.pic), '0:00', oreMinuti(tot.duale), '0:00');
  return [...testa, ...corpo, riga(), totali].map((r) => r.map(campo).join(';')).join('\r\n') + '\r\n';
}

// Le righe da riportare in segreteria dopo il volo (per ora uguali per Como e Venegono).
function messaggioSegreteria(c, club) {
  const v = rigaDaCorpo(c);
  return [`Aeroclub ${club}`, `Aereo: ${v.aereo}`, `Data: ${giornoIt(v.quando)}`, `Partenza: ${v.partenza} da ${v.da}`, `Arrivo: ${v.arrivo} a ${v.a}`,
    `Tachimetro: ${virgola(v.tachOn.toFixed(2))} prima, ${virgola(v.tachOff.toFixed(2))} dopo (${oreMinuti(v.minuti)})`,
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
// Il tempo di una tratta è quello scritto a mano, altrimenti distanza / velocità per 60, per eccesso (stessa regola in gas/Piani.gs).
// Minuti con i secondi: 7,5 si legge «7 min 30 s».
const minSec = (m) => { const s = Math.round((m % 1) * 60); return s ? `${Math.floor(m)} min ${s} s` : `${m} min`; };
const tempoTratta = (t, ias) => Number(t.tempo) || Math.ceil(((Number(t.dist) || 0) / (Number(ias) || 75)) * 60);

// Dieci litri di carburante non si pescano: contano a bordo ma non per l'autonomia.
const NON_PESCABILI = 10;
const litriUtili = (litri) => Math.max(0, (Number(litri) || 0) - NON_PESCABILI);

function totaliPiano(p) {
  const tempi = p.tratte.map((t) => tempoTratta(t, p.ias)), minuti = Math.round(tempi.reduce((s, m) => s + m, 0) * 100) / 100;
  const dist = p.tratte.reduce((s, t) => s + (Number(t.dist) || 0), 0), lh = Number(p.consumo) || 0, carb = Number(p.carburante) || 0;
  const litri = (m) => Math.round((m / 60) * lh * 10) / 10;
  const viaggio = litri(minuti), riserva = litri(30), alternato = litri(Number(p.minutiAlternato) || 0);
  const totale = Math.round((viaggio + riserva + alternato) * 10) / 10;
  return { tempi, minuti, dist, viaggio, riserva, alternato, totale, autonomiaMin: lh ? Math.round((litriUtili(carb) / lh) * 60) : 0, sufficiente: litriUtili(carb) >= totale };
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
      if (i >= 0) l[i] = e; else l.unshift(e);
    } else if (azione === 'eliminaPiano') l = l.filter((x) => x.id !== c.id);
  });
  return l;
}

const plurale = (n, uno, molti) => (n === 1 ? uno : molti);
const radioDi = (p) => (p.com && p.com[0] && p.com[0].nome) || 'Milano Informazioni'; // quasi tutto si dice a Milano Informazioni
const NOMI_AEROPORTI = { LILY: 'Como', LILN: 'Venegono' };
const luogoDi = (icao) => NOMI_AEROPORTI[icao] || icao;
// Chiamata dopo il decollo: destinatario, mittente, chi sei, quanti a bordo, il giro e il primo riporto (la stessa forma per tutta la radio: destinatario e mittente per primi).
function ticketPartenza(p) {
  const n = Number(p.persone) || 1, r = radioDi(p), da = luogoDi(p.da), a = luogoDi(p.a), via = p.tratte.map((t) => t.punto).join(', ');
  const primo = p.tratte[0], min = primo ? Math.round(tempoTratta(primo, p.ias)) : 0; // alla radio si dicono minuti interi
  return { it: `${r}, ${p.aereo}, buongiorno, sono un Cessna 172 idrovolante senza piano di volo, ${n} ${plurale(n, 'persona', 'persone')} a bordo, per un volo ${da}-${a}${via ? ' via ' + via : ''}.${primo ? ` Attualmente su ${da} riporto ${primo.punto} fra ${min} ${plurale(min, 'primo', 'primi')}.` : ''}`,
    en: `${r}, ${p.aereo}, good morning, Cessna 172 seaplane, no flight plan, ${n} ${plurale(n, 'person', 'persons')} on board, flight ${da}-${a}${via ? ' via ' + via : ''}.${primo ? ` Currently at ${da}, estimating ${primo.punto} in ${min} ${plurale(min, 'minute', 'minutes')}.` : ''}` };
}
// Scelto l'aereo si parte e si arriva dal suo aeroclub; a Como l'alternato è sempre il Lago di Pusiano, a 7 minuti.
// Venegono: nessun alternato di partenza, perché non ne ho trovato uno ufficiale (da cercare sull'AIP).
const ALTERNATO_COMO = { ubic: 'Lago di Pusiano', minuti: 7 };
// Valori di partenza finché il database «Aerei» di Notion non li dà: 75 kt per tutti; la radio è quella dell'aeroclub (Venegono: frequenza non nota, si scrive in Notion).
const CROCIERA_KT = 75, CONSUMO_LH = 33; // litri all'ora, per tutti gli aerei
const RADIO_CLUB = { Como: { nome: 'Como Radio', freq: '121.005' } };
// `dati` = la riga dell'aereo in Notion ({ ias, consumo, radio, freq }): velocità, consumo e radio del piano seguono l'aereo scelto. La radio messa da noi porta `aereo: true`, così cambiando aereo si sostituisce e non si accumula.
function impostaAereoPiano(p, reg, club = clubDiAereo(reg), dati = {}) {
  const n = { ...p, aereo: reg, ias: Number(dati.ias) || CROCIERA_KT, consumo: Number(dati.consumo) || CONSUMO_LH };
  const radio = dati.radio ? { nome: dati.radio, freq: dati.freq || '' } : RADIO_CLUB[club];
  n.com = (p.com || []).filter((c) => !c.aereo && !(radio && c.nome === radio.nome));
  if (radio) n.com = [{ ...radio, aereo: true }, ...n.com];
  if (!club) return n;
  n.da = n.a = AEROPORTI[club];
  const automatico = p.alt1 && p.alt1.ubic === ALTERNATO_COMO.ubic;
  if (club === 'Como' && (!p.alt1 || (!p.alt1.ubic && !p.alt1.icao)) && !Number(p.minutiAlternato)) { n.alt1 = { ...p.alt1, ubic: ALTERNATO_COMO.ubic }; n.minutiAlternato = ALTERNATO_COMO.minuti; }
  if (club !== 'Como' && automatico) { n.alt1 = { ...p.alt1, ubic: '' }; n.minutiAlternato = 0; }
  return n;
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
function ticketPunto(p, i, tempo) {
  const t = p.tratte[i], prossimo = p.tratte[i + 1], r = radioDi(p), minuti = Math.round(tempo);
  return prossimo
    ? { it: `${r}, ${p.aereo}, verticale ${t.punto}, ${t.quota} piedi, riporto ${prossimo.punto} fra ${minuti} ${plurale(minuti, 'primo', 'primi')}.`,
      en: `${r}, ${p.aereo}, over ${t.punto}, ${t.quota} feet, estimating ${prossimo.punto} in ${minuti} ${plurale(minuti, 'minute', 'minutes')}.` }
    : { it: `${r}, ${p.aereo}, verticale ${t.punto}, ${t.quota} piedi, richiedo ingresso in circuito.`, en: `${r}, ${p.aereo}, over ${t.punto}, ${t.quota} feet, request joining the circuit.` };
}

if (typeof module !== 'undefined') {
  module.exports = { ATTESA_MS, due, giornoLocale, piuGiorni, giorniTra, quandoDa, giornoDi, nuovoId, Coda,
    LUOGHI, istruttoreRichiesto, pillolaScadenza, meseGriglia, elementiCalendario, applicaOperazioni, ordinaVoli, conOggi, clubDellaRegola, regolaDelClub, volaEntroDelClub, haDC, conDC, senzaDC, istruttoreDi,
    coloreMeteo, coloreVento, AEREI, CLUB_AEREI, clubDiAereo, AEROPORTI, minutiDaTach, oraDopo, oreMinuti, minutiVolati, applicaLogbook, righeCsv, messaggioSegreteria, calcolaPeso, limitiBaricentro, KG_PER_LB, coloreKg, SOGLIE_KG,
    virgola, giornoIt, minSec, AEREI_VENEGONO, NON_PESCABILI, litriUtili, impostaAereoPiano, CROCIERA_KT, CONSUMO_LH, RADIO_CLUB, rigaDaCorpo, passaggioVolo, annullaPassaggio, tempoTratta, luogoDi, totaliPiano, orariPiano, ticketPartenza, ticketPunto, applicaPiani };
}
