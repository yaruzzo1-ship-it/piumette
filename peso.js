// Scheda Peso: scegli l'aereo, scrivi kg per posto e litri di carburante, e il grafico dell'inviluppo dice se puoi partire.
// I dati dei sei aerei di Como stanno in pesi.js (generato dall'Excel); i conti in logic.js (calcolaPeso).
let peso = carica('peso', { aereo: 'I-SAAB', valori: {} });
let risultatoPeso = null; // il blocco che cambia mentre scrivi

const valoriPeso = () => Object.fromEntries(Object.entries(peso.valori).map(([k, v]) => [k, Number(String(v).replace(',', '.')) || 0]));
const intero = (n) => Math.round(n).toLocaleString('it-IT');

// Inviluppo del peso e del baricentro con il punto di carico.
function graficoPeso(a, r) {
  const W = 340, H = 256, sx0 = 44, sy0 = 38;
  const xs = a.inviluppo.map((p) => p[0]), ys = a.inviluppo.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs, r.cg) - 1), x1 = Math.ceil(Math.max(...xs, r.cg) + 1);
  const y0 = Math.floor((Math.min(...ys) - 100) / 100) * 100, y1 = Math.ceil((Math.max(...ys, r.pesoLb) + 100) / 100) * 100;
  const X = (x) => sx0 + ((x - x0) / (x1 - x0)) * (W - sx0 - 10), Y = (y) => H - sy0 - ((y - y0) / (y1 - y0)) * (H - sy0 - 10);
  const punti = a.inviluppo.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const tx = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i).filter((x) => (x - x0) % Math.ceil((x1 - x0) / 6) === 0);
  const ty = Array.from({ length: (y1 - y0) / 100 + 1 }, (_, i) => y0 + i * 100).filter((_, i) => i % Math.ceil((y1 - y0) / 100 / 5) === 0);
  return icona(`<svg class="grafico-peso" viewBox="0 0 ${W} ${H}" role="img" aria-label="Inviluppo di peso e baricentro: baricentro ${r.cg.toFixed(1)} pollici, peso ${intero(r.pesoLb)} libbre, ${r.ok ? 'dentro' : 'fuori'} i limiti">
    ${tx.map((x) => `<line class="griglia" x1="${X(x)}" x2="${X(x)}" y1="${Y(y0)}" y2="${Y(y1)}"/>`).join('')}${ty.map((y) => `<line class="griglia" x1="${X(x0)}" x2="${X(x1)}" y1="${Y(y)}" y2="${Y(y)}"/>`).join('')}
    <polygon class="inviluppo" points="${punti}"/>
    ${tx.map((x) => `<text x="${X(x)}" y="${H - 22}" text-anchor="middle">${x}</text>`).join('')}
    ${ty.map((y) => `<text x="${sx0 - 6}" y="${Y(y) + 3}" text-anchor="end">${y}</text>`).join('')}
    <text x="${W / 2}" y="${H - 5}" text-anchor="middle" class="asse">braccio (pollici)</text>
    <text transform="translate(11 ${(H - sy0 + 10) / 2}) rotate(-90)" text-anchor="middle" class="asse">peso (libbre)</text>
    <line class="mira" x1="${X(r.cg)}" x2="${X(r.cg)}" y1="${Y(y0)}" y2="${Y(r.pesoLb)}"/><line class="mira" x1="${X(x0)}" x2="${X(r.cg)}" y1="${Y(r.pesoLb)}" y2="${Y(r.pesoLb)}"/>
    <circle class="carico ${r.ok ? 'ok' : 'no'}" cx="${X(r.cg)}" cy="${Y(r.pesoLb)}" r="7"/></svg>`);
}

// L'aeroplano di profilo: davanti carburante e piloti, dietro passeggero e bagagli 1, in coda bagagli 2. Blu per Como (acqua), terra per Venegono; galleggianti per gli idrovolanti, una ruota (la coppia, di lato) per gli altri.
function profiloAereo(a, v) {
  const val = (id) => v[id] || 0, galleggianti = /idro|anfib/i.test(`${a.modello} ${datiAereo(peso.aereo).tipo || ''}`);
  const riga = (x, righe) => righe.map((r, i) => `<text class="zona" x="${x}" y="${156 + i * 14}">${r}</text>`).join('');
  // Il peso delle persone davanti e dietro si segna solo coi colori delle aree: giallo = attenzione, rosso = troppo.
  const dc = (c) => (c ? ` data-c="${c}"` : ''), cDavanti = coloreKg('pilota', val('pilota')), cDietro = coloreKg('pax', val('pax'));
  return icona(`<svg class="profilo" data-club="${clubDiAereo(peso.aereo) || 'Como'}" viewBox="0 0 360 190" role="img" aria-label="Aeroplano visto di lato: davanti carburante e piloti, dietro passeggero e bagagli, in coda i bagagli dell'area 2">
    <rect class="zona-r"${dc(cDavanti)} x="52" y="46" width="84" height="42" rx="8"/><rect class="zona-r"${dc(cDietro)} x="140" y="46" width="80" height="42" rx="8"/><rect class="zona-r" x="258" y="42" width="54" height="34" rx="8"/>
    <path class="corpo" d="M40 70C40 55 70 46 110 46L250 50L316 36L332 36L324 72L250 84L110 88C70 88 40 85 40 70Z" fill-opacity=".12"/>
    <path class="corpo" d="M302 38L314 12L332 12L330 38Z"/><path class="ala" d="M82 36H214"/><path class="ala" d="M120 36L110 60M178 36L190 52"/><path class="elica" d="M34 52V88"/>
    ${galleggianti ? '<path class="corpo" d="M64 104H214Q234 104 240 111Q234 118 214 118H78Q60 118 64 104Z"/><path class="ala" d="M104 88L100 104M190 88L194 104"/>' : '<circle class="ruota" cx="140" cy="104" r="9"/><path class="ala" d="M140 88V95"/>'}
    ${riga(30, ['Carburante ' + val('carb') + ' L', 'Piloti ' + val('pilota') + ' kg'])}${riga(140, ['Dietro ' + val('pax') + ' kg', 'Bagagli 1: ' + val('bag1') + ' kg'])}${riga(252, ['Bagagli 2:', val('bag2') + ' kg'])}</svg>`);
}

function disegnaRisultatoPeso() {
  const a = PESI[peso.aereo], v = valoriPeso(), r = calcolaPeso(a, v);
  const lim = r.limiti ? `tra ${virgola(r.limiti[0].toFixed(1))} e ${virgola(r.limiti[1].toFixed(1))}` : 'fuori dall\'inviluppo';
  const consumo = datiAereo(peso.aereo).consumo || CONSUMO_LH; // litri all'ora per stimare l'autonomia: quello dell'aereo in Notion
  const aut = v.carb > 0 ? oreMinuti(Math.round((litriUtili(v.carb) / consumo) * 60)) : '-';
  const dato = (testo, valore, sotto) => h('div', { class: 'tessera' }, h('span', {}, testo), h('strong', {}, valore), h('span', {}, sotto));
  risultatoPeso.replaceChildren(
    h('div', { class: 'verdetto ' + (r.ok ? 'si' : 'no'), role: 'status' }, icona(r.ok ? SPUNTA : AVVISO),
      h('div', {}, h('strong', {}, r.ok ? 'Puoi partire' : 'Non puoi partire'), r.motivi.map((m) => h('div', { class: 'motivo' }, icona(AVVISO), m)))),
    h('div', { class: 'tessere tre' },
      dato('Peso', `${intero(r.pesoLb)} lb`, `${intero(r.pesoKg)} kg, max ${intero(a.mtow)}`),
      dato('Baricentro', `${virgola(r.cg.toFixed(1))}"`, lim),
      dato('Autonomia', aut, `a ${virgola(consumo)} L/h, ${NON_PESCABILI} L non pescabili`)),
    profiloAereo(a, v), graficoPeso(a, r));
}

function disegnaPeso() {
  const a = PESI[peso.aereo];
  risultatoPeso = h('div', {});
  $('s-peso').replaceChildren(
    h('h2', {}, 'Carico'),
    h('span', { class: 'etichetta' }, 'Aereo'),
    h('div', { class: 'scelta aerei' }, aereiInApp().filter((reg) => PESI[reg]).map((reg) => h('button', { type: 'button', 'data-club': clubDiAereo(reg), 'aria-pressed': String(reg === peso.aereo), onclick: () => { peso.aereo = reg; peso.valori = {}; salva('peso', peso); disegnaPeso(); } }, reg))),
    a.falso ? h('p', { class: 'dati-falsi', role: 'alert' }, icona(AVVISO), 'Attenzione: dati falsi') : null,
    h('p', { class: 'meta' }, `${datiAereo(peso.aereo).tipo || a.modello}. Peso a vuoto ${virgola(a.vuoto.lb)} lb dalla pesata del ${giornoIt(a.pesata)}.`),
    h('div', { class: 'campi griglia' }, a.posti.map((p) => h('label', { for: 'p-' + p.id }, `${p.nome} (${p.unita})`,
      h('input', { id: 'p-' + p.id, inputmode: 'decimal', autocomplete: 'off', value: peso.valori[p.id] ?? '',
        oninput: (e) => { peso.valori[p.id] = e.target.value; salva('peso', peso); disegnaRisultatoPeso(); } })))),
    h('h2', {}, 'Controllo'),
    risultatoPeso,
    h('button', { type: 'button', class: 'secondario', onclick: scaricaPeso }, icona(NOTA), 'Foglio del peso e bilanciamento (PDF)'));
  disegnaRisultatoPeso();
}

function scaricaPeso() {
  const a = PESI[peso.aereo], v = valoriPeso();
  scaricaFile(pdfPeso(peso.aereo, a, v, calcolaPeso(a, v), datiAereo(peso.aereo).tipo || ''), `peso-${peso.aereo}.pdf`);
}
