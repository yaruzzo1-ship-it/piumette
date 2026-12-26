// Fogli da stampare o salvare in PDF dal browser (Stampa, poi «Salva come PDF»): il cosciale compilato e il foglio del peso e bilanciamento.
// I dati scritti «a mano» usano un carattere corsivo di sistema. Le funzioni html* sono pure (provate in tests/stampa.test.js).
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const m = (t) => `<span class="m">${esc(t)}</span>`;
const tr = (...celle) => `<tr>${celle.join('')}</tr>`;
const et = (t, attr = '') => `<td class="e" ${attr}>${esc(t)}</td>`;
const cella = (t, attr = '') => `<td ${attr}>${m(t)}</td>`;
const vuote = (n, colonne) => Array.from({ length: n }, () => tr(...Array(colonne).fill('<td></td>'))).join('');

const CSS_BASE = `*{box-sizing:border-box} body{margin:0;font:11px Arial,Helvetica,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  table{border-collapse:collapse;width:100%;margin-bottom:6mm} td{border:1.5px solid #000;padding:2px 5px;height:7.5mm;vertical-align:bottom}
  .e{font-weight:700;font-size:9px;vertical-align:top} .t{font-weight:700;font-size:12px;background:#eee} .c{text-align:center}
  .m{font-family:"Segoe Print","Bradley Hand","Noteworthy","Chalkboard SE","Comic Sans MS",cursive;font-size:13px;color:#16307a}`;
const CSS_COSCIALE = `@page{size:A4 landscape;margin:8mm} ${CSS_BASE}
  .pagina{display:flex;gap:8mm;height:192mm;page-break-after:always} .pagina:last-child{page-break-after:auto} .sx{flex:0 0 38%} .dx{flex:1}
  .pagina:first-child .dx td{height:13mm}
  .diag{background:linear-gradient(to top right,transparent calc(50% - .8px),#000 50%,transparent calc(50% + .8px))} .grande td{height:100mm}`;
const CSS_PESO = `@page{size:A4 portrait;margin:12mm} ${CSS_BASE} h1{font-size:20px;margin:0 0 2mm} p{margin:1mm 0} td{height:7mm} td.n{text-align:right}
  .verdetto{margin:4mm 0;padding:3mm;border:2px solid #000;font-size:15px;font-weight:700} .verdetto div{font-size:11px;font-weight:400}
  svg{width:100%;max-width:150mm} svg text{font-size:10px;fill:#333} .inviluppo{fill:#e5ecf8;stroke:#16307a;stroke-width:2} .griglia{stroke:#ccc;stroke-width:.6} .mira{stroke:#666;stroke-dasharray:3 3} .carico{fill:#000;stroke:#fff;stroke-width:2}`;

const aeroportoHtml = (titolo, a = {}) => `<table>${tr(`<td class="t" colspan="4">${esc(titolo)} ${m(a.icao)}</td>`)}${tr(et('UBIC.'), cella(a.ubic), et('PISTE'), cella(a.piste))}${tr(et('ELEV.'), cella(a.elev), et('CIRC. ALT.'), cella(a.circuito))}</table>`;
const coppie = (titolo, righe, minimo) => `<table>${tr(`<td class="t" colspan="2">${titolo}</td>`)}${righe.map((r) => tr(cella(r.nome), cella(r.freq, 'style="width:30%"'))).join('')}${vuote(Math.max(0, minimo - righe.length), 2)}</table>`;
const litri = (min, lh) => virgola(Math.round((min / 60) * (Number(lh) || 0) * 10) / 10);

function htmlCosciale(p, tipo) {
  const tot = totaliPiano(p), quotaMax = Math.max(0, ...p.tratte.map((t) => Number(t.quota) || 0)), righe = Math.max(10, p.tratte.length);
  const pagina1 = `<div class="pagina"><div class="sx">
    <table>${tr(et('A/M'), cella(p.aereo, 'colspan="3"'))}${tr(et('TIPO'), cella(tipo), et('CAT.'), '<td></td>')}${tr(et('DA'), cella(p.da, 'colspan="3"'))}${tr(et('A'), cella(p.a, 'colspan="3"'))}${tr(et('METEO'), cella(p.meteo, 'colspan="3"'))}</table>
    ${coppie('COM', p.com, 4)}${coppie('NAV', p.nav, 4)}${aeroportoHtml('AEROPORTO DI ARRIVO', p.arrivo)}${aeroportoHtml('1° AEROPORTO ALTERNATO', p.alt1)}</div>
  <div class="dx"><table>${tr(`<td colspan="4" class="e">VOLO &nbsp; DA ${m(p.da)} &nbsp; A ${m(p.a)}</td>`, `<td class="e">IAS ${m(p.ias)}</td>`, `<td class="e">H ${m(quotaMax || '')}</td>`, `<td class="e">DEC ${m(p.dec)}</td>`)}
    ${tr(...['RIPORTI', 'ALT', 'RM', 'DIST', 'TEMPO', 'ETO/R ETO', 'ATO'].map((x) => et(x, 'class="e c"')))}
    ${Array.from({ length: righe }, (_, i) => { const t = p.tratte[i]; return t ? tr(cella(t.punto), cella(t.quota), cella(t.rm), cella(t.dist), cella(tempoTratta(t, p.ias)), '<td class="diag"></td>', '<td></td>') : tr('<td></td>', '<td></td>', '<td></td>', '<td></td>', '<td></td>', '<td class="diag"></td>', '<td></td>'); }).join('')}
    ${tr(`<td class="e" colspan="2">QNH ${m(p.qnh)}</td>`, `<td class="e" colspan="5">NOTE ${m((p.tratte.filter((t) => t.nota).map((t) => `${t.punto}: ${t.nota}`).concat(p.note ? [p.note] : [])).join('. '))}</td>`)}</table></div></div>`;
  const consumi = p.tratte.map((t, i) => tr(cella(t.punto), cella(tot.tempi[i]), cella(litri(tot.tempi[i], p.consumo)))).join('');
  const pagina2 = `<div class="pagina"><div class="sx">${aeroportoHtml('2° AEROPORTO ALTERNATO', p.alt2)}</div>
  <div class="dx"><table>${tr('<td class="t c" colspan="3">CALCOLO CONSUMI</td>')}${tr(et('TRATTA'), et('TEMPO DI VOLO'), et('CONSUMO'))}${consumi}${vuote(Math.max(0, 6 - p.tratte.length), 3)}
    ${tr(et('ALTERNATO'), cella(p.minutiAlternato), cella(litri(Number(p.minutiAlternato) || 0, p.consumo)))}${tr(et('RISERVA'), cella(30), cella(litri(30, p.consumo)))}
    ${tr(et('TOTALE'), cella(tot.minuti + 30 + (Number(p.minutiAlternato) || 0)), cella(virgola(tot.totale)))}${tr(et('CARBURANTE EFFETTIVO'), '<td></td>', cella(virgola(Number(p.carburante) || 0)))}${tr(et('AUTONOMIA EFFETTIVA'), cella(oreMinuti(tot.autonomiaMin)), '<td></td>')}</table>
    <table class="grande">${tr(`<td class="e">NOTE</td>`)}</table></div></div>`;
  return pagina1 + pagina2;
}

function htmlPeso(reg, a, v, r, grafico) {
  const n = (x, d = 1) => virgola(Number(x).toFixed(d));
  const righe = r.posti.map((p) => tr(`<td>${esc(p.nome)}</td>`, `<td class="n">${n(v[p.id] || 0, 0)} ${p.unita}</td>`, `<td class="n">${n(p.lb)}</td>`, `<td class="n">${n(p.braccio)}</td>`, `<td class="n">${n(p.momento)}</td>`)).join('');
  return `<h1>Peso e bilanciamento: ${esc(reg)}</h1><p>${esc(a.modello)}, pesata del ${giornoIt(a.pesata)}</p>
    <table>${tr(...['Voce', 'Carico', 'Peso (lb)', 'Braccio (in)', 'Momento'].map((x) => `<td class="t">${x}</td>`))}
    ${tr('<td>Aereo vuoto</td>', '<td></td>', `<td class="n">${n(a.vuoto.lb)}</td>`, `<td class="n">${n(a.vuoto.braccio, 2)}</td>`, `<td class="n">${n(a.vuoto.lb * a.vuoto.braccio)}</td>`)}${righe}
    ${tr('<td class="t">Totale</td>', '<td></td>', `<td class="n t">${n(r.pesoLb)}</td>`, `<td class="n t">${n(r.cg, 2)}</td>`, `<td class="n t">${n(r.momento)}</td>`)}</table>
    <p>Peso ${n(r.pesoLb, 0)} lb (${n(r.pesoKg, 0)} kg), massimo ${a.mtow} lb. Baricentro ${n(r.cg, 2)} pollici${r.limiti ? `, consentito da ${n(r.limiti[0], 2)} a ${n(r.limiti[1], 2)}` : ', fuori dall\'inviluppo'}.</p>
    <div class="verdetto">${r.ok ? 'Puoi partire' : 'Non puoi partire'}${r.motivi.map((x) => `<div>${esc(x)}</div>`).join('')}</div>${grafico}`;
}

function apriStampa(titolo, css, corpo) {
  const w = window.open('', '_blank');
  if (!w) return mostraErrore('Il browser ha bloccato la finestra di stampa: consentila e riprova.', true);
  w.document.write(`<!doctype html><html lang="it"><meta charset="utf-8"><title>${esc(titolo)}</title><style>${css}</style><body>${corpo}`);
  w.document.close(); w.focus();
  setTimeout(() => w.print(), 400);
}
const stampaCosciale = (p) => apriStampa(`Cosciale ${p.titolo || p.aereo}`, CSS_COSCIALE, htmlCosciale(p, (PESI[p.aereo] || {}).modello || ''));
function stampaPeso() {
  const a = PESI[peso.aereo], v = valoriPeso(), r = calcolaPeso(a, v);
  apriStampa(`Peso e bilanciamento ${peso.aereo}`, CSS_PESO, htmlPeso(peso.aereo, a, v, r, graficoPeso(a, r).outerHTML));
}

if (typeof module !== 'undefined') module.exports = { htmlCosciale, htmlPeso, CSS_COSCIALE, CSS_PESO };
