// Il cosciale in PDF: due fogli A4 per traverso come il cosciale di carta (a sinistra le informazioni, a destra il volo; dietro note, consumi e secondo alternato).
// Le linee sono le stesse del cosciale scansionato (misure in pixel della scansione, 2338 di larghezza = 842 punti); le scritte sono «a penna».
const PDFC = typeof Foglio === 'function' ? { Foglio, pdfDaFogli } : require('./pdf.js');
const LC = typeof totaliPiano === 'function' ? { totaliPiano, tempoTratta, oreMinuti, virgola, luogoDi } : require('./logic.js');

const INK = '0.08 0.18 0.26', KC = 842 / 2338, kc = (v) => v * KC, FINE = 1.1, SPESSO = 2.4, RIGHE_VOLO = 11, GRANDE = 17; // GRANDE: il corpo delle scritte sulla rotta

// Le linee del foglio, in pixel della scansione.
function lineeFoglio(f) {
  const H = (y, a, b, sp = FINE) => f.linea(kc(a), kc(y), kc(b), kc(y), sp, INK), V = (x, a, b, sp = FINE) => f.linea(kc(x), kc(a), kc(x), kc(b), sp, INK);
  return { H, V, cornice: (x0, a, x1, z) => f.rett(kc(x0), kc(a), kc(x1 - x0), kc(z - a), SPESSO, INK) };
}
const etichetta = (f, t, x, yAlto, pt = 7) => { f.testo(kc(x), kc(yAlto) + pt + 2.5, t, { f: 'B', pt }); return x + f.larghezza(t, 'B', pt) / KC + 6; }; // scrive e dice dove finisce (pixel)
const scritto = (f, t, x, yBasso, pt = 12, al = 's') => f.penna(kc(x), kc(yBasso) - 3.5, t, { pt, al });
const avvolgi = (f, t, larg, pt) => { // spezza il testo in righe larghe al più `larg` punti
  const fuori = []; let r = '';
  for (const w of String(t).split(/\s+/).filter(Boolean)) { const prova = r ? r + ' ' + w : w; if (r && f.larghezza(prova, 'M', pt) > larg) { fuori.push(r); r = w; } else r = prova; }
  return r ? [...fuori, r] : fuori;
};
const nomeLuogo = (a) => { if (!a || !a.icao) return ''; const n = LC.luogoDi(a.icao); return n === a.icao ? a.icao : `${n} (${a.icao})`; };
const tempoPenna = (m) => { const min = Math.floor(m), s = Math.round((m - min) * 60); return s ? `${min}' ${s}''` : `${min}'`; };
const noteDi = (p) => [p.note, ...p.tratte.filter((t) => t.nota).map((t) => `${t.punto}: ${t.nota}`)].filter(Boolean).join('. ');

// La quota, scritta a destra nella sua colonna (`xd` in pixel), con a sinistra una freccia che punta in alto a destra se si sale rispetto alla tratta prima, in basso a destra se si scende.
function quotaConFreccia(f, quota, prima, xd, yBasso) {
  const t = `${quota}ft`, larg = kc(xd) - kc(1454) - 7 - 14, pt = Math.min(GRANDE, larg / f.larghezza(t, 'M', 1)); // 7 pt di margine dalla riga nera, 14 per la freccia // la quota si rimpicciolisce se non sta accanto alla freccia
  const xT = kc(xd) - f.larghezza(t, 'M', pt), y = kc(yBasso) - 3.5, su = Number(quota) - (Number(prima) || 0), PEN = '0.09 0.19 0.48';
  f.penna(kc(xd), y, t, { pt, al: 'd' });
  if (!su) return;
  const s = [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 97, Math.round(y)), o = (k) => (((s >> k) % 5) - 2) * 0.25; // tremolio sempre uguale per la stessa quota
  const x1 = xT - 3, x0 = x1 - 9, h = Math.min(11, pt * 0.75), basso = y - 1, alto = basso - h;
  const [pa, pb] = su > 0 ? [[x0, basso], [x1, alto]] : [[x0, alto], [x1, basso]]; // coda e punta
  f.traccia([pa, [(pa[0] + pb[0]) / 2 + o(0), (pa[1] + pb[1]) / 2 + o(1) + 0.4], pb], 1.3, PEN); // l'asta, un po' storta
  const d = su > 0 ? 1 : -1; // le alette, una orizzontale e una verticale, a mano non uguali
  f.traccia([[pb[0] - 5 + o(2), pb[1] + o(3) * 0.5], pb, [pb[0] + o(4) * 0.5, pb[1] + d * (5 + o(1))]], 1.3, PEN);
}

// Un blocco aeroporto: titolo, ubicazione, elevazione a sinistra; circuito, piste, lunghezza a destra (e «rotta da» sul foglio dietro).
function bloccoAeroporto(f, L, a, titolo, y0, y1, a1, rotta) {
  const s = (y1 - y0) / 4, x0 = 93, mid = a1 || 614, x1 = 1131;
  L.H(y0 + s, mid, x1); L.H(y0 + 2 * s, x0, x1); L.H(y0 + 3 * s, x0, x1); L.V(mid, y0, y1);
  etichetta(f, titolo, 98, y0, 9); if (a && a.icao) scritto(f, nomeLuogo(a), 98, y0 + 2 * s);
  const dopo = (t, y) => etichetta(f, t, 98, y);
  const x = dopo('UBIC.', y0 + 2 * s); if (a && a.ubic) scritto(f, a.ubic, x, y0 + 3 * s);
  const x2 = dopo('ELEV.', y0 + 3 * s); if (a && a.elev) scritto(f, a.elev, x2, y1);
  if (rotta) etichetta(f, 'ROTTA DA', mid + 5, y0);
  const xc = etichetta(f, 'CIRC. ALT.', mid + 5, y0 + s); if (a && a.circuito) scritto(f, a.circuito, xc, y0 + 2 * s);
  const xp = etichetta(f, 'PISTE', mid + 5, y0 + 2 * s); if (a && a.piste) scritto(f, a.piste, xp, y0 + 3 * s);
  etichetta(f, 'LUNGH. PISTE', mid + 5, y0 + 3 * s);
}

// Foglio davanti, a sinistra: aeromobile, volo, meteo, COM, NAV, aeroporto di arrivo e primo alternato.
function pannelloInfo(f, p, tipo) {
  const L = lineeFoglio(f), x0 = 93, x1 = 1131, mid = 614, A = 151, Z = 1495;
  L.cornice(x0, A, x1, Z);
  [196, 242, 284, 331, 376].forEach((y) => L.H(y, x0, x1)); L.V(mid, 196, 284); L.H(419, x0, x1, SPESSO);
  let x = etichetta(f, 'A/M', 98, A); scritto(f, p.aereo, x, 196);
  x = etichetta(f, 'TIPO', 98, 196); scritto(f, tipo, x, 242); etichetta(f, 'CAT', mid + 5, 196);
  x = etichetta(f, 'DA', 98, 242); scritto(f, nomeLuogo({ icao: p.da }), x, 284);
  x = etichetta(f, 'A', mid + 5, 242); scritto(f, nomeLuogo({ icao: p.a }), x, 284);
  x = etichetta(f, 'METEO', 98, 284); avvolgi(f, p.meteo, kc(x1 - x) - 6, 12).slice(0, 3).forEach((r, i) => scritto(f, r, i ? 98 : x, [331, 376, 419][i]));
  // COM e NAV: quindici righe ciascuno
  L.H(463, x0, x1); L.V(mid, 419, 1136); L.V(485, 463, 1136); L.V(1002, 463, 1136);
  const passo = (1136 - 463) / 15;
  for (let i = 1; i < 15; i++) L.H(463 + passo * i, x0, x1);
  etichetta(f, 'COM', 98, 419, 9.5); etichetta(f, 'NAV', mid + 5, 419, 9.5);
  [[p.com, 102, 490], [p.nav, 619, 1007]].forEach(([voci, xn, xf]) => (voci || []).slice(0, 15).forEach((v, i) => { scritto(f, v.nome, xn, 463 + passo * (i + 1)); scritto(f, v.freq, xf, 463 + passo * (i + 1)); }));
  L.H(1136, x0, x1, SPESSO); L.H(1315, x0, x1, SPESSO);
  bloccoAeroporto(f, L, p.arrivo, 'AEROPORTO DI ARRIVO', 1136, 1315);
  bloccoAeroporto(f, L, p.alt1, '1° AEROPORTO ALTERNATO', 1315, 1495);
}

// Il volo, a destra: intestazione, undici righe di riporti (dalla `da` in poi), QNH e note.
function pannelloVolo(f, p, primo, testoNote) {
  const L = lineeFoglio(f), x0 = 1196, x1 = 2230, A = 154, Z = 1500, colonne = [1454, 1583, 1713, 1842, 1972, 2102], R0 = 333, R1 = 1320, passo = (R1 - R0) / RIGHE_VOLO;
  L.cornice(x0, A, x1, Z);
  L.V(1454, A, Z); [1972, 2102].forEach((x) => L.V(x, A, R1)); [1583, 1713, 1842].forEach((x) => L.V(x, 288, R1));
  L.H(288, x0, x1, 1.8); L.H(R0, x0, x1); L.H(221, 2102, x1); L.H(R1, x0, x1, SPESSO);
  const quotaMax = Math.max(0, ...p.tratte.map((t) => Number(t.quota) || 0));
  f.testo(kc(1462), kc(A) + 11, 'VOLO', { f: 'H', pt: 9 });
  let x = etichetta(f, 'DA', 1462, A + 44.7 - 6, 7); scritto(f, nomeLuogo({ icao: p.da }), x, A + 44.7 * 2);
  x = etichetta(f, 'A', 1462, A + 44.7 * 2 - 6, 7); scritto(f, nomeLuogo({ icao: p.a }), x, A + 44.7 * 3);
  etichetta(f, 'IAS', 1976, A, 6.8); scritto(f, p.ias ? `${LC.virgola(p.ias)} kt` : '', 1980, 290, GRANDE);
  etichetta(f, 'H', 2106, A, 6.8); scritto(f, quotaMax ? `${quotaMax} ft` : '', 2112, 221, 11);
  x = etichetta(f, 'DEC', 2106, 221, 6.8); scritto(f, p.dec, x, 288, 11);
  [['RIPORTI', (x0 + 1454) / 2], ['ALT', 1518.5], ['RM', 1648], ['DIST', 1777.5], ['TEMPO', 1907], ['ETO/R ETO', 2037], ['ATO', 2166]].forEach(([t, cx]) => f.testo(kc(cx), kc(310) + 2.7, t, { f: 'B', pt: 7, al: 'c' }));
  for (let i = 0; i < RIGHE_VOLO; i++) {
    const y0 = R0 + passo * i, y1 = y0 + passo, ym = (y0 + y1) / 2, idx = primo + i, t = p.tratte[idx];
    if (i) L.H(y0, x0, x1);
    f.linea(kc(x0), kc(y1), kc(1454), kc(y0), FINE, INK);
    if (i) f.linea(kc(1972), kc(y1), kc(2102), kc(y0), FINE, INK);
    L.H(ym, 1713, 1972);
    if (!t) continue;
    scritto(f, idx ? p.tratte[idx - 1].punto : LC.luogoDi(p.da), x0 + 12, y0 + 42, GRANDE);
    scritto(f, t.punto, 1454 - 10, y1 - 2, GRANDE, 'd');
    if (t.quota !== '' && t.quota != null) quotaConFreccia(f, t.quota, idx ? p.tratte[idx - 1].quota : 0, 1583 - 8, ym + 16);
    if (t.rm) scritto(f, `${t.rm}°`, 1648, ym + 16, GRANDE, 'c');
    if (t.dist) scritto(f, `${LC.virgola(t.dist)} Nm`, 1777.5, ym - 4, GRANDE, 'c');
    const m = LC.tempoTratta(t, p.ias); if (m) scritto(f, tempoPenna(m), 1907, ym - 4, GRANDE, 'c');
  }
  etichetta(f, 'QNH', 1200, R1, 8); if (primo === 0) scritto(f, p.qnh, 1220, Z - 20);
  const xq = etichetta(f, 'NOTE', 1458, R1, 8);
  avvolgi(f, testoNote, kc(x1 - xq) - 8, 11).slice(0, 4).forEach((r, i) => f.penna(i ? kc(1462) : kc(xq), kc(R1) + 12.5 + i * 15, r, { pt: 11 }));
}

// Foglio dietro, a sinistra: note, calcolo dei consumi e secondo alternato.
function pannelloConsumi(f, p, tot) {
  const L = lineeFoglio(f), x0 = 93, x1 = 1131, c1 = 593, c2 = 867;
  const Y = [266, 866, 952, 994, 1038, 1080, 1123, 1166, 1208, 1253, 1295, 1338, 1380, 1424, 1466, 1509, 1552].map((v) => 151 + ((v - 266) * 1344) / 1286);
  L.cornice(x0, Y[0], x1, Y[16]);
  etichetta(f, 'NOTE', 98, Y[0], 8);
  L.H(Y[1], x0, x1, SPESSO); L.H(Y[2], x0, x1); L.H(Y[3], x0, x1);
  for (let i = 4; i <= 8; i++) L.H(Y[i], x0, x1);
  for (let i = 9; i <= 11; i++) L.H(Y[i], x0, x1, 1.8);
  L.H(Y[12], x0, x1, SPESSO); L.V(c1, Y[2], Y[16]); L.V(c2, Y[2], Y[12]);
  f.rett(kc(c1), kc(Y[9]), kc(x1 - c1), kc(Y[12] - Y[9]), 2, INK);
  const cx = [(x0 + c1) / 2, (c1 + c2) / 2, (c2 + x1) / 2];
  f.testo(kc((x0 + x1) / 2), kc(Y[1]) + kc(Y[2] - Y[1]) / 2 + 4, 'CALCOLO CONSUMI', { f: 'B', pt: 9.5, al: 'c' });
  [['TRATTA', cx[0]], ['TEMPO DI VOLO', cx[1]], ['CONSUMO', cx[2]]].forEach(([t, x]) => f.testo(kc(x), kc(Y[2]) + 11, t, { f: 'B', pt: 8, al: 'c' }));
  const lh = Number(p.consumo) || 0, litri = (m) => LC.virgola(Math.round((m / 60) * lh * 10) / 10) + ' l', ora = (m) => LC.oreMinuti(Math.round(m));
  const alt = Number(p.minutiAlternato) || 0, gruppi = p.tratte.length <= 4 ? p.tratte.map((t, i) => [t.punto, tot.tempi[i]])
    : [...p.tratte.slice(0, 3).map((t, i) => [t.punto, tot.tempi[i]]), ['Altre tratte', tot.tempi.slice(3).reduce((s, m) => s + m, 0)]];
  const righe = [...[0, 1, 2, 3].map((i) => gruppi[i] ? [gruppi[i][0], ora(gruppi[i][1]), lh ? litri(gruppi[i][1]) : ''] : ['', '', '']),
    ['ALTERNATO', alt ? ora(alt) : '', alt && lh ? litri(alt) : ''], ['RISERVA', ora(30), lh ? litri(30) : ''], ['TOTALE', ora(tot.minuti + 30 + alt), lh ? LC.virgola(tot.totale) + ' l' : ''],
    ['CARBURANTE EFFETTIVO', '', Number(p.carburante) ? LC.virgola(p.carburante) + ' l' : ''], ['AUTONOMIA EFFETTIVA', tot.autonomiaMin ? ora(tot.autonomiaMin) : '', '']];
  righe.forEach(([nome, tempo, consumo], i) => {
    const alto = Y[3 + i], basso = Y[4 + i], fissa = i >= 4;
    if (fissa) f.testo(kc(98), kc(alto) + 11, nome, { f: 'B', pt: 7 }); else scritto(f, nome, 98, basso);
    if (tempo) scritto(f, tempo, cx[1], basso, 12, 'c'); else f.testo(kc(cx[1]), kc(basso) - 4, ':', { f: 'B', pt: 9, al: 'c' });
    if (consumo) scritto(f, consumo, c2 + 14, basso, 12);
  });
  bloccoAeroporto(f, L, p.alt2, '2° AEROPORTO ALTERNATO', Y[12], Y[16], c1, true);
}

// Il cosciale: due fogli. `tipo` è il modello dell'aereo (per esempio «C-172 IDRO»).
function pdfCosciale(p, tipo = '') {
  const tot = LC.totaliPiano(p), davanti = new PDFC.Foglio(842, 595), dietro = new PDFC.Foglio(842, 595);
  pannelloInfo(davanti, p, tipo); pannelloVolo(davanti, p, 0, noteDi(p));
  pannelloConsumi(dietro, p, tot); pannelloVolo(dietro, p, RIGHE_VOLO, '');
  return PDFC.pdfDaFogli([davanti, dietro]);
}

if (typeof module !== 'undefined') module.exports = { pdfCosciale };
