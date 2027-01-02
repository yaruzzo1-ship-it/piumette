// Collegamento con lo script Google, coda delle modifiche (30 secondi per annullare) e stato mostrato. Aiuti per il DOM in fondo.
const IN_PROVA = /[?&]demo/.test(location.search) || window.PIUMETTE_DEMO === true; // ?demo, oppure una pagina che lo dichiara (l'anteprima in un solo file)
const PREFISSO = IN_PROVA ? 'piumette-demo.' : 'piumette.'; // la prova non tocca i dati veri né la coda vera
const carica = (nome, se) => { try { return JSON.parse(localStorage.getItem(PREFISSO + nome)) ?? se; } catch { return se; } };
const salva = (nome, valore) => { try { localStorage.setItem(PREFISSO + nome, JSON.stringify(valore)); } catch { /* archivio non disponibile (modalità privata): l'app funziona lo stesso */ } };
const config = () => (IN_PROVA ? { url: 'demo', chiave: 'x' } : carica('config', {})); // la prova usa l'app senza Notion

let stato = carica('stato', null); // l'ultima risposta di «stato»
let quandoStato = carica('statoQuando', 0); // e quando è arrivata
let offline = false; // l'ultima lettura non è riuscita: i dati sono quelli di prima
const coda = new Coda();
coda.voci = carica('coda', []);
coda.storico = carica('storico', []);
let ridisegna = () => {}; // lo imposta app.js
let inviando = false;

const vista = () => conOggi(applicaOperazioni(stato, coda.voci), giornoLocale(new Date()));
const salvaCoda = () => { salva('coda', coda.voci); salva('storico', coda.storico.slice(0, 20)); };

// Un errore «fisso» (una modifica rifiutata) resta finché non lo chiudi: la lettura successiva non lo cancella.
let erroreFisso = false;
function mostraErrore(testo, fisso = false) {
  erroreFisso = !!testo && fisso;
  document.getElementById('errore-testo').textContent = testo;
  document.getElementById('errore').hidden = !testo;
}
const chiudiErrore = () => mostraErrore('');

// Una modifica: si vede subito, parte dopo 30 secondi (o uscendo dall'app) e si annulla finché non è partita.
// `gruppo` lega le operazioni di uno stesso gesto: «Annulla ultimo» le annulla insieme.
function accoda(azione, corpo, descrizione, gruppo) {
  coda.aggiungi({ azione, corpo, descrizione, gruppo }, Date.now());
  salvaCoda();
  ridisegna();
}

function annullaUltimo() {
  const v = coda.annullaUltimo();
  salvaCoda();
  ridisegna();
  return v;
}

function annullaVoce(scarta) {
  coda.togli(scarta);
  salvaCoda();
  ridisegna();
}

async function api(azione, corpo = {}, subito = false, attesa = 30000) {
  const c = config();
  if (c.url === 'demo') return demo(azione, corpo);
  const r = await fetch(c.url, {
    method: 'POST',
    body: JSON.stringify({ chiave: c.chiave, azione, ...corpo }), // niente intestazioni: Apps Script non fa il preflight
    keepalive: subito,
    signal: AbortSignal.timeout(attesa),
  });
  return r.json();
}

async function invia(subito = false) {
  if (inviando || !config().url) return;
  inviando = true;
  let spedite = 0;
  try {
    for (const op of subito ? coda.tutte() : coda.pronte(Date.now())) {
      const r = await api(op.azione, op.corpo, subito);
      if (r.errore === 'chiave') { mostraErrore('Chiave errata: controlla le impostazioni.'); break; }
      if (r.riprova) { mostraErrore(`Lo script è occupato, riprovo tra poco (${String(r.errore || '').slice(0, 120)}).`); break; } // la modifica resta in coda
      if (!r.ok) mostraErrore(`Non salvato: ${op.descrizione}. ${r.errore}`, true);
      if (r.avviso) mostraErrore(r.avviso, true); // salvato, ma qualcosa a valle no (l'Excel su Notion)
      if (op.azione === 'volato' && r.ok && stato) { stato.voli = stato.voli.filter((v) => v.id !== op.corpo.id); salva('stato', stato); } // non ricompare senza spunta mentre rileggo
      coda.inviate([op.id]); // salvata o rifiutata: in tutti e due i casi non si riprova
      salvaCoda();
      spedite++;
    }
    if (spedite) { await aggiorna(); for (const f of ['aggiornaLogbook', 'aggiornaPiani']) if (typeof globalThis[f] === 'function') await globalThis[f](); }
  } catch (err) {
    offline = true;
    ridisegna();
    mostraErrore('Non riesco a raggiungere lo script. Riprovo tra poco.'); // le modifiche restano in coda
  } finally {
    inviando = false;
  }
}

async function aggiorna() {
  if (!config().url) return;
  let r;
  try {
    r = await api('stato');
  } catch (err) {
    if (err instanceof SyntaxError) mostraErrore('Lo script non risponde come previsto: controlla l\'indirizzo e che l\'accesso sia «Chiunque».'); // la pagina non era JSON
    else { offline = true; ridisegna(); } // niente rete: restano i dati di prima, con l'ora a cui sono stati letti
    return;
  }
  offline = false;
  if (r.ok) { stato = r; quandoStato = Date.now(); salva('stato', r); salva('statoQuando', quandoStato); if (!erroreFisso) mostraErrore(''); ridisegna(); }
  else if (r.errore === 'chiave') mostraErrore('Chiave errata: controlla le impostazioni.');
  else mostraErrore('Errore dello script: ' + r.errore);
}

// ---- prova senza Notion: aggiungi ?demo all'indirizzo. I dati stanno in memoria.
let statoDemo = null, logbookDemo = null;
const carteDemo = [['Area Milano', 'Area', 'LILY, LIMB, Pusiano, Erba, Saronno'], ['Como Idroscalo', 'Aeroporto', 'LILY, Como'], ['Milano Bresso', 'Aeroporto', 'LIMB, Bresso, Punto C']]
  .map(([nome, tipo, zone], i) => ({ id: `00000000-0000-4000-8000-00000000070${i}`, versione: '1', nome: `${nome} (di prova)`, tipo, zone, edizione: i === 1 ? giornoLocale(new Date()) : '2019-08-23', nota: '' }));
const pianiDemo = { '00000000-0000-4000-8000-000000000601': { id: '00000000-0000-4000-8000-000000000601', titolo: 'Como, Pusiano, Como', aereo: 'I-SAAB', data: '2026-12-26', da: 'LILY', a: 'LILY', ias: 75, consumo: 33, carburante: 68, minutiAlternato: 0, persone: 2, pilota: '', colore: 'bianco e blu', oraPartenza: '0830', meteo: '', qnh: '', dec: '3',
  mappa: 'https://skyvector.com', com: [{ nome: 'Como Radio', freq: '121.005' }, { nome: 'Milano Informazioni', freq: '124.925' }], nav: [{ nome: 'VOR Saronno', freq: '113.70' }],
  arrivo: { icao: 'LILY', ubic: 'Como, lago', elev: '200 ft', circuito: 'ammaraggio sul lago', piste: 'lago' }, alt1: { icao: '', ubic: '', elev: '', circuito: '', piste: '' }, alt2: { icao: '', ubic: '', elev: '', circuito: '', piste: '' },
  tratte: [{ punto: 'Pusiano', quota: 2500, rm: '100', dist: '8', tempo: '', nota: 'Attenzione agli alianti. Tieni il lago a sinistra.' }, { punto: 'Erba', quota: 2500, rm: '270', dist: '6', tempo: '', nota: 'Chiama Alzate 123.565.' }, { punto: 'Como', quota: 2500, rm: '300', dist: '9', tempo: '' }], carte: ['00000000-0000-4000-8000-000000000700', '00000000-0000-4000-8000-000000000701'], note: 'Rientro dal lago' } };
// Un giro lungo per provare In volo con tanti punti: nomi veri, rotte e miglia approssimate, non per volare.
pianiDemo['00000000-0000-4000-8000-000000000602'] = { ...pianiDemo['00000000-0000-4000-8000-000000000601'], id: '00000000-0000-4000-8000-000000000602', titolo: 'Giro dei laghi, 26 punti (prova)', carburante: 110, note: '',
  tratte: [['Cernobbio', 1500, '005', '2', ''], ['Argegno', 1500, '015', '6', ''], ['Bellagio', 2000, '060', '6', 'Prova: nota corta.'], ['Menaggio', 2000, '330', '2', ''], ['Gravedona', 2500, '015', '8', ''],
    ['Colico', 2500, '100', '3', ''], ['Bellano', 2500, '205', '6', ''], ['Lecco', 2500, '160', '12', 'Prova: una nota più lunga, per vedere come sta su due righe nella tenda.'], ['Pusiano', 2500, '240', '5', ''], ['Erba', 2500, '260', '3', ''],
    ['Cantù', 2000, '220', '6', ''], ['Saronno', 2000, '205', '8', 'Prova: cambia frequenza.'], ['Tradate', 2000, '310', '7', ''], ['Varese', 2500, '330', '7', ''], ['Gavirate', 2500, '285', '5', ''],
    ['Laveno', 2500, '310', '6', ''], ['Luino', 2500, '040', '8', ''], ['Cannobio', 3000, '330', '4', ''], ['Verbania', 2500, '215', '10', ''], ['Stresa', 2500, '195', '3', ''],
    ['Orta', 3000, '225', '7', 'Prova: controlla la quota.'], ['Arona', 2500, '105', '7', ''], ['Sesto Calende', 2000, '115', '4', ''], ['Comabbio', 2000, '040', '3', ''], ['Malnate', 2000, '075', '8', ''],
    ['Como', 1500, '080', '8', '']].map(([punto, quota, rm, dist, nota]) => ({ punto, quota, rm, dist, tempo: '', nota })) };
// Galleria di prova: disegni al posto delle foto, nomi inventati. Un file scelto resta nel telefono: l'invio è finto, un pezzo ogni tanto.
let fotoDemo = null;
const inviiDemo = {};
function demoFoto(azione, corpo) {
  fotoDemo ||= [['da solo', 11, '2026-10-04'], ['Giulia', 5, '2026-08-22'], ['Giulia e Luca', 4, '2026-08-09'], ['Nonna', 7, '2026-05-17'], ['Nonna 2', 6, '2025-09-13'], ['da solo', 9, '2025-04-02'], ['Luca', 8, '2024-08-18'], ['', 2, '2024-07-06']]
    .flatMap(([persona, quante, quando], g) => Array.from({ length: quante }, (_, i) => { const video = persona && i % 5 === 2, n = (g === 5 ? 11 : 0) + i + 1;
      return { id: `prova-${g}-${i}`, nome: persona ? `${persona} (${n}).${video ? 'mp4' : 'jpg'}` : `IMG-20240706-WA000${n}.jpg`, tipo: video ? 'video/mp4' : 'image/jpeg', peso: video ? 14233932 + g * 7e6 : 2500000 + i * 71000, quando, secondi: video ? 18 + g * 9 : 0, n: g * 11 + i }; }));
  const disegno = (id) => btoa(quadretto((fotoDemo.find((f) => f.id === id) || { n: 1 }).n));
  if (azione === 'foto') return { ok: true, foto: fotoDemo };
  if (azione === 'miniature') return { ok: true, tipo: 'image/svg+xml', miniature: Object.fromEntries(corpo.ids.map((id) => [id, disegno(id)])) };
  if (azione === 'fotoIntera') return { ok: true, tipo: 'image/svg+xml', dati: disegno(corpo.id), completo: true };
  const v = (inviiDemo[corpo.id] ||= { ...corpo, ricevuti: 0 }), arrivata = fotoDemo.find((f) => f.id === 'nuova-' + corpo.id);
  if (azione === 'fotoInizio') return { ok: true, completo: !!arrivata || v.ricevuti >= v.peso, ricevuti: v.ricevuti };
  if (azione === 'fotoPezzo') { v.ricevuti = corpo.da + atob(corpo.dati).length; return { ok: true, completo: v.ricevuti >= corpo.peso, ricevuti: v.ricevuti }; }
  if (!arrivata) fotoDemo.push({ id: 'nuova-' + corpo.id, nome: `${corpo.persona} (${prossimoNumero(fotoDemo.map((f) => f.nome), corpo.persona)}).${v.tipo.startsWith('video/') ? 'mp4' : 'jpg'}`, tipo: v.tipo, peso: v.peso, quando: giornoLocale(new Date(corpo.quando)), secondi: 0, n: 1 });
  return { ok: true, foto: fotoDemo.find((f) => f.id === 'nuova-' + corpo.id) };
}
function demo(azione, corpo) {
  if (/^(foto|miniature)/.test(azione)) return new Promise((ok) => setTimeout(() => ok(demoFoto(azione, corpo)), 350)); // un po' d'attesa, come la rete
  const oggi = giornoLocale(new Date());
  if (!statoDemo) {
    const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const persone = [{ id: id(1), nome: 'Alessandro' }, { id: id(2), nome: 'Martina' }, { id: id(3), nome: 'Papà' }, { id: id(4), nome: 'Roberto' }];
    const dove = (g) => quandoDa(piuGiorni(oggi, g), '10:00');
    statoDemo = {
      ok: true, oggi, persone, pilota: 'Mario Rossi',
      regole: [
        { id: id(20), regola: 'Volo mensile', ultimoVolo: piuGiorni(oggi, -25), volaEntro: piuGiorni(oggi, 5), scadenza: piuGiorni(oggi, 11), stato: 'Da fare', margine: 6 },
        { id: id(21), regola: 'Volo mensile Venegono', ultimoVolo: piuGiorni(oggi, -10), volaEntro: piuGiorni(oggi, 20), scadenza: piuGiorni(oggi, 26), stato: 'Da fare', margine: 6 },
      ],
      voli: [
        { id: id(10), titolo: 'Volo con Alessandro e Martina', quando: dove(3), luogo: 'Como', passeggeri: [persone[0], persone[1]], stato: 'organizzato',
          nota: 'Portare le giacche: sul lago fa freddo. Decollo dopo il briefing, controllare meteo e vento la sera prima.', calendario: 'https://calendar.google.com' },
        { id: id(11), titolo: 'Volo con papà', quando: dove(10).replace('10:00', '15:00'), luogo: 'Venegono', passeggeri: [persone[2]], stato: 'organizzato', nota: '', calendario: '' },
        { id: id(13), titolo: 'Volo con Roberto', quando: dove(8), luogo: 'Como', passeggeri: [persone[3]], stato: 'organizzato', nota: '', calendario: '' },
        { id: id(14), titolo: 'DC: Volo di controllo', quando: dove(14), luogo: 'Como', passeggeri: [], stato: 'organizzato', nota: 'Ripasso procedure', calendario: '' },
        { id: id(12), titolo: 'Volo con la mamma di Roberto', quando: '', luogo: '', passeggeri: [persone[3]], stato: 'da organizzare', nota: 'Chiedere quando è libera', calendario: '' },
      ],
      scadenze: [
        { id: id(30), documento: 'Visita medica', rilasciata: piuGiorni(oggi, -160), rinnovo: piuGiorni(oggi, 205), stato: 'Valido', nota: '' },
        { id: id(31), documento: 'Licenza PPL', rilasciata: '', rinnovo: piuGiorni(oggi, 40), stato: 'In scadenza', nota: 'Serve il rinnovo con l\'istruttore' },
      ],
      eventi: [
        { id: id(40), titolo: 'Cena con i nonni', quando: dove(1).replace('10:00', '20:00'), esame: false },
        { id: id(41), titolo: 'Esame di Fisica', quando: piuGiorni(oggi, 9), esame: true },
        { id: id(43), titolo: 'Consegna relazione (scadenza di studio)', quando: piuGiorni(oggi, 12), esame: true },
        { id: id(42), titolo: 'Concerto', quando: dove(20).replace('10:00', '21:00'), esame: false },
      ],
    };
  }
  if (azione === 'aerei') return { ok: true, aerei: AEREI.map((reg) => ({ reg, tipo: clubDiAereo(reg) === 'Como' ? (reg === 'I-GNHR' ? 'C-172 M' : 'C-172 IDRO') : '', ias: 75, consumo: 33, vista: true, club: clubDiAereo(reg), radio: clubDiAereo(reg) === 'Como' ? 'Como Radio' : '', freq: clubDiAereo(reg) === 'Como' ? '121.005' : '' })) };
  if (azione === 'piani') return { ok: true, piani: Object.values(pianiDemo).map((x) => ({ id: x.id, titolo: x.titolo, data: x.data, aereo: x.aereo, da: x.da, a: x.a, segnato: !!x.segnato })) };
  if (azione === 'piano') return pianiDemo[corpo.id] ? { ok: true, piano: JSON.parse(JSON.stringify(pianiDemo[corpo.id])) } : { ok: false, errore: 'piano non trovato' };
  if (azione === 'salvaPiano') { pianiDemo[corpo.id] = { ...corpo.piano, id: corpo.id, segnato: (pianiDemo[corpo.id] || {}).segnato }; return { ok: true }; }
  if (azione === 'segnaPiano') { if (pianiDemo[corpo.id]) pianiDemo[corpo.id].segnato = corpo.segnato; return { ok: true }; }
  if (azione === 'eliminaPiano') { delete pianiDemo[corpo.id]; return { ok: true }; }
  if (azione === 'grafici') {
    if (window.PIUMETTE_GRAFICI) return { ok: true, ...window.PIUMETTE_GRAFICI }; // l'anteprima porta i grafici veri, disegnati con voli inventati
    const svg = (titolo, barre) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><rect width="320" height="160" fill="#fff"/><text x="12" y="22" font-family="sans-serif" font-size="14" font-weight="bold">${titolo}</text>${barre.map((b, i) => `<rect x="${24 + i * 40}" y="${140 - b * 1.1}" width="28" height="${b * 1.1}" fill="#1f5fbf"/>`).join('')}</svg>`);
    return { ok: true, aggiornati: '132 voli. Grafici di prova: i veri si aggiornano da soli.', gruppi: [
      { titolo: 'Ore', immagini: [{ didascalia: 'Ore: per anno', url: svg('Ore per anno', [20, 45, 60, 80, 40, 55, 70]) }, { didascalia: 'Ore: per aereo', url: svg('Ore per aereo', [90, 70, 50, 30, 20]) }] },
      { titolo: 'Quando', immagini: [{ didascalia: 'Quando: fascia oraria', url: svg('A che ora decolli', [10, 30, 60, 20, 50, 40]) }] }] };
  }
  if (azione === 'meteo') {
    const giorno = (n, v, r, vis, p, sem, visFonte = 'Windy', note = [], colore = 'verde', kmWindy = vis) => ({ giorno: piuGiorni(oggi, n), vento: v, raffiche: r, visibilitaKm: vis, visibilitaColore: colore, note, pioggiaMm: p, nuvole: 40, semaforo: sem,
      fonti: { vento: 'MeteoSwiss', raffiche: 'MeteoSwiss', pioggia: p ? 'Windy' : 'MeteoSwiss e Windy', nuvole: 'Windy', visibilita: visFonte },
      valori: [{ fonte: 'MeteoSwiss', vento: v, raffiche: r, pioggiaMm: p ? p - 0.5 : 0, nuvole: 25 }, { fonte: 'Windy', vento: v - 1, raffiche: r - 2, pioggiaMm: p, nuvole: 40, visibilitaKm: kmWindy }] });
    const previsione = [giorno(0, 4, 7, 10, 0, 'verde', 'METAR Lugano Agno', ['Windy: foschia tra le 8 e le 10, fino a 1,8 km. Il METAR di adesso dice di no.'], 'verde', 27), giorno(1, 3, 6, 9, 0, 'giallo', 'Windy', ['Windy: foschia tra le 8 e le 11, fino a 1,1 km.', 'TAF Lugano Agno: 10 km o più tra le 8 e le 13.'], 'giallo'),
      giorno(2, 14, 26, 10, 2.5, 'rosso'), giorno(3, 4, 9, 1, 0, 'rosso', 'Windy', ['Windy: foschia tra le 8 e le 18, fino a 0,8 km.', 'TAF Lugano Agno: sotto i 5 km tra le 8 e le 12, fino a 0,6 km.'], 'rosso'), giorno(4, 4, 8, 20, 0, 'verde')];
    return { ok: true, previsione: { Como: previsione, Venegono: previsione }, metar: [
      { icao: 'LIMC', nome: 'Milano Malpensa', cat: 'MVFR', vento: 'variabile 2 kt', visibilitaKm: 5, fenomeni: 'foschia', nuvole: 'coperto a 1400 ft', temp: 8, qnh: 998, raw: 'METAR LIMC 201420Z VRB02KT 5000 BR OVC014 08/07 Q0998 NOSIG', taf: 'TAF LIMC 201100Z 2012/2118 VRB05KT 5000 BR BKN014 BECMG 2018/2020 1500 BR TEMPO 2102/2108 0300 FG VV001', ora: '15:20',
        tafIt: [{ quando: 'Da dom 20 13:00 a lun 21 19:00', testo: 'vento variabile 5 kt, visibilità 5 km, foschia, molto nuvoloso a 1400 ft' }, { quando: 'Cambia tra dom 20 19:00 e dom 20 21:00', testo: 'visibilità 1,5 km, foschia' }, { quando: 'A tratti tra lun 21 03:00 e lun 21 09:00', testo: 'visibilità 300 m, nebbia, cielo invisibile, visibilità verticale 100 ft' }] },
      { icao: 'LIML', nome: 'Milano Linate', cat: 'VFR', vento: '280° 12 kt, raffiche 22', visibilitaKm: 10, fenomeni: '', nuvole: 'nessuna nube significativa', temp: 9, qnh: 1015, raw: 'METAR LIML 201420Z 28012G22KT CAVOK 09/04 Q1015', taf: '', tafIt: [], ora: '15:20' },
      { icao: 'LSZA', nome: 'Lugano Agno', cat: 'VFR', vento: 'variabile 3 kt', visibilitaKm: 10, fenomeni: '', nuvole: 'nubi sparse a 5000 ft', temp: 6, qnh: 1012, raw: 'METAR LSZA 201420Z VRB03KT 9999 SCT050 06/05 Q1012', taf: 'TAF LSZA 201100Z 2012/2112 VRB03KT 9999 SCT050', ora: '15:20', tafIt: [{ quando: 'Da dom 20 13:00 a lun 21 13:00', testo: 'vento variabile 3 kt, visibilità 10 km o più, nubi sparse a 5000 ft' }] }] };
  }
  if (azione === 'cartine') return { ok: true, url: 'https://www.notion.com', cartine: carteDemo };
  if (azione === 'cartina') { // un PDF inventato di due pagine, fatto con lo stesso strumento dei PDF dell'app
    const nome = carteDemo.find((c) => c.id === corpo.id).nome, pagine = [1, 2].map((n) => {
      const f = new Foglio(420, 595); f.testo(24, 40, nome, { f: 'B' }); f.testo(24, 60, `CARTINA DI PROVA, pagina ${n}: non usare per volare`);
      for (let i = 0; i < 9; i++) { f.linea(24, 90 + i * 55, 396, 90 + i * 55); f.linea(24 + i * 46.5, 90, 24 + i * 46.5, 530); }
      f.linea(60, 480, 340, 140); f.testo(200, 300, 'Lago di prova'); f.testo(300, 150, 'Punto A'); f.testo(70, 500, 'Punto B');
      return f;
    });
    return { ok: true, dati: btoa(Array.from(pdfDaFogli(pagine), (x) => String.fromCharCode(x)).join('')) };
  }
  if (azione === 'logbook') {
    logbookDemo ||= [{ id: '00000000-0000-4000-8000-000000000501', quando: quandoDa(piuGiorni(oggi, -30), '10:00'), da: 'LILY', a: 'LILY', aereo: 'I-GDRX', modello: 'C-172 IDRO', minuti: 45, ruolo: 'PIC', istruttore: '', decolli: 1, ammaraggi: 1, partenza: '10:00', arrivo: '10:45', nota: '', tachOn: 100, tachOff: 100.45, carburante: 80, otov: 2310.5 },
      { id: '00000000-0000-4000-8000-000000000502', quando: quandoDa(piuGiorni(oggi, -60), '15:00'), da: 'LILY', a: 'LIMB', aereo: 'I-SAAB', modello: 'C-172 IDRO', minuti: 52, ruolo: 'Duale', istruttore: 'M. Russo', decolli: 1, ammaraggi: 1, partenza: '15:00', arrivo: '15:52', nota: 'Controllo annuale', tachOn: 99, tachOff: 99.52, carburante: null, otov: null },
      { id: '00000000-0000-4000-8000-000000000503', quando: quandoDa(piuGiorni(oggi, -14), '09:00'), da: 'LILN', a: 'LILN', aereo: 'I-ISEB', modello: '', minuti: 54, ruolo: 'PIC', istruttore: '', decolli: 1, ammaraggi: 1, partenza: '09:00', arrivo: '09:54', nota: '', tachOn: 120, tachOff: 120.54, carburante: null, otov: null }];
    return { ok: true, logbook: JSON.parse(JSON.stringify(logbookDemo)) };
  }
  if (/Logbook$/.test(azione)) { logbookDemo = applicaLogbook(logbookDemo || (demo('logbook'), logbookDemo), [{ azione, corpo }]); return { ok: true }; }
  if (azione === 'excel') return { ok: false, errore: 'nella prova non c\'è il tuo file su Notion' };
  if (azione === 'stato') return JSON.parse(JSON.stringify(statoDemo));
  if (azione === 'volato') { statoDemo.voli = statoDemo.voli.filter((v) => v.id !== corpo.id); return { ok: true }; }
  statoDemo = { ...applicaOperazioni(statoDemo, [{ azione, corpo }]), ok: true };
  return { ok: true };
}

// ---- DOM
const $ = (id) => document.getElementById(id);
function h(tag, attrs = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? (k.startsWith('aria-') ? 'true' : '') : v);
  }
  e.append(...figli.flat(Infinity).filter((f) => f != null && f !== false));
  return e;
}
// Icone a tratto (i simboli stanno in index.html).
const icona_ = (id) => `<svg class="i" aria-hidden="true"><use href="#${id}"/></svg>`;
const PENNA = icona_('penna'), CESTINO = icona_('cestino'), NOTA = icona_('nota'), PIU = icona_('piu'), CALENDARIO = icona_('calendario'), SPUNTA = icona_('spunta'), LINK = icona_('link'), ORGANIGRAMMA = icona_('i-organigramma'), VENTO = icona_('i-vento'), OCCHIO = icona_('i-occhio'), PIOGGIA = icona_('i-pioggia'), NUVOLA = icona_('i-nuvola'), AVVISO = icona_('i-avviso'), OMINO = icona_('i-omino'), BANDIERA_IT = icona_('i-bandiera-it'), MAPPA = icona_('i-mappa'), AEREO = icona_('i-aereo'), FRECCIA = icona_('i-freccia'), QUOTA = icona_('i-quota'), BUSSOLA = icona_('i-bussola'), VELOCITA = icona_('i-velocita'), PAUSA = icona_('i-pausa'), INDIETRO = icona_('i-indietro'), RUOTA = icona_('i-ruota'), OROLOGIO = icona_('i-orologio'), PLAY = icona_('i-play').replace('class="i"', 'class="i pieno"'), SU = icona_('i-su');
const icona = (html) => { const s = document.createElement('span'); s.innerHTML = html; return s.firstChild; };
// Una finestra aperta senza dare il fuoco a nessun campo: la tastiera del telefono non deve comparire da sola.
function apriFinestra(d) {
  d.setAttribute('tabindex', '-1');
  d.setAttribute('autofocus', '');
  if (!d.isConnected) document.body.append(d);
  d.showModal();
  d.focus({ preventScroll: true }); // il fuoco va alla finestra, non al primo campo
}
// La nota è un campo che cresce con il testo fino a un tetto, poi scorre: la finestra non si rompe con note lunghe.
function adattaNota(t) {
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight + 2, Math.round(innerHeight * 0.38)) + 'px';
}

// replaceChildren scriverebbe «null» al posto dei figli vuoti: li togliamo, come fa h().
const _sostituisci = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...figli) { return _sostituisci.apply(this, figli.flat(Infinity).filter((f) => f != null && f !== false)); };
