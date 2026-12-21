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
const SITI_METEO = [['3B Meteo', 'https://www.3bmeteo.com/meteo/como'], ['MeteoSvizzera', 'https://www.meteosvizzera.admin.ch/'], ['Windy', 'https://www.windy.com/45.808/9.090?45.808,9.090,10'],
  ['Webcam Como', 'https://www.windy.com/45.808/9.090?webcams,45.808,9.090,11'], ['Webcam Venegono', 'https://www.windy.com/45.741/8.890?webcams,45.741,8.890,11']];

const tessera = (icona_, misura, valore, testo, sotto, colore = coloreMeteo(misura, valore)) => h('div', { class: 'tessera', 'data-c': colore }, icona(icona_), h('strong', {}, testo), h('span', {}, sotto));

function giornoMeteo(g, club) {
  return h('div', { class: 'giorno-meteo', 'data-c': g.semaforo },
    h('h3', {}, `${maiuscola(dataIt(g.giorno, { weekday: 'long', day: 'numeric', month: 'long' }))}: ${GIUDIZIO[g.semaforo]}`),
    h('div', { class: 'tessere' },
      tessera(VENTO, 'vento', g.raffiche, `${g.vento} kt`, `raffiche ${g.raffiche}`, coloreVento(club, g.vento, g.raffiche)),
      tessera(OCCHIO, 'visibilita', g.visibilitaKm, `${g.visibilitaKm} km`, 'visibilità'),
      tessera(PIOGGIA, 'pioggia', g.pioggiaMm, `${virgola(g.pioggiaMm)} mm`, 'pioggia'),
      tessera(NUVOLA, 'nuvole', g.nuvole, `${g.nuvole}%`, 'nuvole')));
}

function cartaStazione(m) {
  return h('div', { class: 'stazione' },
    h('div', { class: 'testa-stazione' }, h('strong', {}, `${m.icao} ${m.nome.split(/[,/]/)[0].replace(/ Arpt.*/, '')}`), m.cat ? h('span', { class: 'pillola ' + (CATEGORIA[m.cat] || 'neutra') }, m.cat) : null),
    h('div', { class: 'meta' }, `Alle ${m.ora}: vento ${m.vento}. Visibilità ${m.visibilitaKm} km. Nuvole ${m.nuvole}. ${m.temp}°C, QNH ${m.qnh}.`),
    h('details', {}, h('summary', {}, 'METAR e TAF'), h('p', { class: 'raw' }, m.raw), m.taf ? h('p', { class: 'raw' }, m.taf) : null));
}

function disegnaMeteo() {
  const ora = new Date(meteoQuando).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  $('s-meteo').replaceChildren(
    h('div', { class: 'link-meteo' }, SITI_METEO.map(([nome, href]) => h('a', { class: 'link', href, target: '_blank', rel: 'noopener' }, icona(LINK), nome))),
    h('div', { class: 'testa-sezione' }, h('p', { class: 'meta', style: 'margin:0' }, meteo ? `Letto alle ${ora}. I colori sono indicativi: vento, visibilità e pioggia di giorno.` : 'Nessun dato ancora.'),
      h('button', { type: 'button', onclick: aggiornaMeteo }, 'Aggiorna')),
    meteo ? [...Object.entries(meteo.previsione).map(([club, giorni]) => h('div', { class: 'parte', 'data-club': club }, h('h2', {}, `Previsione ${club}`), giorni.map((g) => giornoMeteo(g, club)))),
      h('div', { class: 'parte' }, h('h2', {}, 'Adesso nei campi vicini'), meteo.metar.map(cartaStazione))]
      : h('p', { class: 'tenue' }, config().url ? 'Carico il meteo…' : 'Collega lo script nelle impostazioni.'));
}
