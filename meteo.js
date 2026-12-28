// Scheda Meteo: previsione dei prossimi giorni per Como e Venegono e il tempo di adesso a Malpensa, Linate, Bergamo e Lugano (METAR e TAF).
// I dati li prepara lo script (gas/Meteo.gs); senza rete restano gli ultimi, con l'ora a cui sono stati letti.
let meteo = carica('meteo', null);
let meteoQuando = carica('meteoQuando', 0);

async function aggiornaMeteo() {
  if (!config().url) return;
  try {
    const r = await api('meteo');
    if (r.ok) { meteo = r; meteoQuando = Date.now(); salva('meteo', r); salva('meteoQuando', meteoQuando); ridisegna(); }
    else mostraErrore('Meteo non disponibile: ' + r.errore);
  } catch (err) { /* senza rete restano i dati di prima */ }
}

const GIUDIZIO = { verde: 'Buono', giallo: 'Attenzione', rosso: 'Sconsigliato' };
const CATEGORIA = { VFR: 'verde', MVFR: 'giallo', IFR: 'rosso', LIFR: 'rosso' };
// Siti di meteo e webcam (si aprono fuori dall'app).
const SITI_METEO = [['3B Meteo', 'https://www.3bmeteo.com/meteo/como'], ['MeteoSvizzera', 'https://search.ch/meteo/como'], ['Windy', 'https://www.windy.com/45.808/9.090?45.808,9.090,10'],
  ['Webcam Como', 'https://www.windy.com/45.808/9.090?webcams,45.808,9.090,11'], ['Webcam Venegono', 'https://www.windy.com/45.741/8.890?webcams,45.741,8.890,11']];

// La pagina di 3B Meteo di quel giorno: l'app non ne legge i dati (le loro condizioni lo vietano), te la apre.
const PAGINE_3B = { Como: 'como', Venegono: 'venegono+inferiore' };
function pagina3B(club, giorno) {
  const n = giorniTra(giornoLocale(new Date()), giorno);
  return `https://www.3bmeteo.com/meteo/${PAGINE_3B[club]}${n > 0 ? '/' + n : ''}`;
}
const kmMeteo = (km) => (km == null ? '-' : km >= 10 ? '10+ km' : `${virgola(km)} km`);
const tessera = (icona_, testo, sotto, colore) => h('div', { class: 'tessera', 'data-c': colore }, icona(icona_), h('strong', {}, testo), h('span', {}, sotto));
// Una carta piegata a fisarmonica: si tocca e le pieghe si stendono una sotto l'altra. `pieghe`: il contenuto di ognuna.
const piega = (contenuto) => h('div', { class: 'piega' }, h('div', {}, contenuto));
function fisarmonica(attrs, davanti, pieghe) {
  const e = h('details', { ...attrs, class: 'fisarmonica ' + attrs.class }, h('summary', {}, davanti, h('span', { class: 'pieghetta', 'aria-hidden': 'true' })), h('div', { class: 'pieghe' }, pieghe));
  e.querySelectorAll('.piega').forEach((p, i) => p.classList.toggle('dentro', i % 2 === 1)); // una piega verso di te, una in dentro
  return e;
}

// Le due fonti affiancate, una riga per piega; in evidenza il valore che si vede nel riquadro.
function tabellaFonti(g) {
  const valori = g.valori || [], f = g.fonti || {}; // i dati letti prima di questa versione non hanno le fonti
  if (!valori.length) return piega('Fonti non indicate: tocca Aggiorna.');
  const cella = (testo, ruolo, usato) => h('span', { role: ruolo, class: usato ? 'usato' : null }, testo), riga = (celle) => h('div', { class: 'piega', role: 'row' }, h('div', { class: 'riga-fonti' }, celle));
  const righe = [['Vento', (v) => `${v.vento} kt`, f.vento], ['Raffiche', (v) => `${v.raffiche} kt`, f.raffiche], ['Pioggia', (v) => `${virgola(v.pioggiaMm)} mm`, f.pioggia], ['Nuvole', (v) => `${v.nuvole}%`, f.nuvole], ['Visibilità', (v) => kmMeteo(v.visibilitaKm), f.visibilita]];
  return [h('div', { role: 'table', 'aria-label': 'Valori delle fonti' },
    riga([cella('', 'cell'), valori.map((v) => cella(v.fonte, 'columnheader'))]),
    righe.map(([nome, dato, fonte]) => riga([cella(nome, 'rowheader'), valori.map((v) => cella(dato(v), 'cell', (fonte || '').includes(v.fonte)))])),
    /^METAR/.test(f.visibilita || '') ? riga([cella('Adesso', 'rowheader'), h('span', { role: 'cell', class: 'usato larga' }, `${kmMeteo(g.visibilitaKm)}, ${f.visibilita}`)]) : null),
  piega([h('span', { class: 'usato' }, 'In evidenza'), ' il valore che vedi nel riquadro.'])];
}

function giornoMeteo(g, club) {
  return fisarmonica({ class: 'giorno-meteo', 'data-c': g.semaforo }, [
    h('h3', {}, `${maiuscola(dataIt(g.giorno, { weekday: 'long', day: 'numeric', month: 'long' }))}: ${GIUDIZIO[g.semaforo]}`),
    h('div', { class: 'tessere' },
      tessera(VENTO, `${g.vento} kt`, `raffiche ${g.raffiche}`, coloreVento(club, g.vento, g.raffiche)),
      tessera(OCCHIO, kmMeteo(g.visibilitaKm), 'visibilità', g.visibilitaColore || coloreMeteo('visibilita', g.visibilitaKm)), // il colore lo decide lo script (Windy, METAR e TAF insieme)
      tessera(PIOGGIA, `${virgola(g.pioggiaMm)} mm`, 'pioggia', coloreMeteo('pioggia', g.pioggiaMm)),
      tessera(NUVOLA, `${g.nuvole}%`, 'nuvole', coloreMeteo('nuvole', g.nuvole)))],
  [(g.note || []).map(piega), tabellaFonti(g),
    piega(h('a', { class: 'link-3b', href: pagina3B(club, g.giorno), target: '_blank', rel: 'noopener' }, icona(LINK), '3B Meteo di questo giorno'))]);
}

function cartaStazione(m) {
  const cielo = [m.fenomeni, m.nuvole].filter(Boolean).join(', ');
  return h('div', { class: 'stazione' },
    h('div', { class: 'testa-stazione' }, h('strong', {}, m.nome, h('span', { class: 'icao' }, m.icao)), m.cat ? h('span', { class: 'pillola ' + (CATEGORIA[m.cat] || 'neutra') }, m.cat) : null),
    h('div', { class: 'meta' }, `METAR delle ${m.ora}: vento ${m.vento}. Visibilità ${m.visibilitaKm >= 10 ? '10 km o più' : virgola(m.visibilitaKm) + ' km'}. ${maiuscola(cielo)}. ${m.temp}°C, QNH ${m.qnh}.`),
    (m.tafIt || []).length ? h('div', { class: 'taf' }, h('h4', {}, 'TAF, previsione dell\'aeroporto'), h('dl', {}, m.tafIt.map((r) => [h('dt', {}, r.quando), h('dd', {}, r.testo)]))) : h('p', { class: 'meta' }, 'TAF non disponibile.'),
    h('details', {}, h('summary', {}, 'Testo originale'), h('p', { class: 'raw' }, m.raw), m.taf ? h('p', { class: 'raw' }, m.taf) : null));
}

function disegnaMeteo() {
  const ora = new Date(meteoQuando).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  $('s-meteo').replaceChildren(
    h('div', { class: 'link-meteo' }, SITI_METEO.map(([nome, href]) => h('a', { class: 'link', href, target: '_blank', rel: 'noopener' }, icona(LINK), nome))),
    h('div', { class: 'testa-sezione' }, h('p', { class: 'meta', style: 'margin:0' }, meteo ? `Letto alle ${ora}. I colori sono indicativi: vento, visibilità e pioggia di giorno.` : 'Nessun dato ancora.'),
      h('button', { type: 'button', onclick: aggiornaMeteo }, 'Aggiorna')),
    meteo ? [...Object.entries(meteo.previsione).map(([club, giorni]) => h('div', { class: 'parte', 'data-club': club }, h('h2', {}, `Previsione ${club}`), giorni.map((g) => giornoMeteo(g, club)))),
      fisarmonica({ class: 'fonti-meteo' }, h('h3', {}, 'Da dove leggo i dati'), [
        ['MeteoSvizzera', 'vento, raffiche, pioggia e nuvole (modello ICON-CH).'], ['Windy', 'le stesse misure e la visibilità (ECMWF, il modello che Windy mostra).'],
        ['METAR e TAF', 'visibilità di adesso e delle prossime ore, da Lugano e Malpensa (aviationweather.gov).'], ['3B Meteo', 'non permette alle app di leggere i suoi dati: apri la pagina del giorno dal suo tasto.'],
        ['Come arrivano', 'MeteoSvizzera e Windy da Open-Meteo, che ripubblica i loro dati aperti.'], ['Se non concordano', 'vale il valore più alto, il più prudente. Il rosso per la visibilità vuole due fonti d\'accordo.']]
        .map(([nome, cosa]) => piega([h('strong', {}, nome), h('br'), cosa]))),
      h('div', { class: 'parte' }, h('h2', {}, 'METAR e TAF vicini'), meteo.metar.map(cartaStazione))]
      : h('p', { class: 'tenue' }, config().url ? 'Carico il meteo…' : 'Collega lo script nelle impostazioni.'));
}
