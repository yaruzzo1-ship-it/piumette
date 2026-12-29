// Il cosciale in PDF: due fogli A4 per traverso come il cosciale di carta (a sinistra le informazioni, a destra il volo; dietro note, consumi e secondo alternato).
// Le linee sono le stesse del cosciale scansionato (misure in pixel della scansione, 2338 di larghezza = 842 punti); le scritte sono «a penna».
const PDFC = typeof Foglio === 'function' ? { Foglio, pdfDaFogli } : require('./pdf.js');
const LC = typeof totaliPiano === 'function' ? { totaliPiano, tempoTratta, oreMinuti, virgola, luogoDi, conAlternato } : require('./logic.js');

const INK = '0.08 0.18 0.26', KC = 842 / 2338, kc = (v) => v * KC, FINE = 1.1, SPESSO = 2.4, RIGHE_VOLO = 11, GRANDE = 17; // GRANDE: il corpo delle scritte sulla rotta

// Le linee del foglio, in pixel della scansione.
function lineeFoglio(f) {
  const H = (y, a, b, sp = FINE) => f.linea(kc(a), kc(y), kc(b), kc(y), sp, INK), V = (x, a, b, sp = FINE) => f.linea(kc(x), kc(a), kc(x), kc(b), sp, INK);
  return { H, V, cornice: (x0, a, x1, z) => f.rett(kc(x0), kc(a), kc(x1 - x0), kc(z - a), SPESSO, INK) };
}
const etichetta = (f, t, x, yAlto, pt = 7) => { f.testo(kc(x), kc(yAlto) + pt + 2.5, t, { f: 'B', pt }); return x + f.larghezza(t, 'B', pt) / KC + 6; }; // scrive e dice dove finisce (pixel)
// Scrive a mano dentro una casella (bordi in pixel): la scritta si rimpicciolisce finché non tocca più le linee. ARIA = mezza linea, tremolio e un filo di bianco, in punti.
const ARIA = 2.3, LATO = 4; // LATO: lo stesso, a destra e a sinistra
function dentro(f, t, x0, y0, x1, y1, pt = 12, al = 's') {
  if (t == null || t === '') return;
  const [a, b, c, d] = [x0, y0, x1, y1].map(kc), { su, giu } = f.ingombro(t, 1), corpo = Math.min(pt, (c - a - 2 * LATO) / f.larghezza(t, 'M', 1), (d - b - 2 * ARIA) / (su + giu));
  const y = Math.max(b + ARIA + su * corpo, Math.min(d - ARIA - giu * corpo, (b + d) / 2 + 0.3 * corpo)); // la riga di base al centro della casella, spostata solo se serve
  f.penna(al === 'c' ? (a + c) / 2 : al === 'd' ? c - LATO : a + LATO, y, t, { pt: corpo, al });
}
const avvolgi = (f, t, larg, pt) => { // spezza una riga di testo in righe larghe al più `larg` punti
  const fuori = []; let r = '';
  for (const w of String(t).split(/\s+/).filter(Boolean)) { const prova = r ? r + ' ' + w : w; if (r && f.larghezza(prova, 'M', pt) > larg) { fuori.push(r); r = w; } else r = prova; }
  return r ? [...fuori, r] : fuori;
};
const nomeLuogo = (a) => { if (!a || !a.icao) return ''; const n = LC.luogoDi(a.icao); return n === a.icao ? a.icao : `${n} (${a.icao})`; };
const tempoPenna = (m) => { const min = Math.floor(m), s = Math.round((m - min) * 60); return s ? `${min}' ${s}''` : `${min}'`; };
const breve = (punto) => String(punto || '').replace(/^Lago (di |d')/i, 'L. $1'); // «Lago di Comabbio» nel triangolo dei riporti diventa «L. di Comabbio», come a mano
const gradi = (rm) => String(rm).replace(/\d+/, '$&°'); // la rotta è un numero oppure una direzione («SW»); restano anche i segni > e < messi accanto

// Le note, in ordine di volo: una voce per punto (la stessa nota sullo stesso punto si scrive una volta sola), per ultima quella generale. Dentro una nota gli a capo restano.
function vociNote(p) {
  const viste = new Set(), voci = [];
  for (const t of p.tratte) {
    const righe = String(t.nota || '').split('\n').map((r) => r.trim()).filter(Boolean), chiave = t.punto + '|' + righe.join('|');
    if (!righe.length || viste.has(chiave)) continue;
    viste.add(chiave); voci.push({ capo: t.punto ? t.punto + ': ' : '', righe });
  }
  const generali = String(p.note || '').split('\n').map((r) => r.trim()).filter(Boolean);
  return generali.length ? [...voci, { capo: '', righe: generali }] : voci;
}
// Una voce in righe da scrivere [testo, rientro in punti]: dalla seconda in poi stanno sotto la prima indicazione, non sotto il nome del punto.
function righeVoce(f, { capo, righe }, larg, pt) {
  const rientro = Math.min(f.larghezza(capo, 'M', pt), larg / 3);
  return righe.flatMap((r, i) => { const prima = i ? [] : avvolgi(f, capo + r, larg, pt).slice(0, 1), resto = i ? r : (capo + r).slice(prima[0].length).trim(); return [...prima.map((t) => [t, 0]), ...avvolgi(f, resto, larg - rientro, pt).map((t) => [t, rientro])]; });
}
// Davanti ci stanno cinque righe: le voci che non entrano intere vanno tutte nelle note del foglio dietro.
const NOTE_DAVANTI = { pt: 11, passo: 12.1, righe: 5 };
function dividiNote(f, p, larg) {
  const davanti = [], dietro = [];
  for (const v of vociNote(p)) {
    const r = righeVoce(f, v, larg, NOTE_DAVANTI.pt);
    if (!dietro.length && davanti.length + r.length <= NOTE_DAVANTI.righe) davanti.push(...r); else dietro.push(v);
  }
  return { davanti, dietro };
}

// La quota a destra nella sua casella (bordi in pixel), con a sinistra una freccia che punta in alto a destra se si sale rispetto alla tratta prima, in basso a destra se si scende.
function quotaConFreccia(f, quota, prima, x0, y0, x1, y1) {
  const t = `${quota}ft`, larg = kc(x1 - x0) - 2 * LATO - 10, pt = Math.min(GRANDE, larg / f.larghezza(t, 'M', 1)); // 10 punti per la freccia
  const xT = kc(x1) - LATO - f.larghezza(t, 'M', pt), y = kc((y0 + y1) / 2) + 0.3 * pt, su = Number(quota) - (Number(prima) || 0), PEN = '0.09 0.19 0.48';
  f.penna(kc(x1) - LATO, y, t, { pt, al: 'd' });
  if (!su) return;
  const s = [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 97, Math.round(y)), o = (k) => (((s >> k) % 5) - 2) * 0.25; // tremolio sempre uguale per la stessa quota
  const xb = xT - 2.5, xa = xb - 7, h = Math.min(9, pt * 0.75), basso = y - 1, alto = basso - h;
  const [pa, pb] = su > 0 ? [[xa, basso], [xb, alto]] : [[xa, alto], [xb, basso]]; // coda e punta
  f.traccia([pa, [(pa[0] + pb[0]) / 2 + o(0), (pa[1] + pb[1]) / 2 + o(1) + 0.4], pb], 1.3, PEN); // l'asta, un po' storta
  const d = su > 0 ? 1 : -1; // le alette, una orizzontale e una verticale, a mano non uguali
  f.traccia([[pb[0] - 4.5 + o(2), pb[1] + o(3) * 0.5], pb, [pb[0] + o(4) * 0.5, pb[1] + d * (4.5 + o(1))]], 1.3, PEN);
}

// I due nomi di un riporto: uno sopra e uno sotto la diagonale. Il nome si rimpicciolisce finché il suo rettangolo sta tutto nel triangolo.
function nomiRiporto(f, da, a, x0, y0, x1, y1) {
  const [l, t, r, b] = [x0, y0, x1, y1].map(kc), W = r - l, H = b - t, mx = LATO + 1, my = ARIA, C = 0.07; // C: quanto stare lontani dalla diagonale, come parte della casella
  const corpo = (nome) => { const { su, giu } = f.ingombro(nome, 1); return Math.min(GRANDE, (1 - C - mx / W - my / H) / (f.larghezza(nome, 'M', 1) / W + (su + giu) / H)); };
  if (da) { const pt = corpo(da); f.penna(l + mx, t + my + f.ingombro(da, pt).su, da, { pt }); }
  if (a) { const pt = corpo(a); f.penna(r - mx, b - my - f.ingombro(a, pt).giu, a, { pt, al: 'd' }); }
}

// Un blocco aeroporto: titolo, ubicazione, elevazione a sinistra; circuito, piste, lunghezza a destra (e «rotta da» sul foglio dietro).
function bloccoAeroporto(f, L, a, titolo, y0, y1, a1, rotta) {
  const s = (y1 - y0) / 4, x0 = 93, mid = a1 || 614, x1 = 1131, r = (i) => y0 + s * i;
  L.H(r(1), mid, x1); L.H(r(2), x0, x1); L.H(r(3), x0, x1); L.V(mid, y0, y1);
  const [, pista, lunghezza] = /^([^,]*),\s*(\d.*m)$/.exec((a && a.piste) || '') || [null, a && a.piste, '']; // «01/19, 900/450 m»: la lunghezza ha la sua casella
  etichetta(f, titolo, 98, y0, 9); if (a && a.icao) dentro(f, nomeLuogo(a), 98, r(1), mid, r(2));
  const voce = (t, x, i, valore, fine) => { const xv = etichetta(f, t, x, r(i)); dentro(f, valore, xv, r(i), fine, r(i + 1)); };
  voce('UBIC.', 98, 2, a && a.ubic, mid); voce('ELEV.', 98, 3, a && a.elev, mid);
  if (rotta) etichetta(f, 'ROTTA DA', mid + 5, y0);
  voce('CIRC. ALT.', mid + 5, 1, a && a.circuito, x1); voce('PISTE', mid + 5, 2, pista, x1); voce('LUNGH. PISTE', mid + 5, 3, lunghezza, x1);
}

// Foglio davanti, a sinistra: aeromobile, volo, meteo, COM, NAV, aeroporto di arrivo e primo alternato.
function pannelloInfo(f, p, tipo, categoria) {
  const L = lineeFoglio(f), x0 = 93, x1 = 1131, mid = 614, A = 151, Z = 1495;
  L.cornice(x0, A, x1, Z);
  [196, 242, 284, 331, 376].forEach((y) => L.H(y, x0, x1)); L.V(mid, 196, 284); L.H(419, x0, x1, SPESSO);
  dentro(f, p.aereo, etichetta(f, 'A/M', 98, A), A, x1, 196);
  dentro(f, tipo, etichetta(f, 'TIPO', 98, 196), 196, mid, 242); dentro(f, categoria, etichetta(f, 'CAT', mid + 5, 196), 196, x1, 242);
  dentro(f, nomeLuogo({ icao: p.da }), etichetta(f, 'DA', 98, 242), 242, mid, 284);
  dentro(f, nomeLuogo({ icao: p.a }), etichetta(f, 'A', mid + 5, 242), 242, x1, 284);
  const xm = etichetta(f, 'METEO', 98, 284);
  avvolgi(f, p.meteo || '', kc(x1 - xm) - 6, 11).slice(0, 3).forEach((r, i) => dentro(f, r, i ? 98 : xm, [284, 331, 376][i], x1, [331, 376, 419][i], 11));
  // COM e NAV: quindici righe ciascuno
  L.H(463, x0, x1); L.V(mid, 419, 1136); L.V(485, 463, 1136); L.V(1002, 463, 1136);
  const riga = (i) => 463 + ((1136 - 463) / 15) * i;
  for (let i = 1; i < 15; i++) L.H(riga(i), x0, x1);
  etichetta(f, 'COM', 98, 419, 9.5); etichetta(f, 'NAV', mid + 5, 419, 9.5);
  [[p.com, 98, 485, mid], [p.nav, mid + 5, 1002, x1]].forEach(([voci, xn, xf, fine]) => (voci || []).slice(0, 15).forEach((v, i) => { dentro(f, v.nome, xn, riga(i), xf, riga(i + 1)); dentro(f, v.freq, xf, riga(i), fine, riga(i + 1)); }));
  L.H(1136, x0, x1, SPESSO); L.H(1315, x0, x1, SPESSO);
  bloccoAeroporto(f, L, p.arrivo, 'AEROPORTO DI ARRIVO', 1136, 1315);
  bloccoAeroporto(f, L, p.alt1, '1° AEROPORTO ALTERNATO', 1315, 1495);
}

// Il volo, a destra: intestazione, undici righe di riporti ({ da, prima, t } oppure niente), QNH e note.
function pannelloVolo(f, p, { da, a, righe, qnh, note = [], segue }) {
  const L = lineeFoglio(f), x0 = 1196, x1 = 2230, A = 154, Z = 1500, R0 = 333, R1 = 1320, passo = (R1 - R0) / RIGHE_VOLO;
  L.cornice(x0, A, x1, Z);
  L.V(1454, A, Z); [1972, 2102].forEach((x) => L.V(x, A, R1)); [1583, 1713, 1842].forEach((x) => L.V(x, 288, R1));
  L.H(288, x0, x1, 1.8); L.H(R0, x0, x1); L.H(221, 2102, x1); L.H(R1, x0, x1, SPESSO);
  const quotaMax = Math.max(0, ...righe.map((r) => (r && Number(r.t.quota)) || 0));
  f.testo(kc(1462), kc(A) + 11, 'VOLO', { f: 'H', pt: 9 });
  dentro(f, da, etichetta(f, 'DA', 1462, A + 38.7, 7), A + 36, 1972, A + 87, 13);
  dentro(f, a, etichetta(f, 'A', 1462, A + 83.4, 7), A + 82, 1972, 288, 13);
  etichetta(f, 'IAS', 1976, A, 6.8); dentro(f, p.ias ? `${LC.virgola(p.ias)} kt` : '', 1972, A + 30, 2102, 288, GRANDE, 'c');
  dentro(f, quotaMax ? `${quotaMax} ft` : '', etichetta(f, 'H', 2106, A, 6.8), A, x1, 221);
  dentro(f, p.dec, etichetta(f, 'DEC', 2106, 221, 6.8), 221, x1, 288);
  [['RIPORTI', (x0 + 1454) / 2], ['ALT', 1518.5], ['RM', 1648], ['DIST', 1777.5], ['TEMPO', 1907], ['ETO/R ETO', 2037], ['ATO', 2166]].forEach(([t, cx]) => f.testo(kc(cx), kc(310) + 2.7, t, { f: 'B', pt: 7, al: 'c' }));
  for (let i = 0; i < RIGHE_VOLO; i++) {
    const y0 = R0 + passo * i, y1 = y0 + passo, ym = (y0 + y1) / 2;
    if (i) L.H(y0, x0, x1);
    f.linea(kc(x0), kc(y1), kc(1454), kc(y0), FINE, INK);
    if (i) f.linea(kc(1972), kc(y1), kc(2102), kc(y0), FINE, INK);
    L.H(ym, 1713, 1972);
    if (!righe[i]) continue;
    const { da: partenza, prima, t } = righe[i], m = LC.tempoTratta(t, p.ias);
    nomiRiporto(f, breve(partenza), breve(t.punto), x0, y0, 1454, y1);
    if (t.quota !== '' && t.quota != null) quotaConFreccia(f, t.quota, prima, 1454, y0, 1583, y1);
    if (t.rm) dentro(f, gradi(t.rm), 1583, y0, 1713, y1, GRANDE, 'c');
    if (t.dist) dentro(f, `${LC.virgola(t.dist)} Nm`, 1713, y0, 1842, ym, GRANDE, 'c');
    if (m) dentro(f, tempoPenna(m), 1842, y0, 1972, ym, GRANDE, 'c');
  }
  dentro(f, qnh, 1196, R1 + 35, 1454, Z, GRANDE, 'c'); etichetta(f, 'QNH', 1200, R1, 8);
  const xq = etichetta(f, 'NOTE', 1458, R1, 8);
  note.forEach(([t, rientro], i) => f.penna(kc(xq) + rientro, kc(R1) + 11.6 + i * NOTE_DAVANTI.passo, t, { pt: NOTE_DAVANTI.pt }));
  if (segue) ['segue', 'dietro'].forEach((t, i) => f.testo(kc(1462), kc(Z) - 11 + i * 6.5, t, { f: 'H', pt: 6 }));
}

// Le note nel riquadro NOTE dietro, dall'alto `y0` al basso `y1` (pixel): a 14 punti, più piccole solo se servono, ma mai sotto 9. Restituisce le voci che non ci stanno.
function scriviNote(f, voci, y0, y1) {
  const alto = kc(y0) + 16, spazio = kc(y1) - 4 - alto, inRighe = (vv, pt) => vv.flatMap((v) => righeVoce(f, v, kc(1131 - 93) - 14, pt));
  let pt = 14, n = voci.length;
  while (pt > 9 && inRighe(voci, pt).length * pt * 1.15 > spazio) pt -= 0.5;
  while (n > 1 && inRighe(voci.slice(0, n), pt).length * pt * 1.15 > spazio) n--;
  inRighe(voci.slice(0, n), pt).forEach(([t, rientro], i) => f.penna(kc(93) + 7 + rientro, alto + pt * 0.85 + i * pt * 1.15, t, { pt }));
  return voci.slice(n);
}

// Foglio dietro, a sinistra: le note che non stanno davanti, il calcolo dei consumi e il secondo alternato. Restituisce le note che non stanno nemmeno qui.
function pannelloConsumi(f, p, tot, voci) { // senza `tot` i consumi restano vuoti; carburante e autonomia effettivi si scrivono sempre a penna
  const L = lineeFoglio(f), x0 = 93, x1 = 1131, c1 = 593, c2 = 867;
  const Y = [266, 866, 952, 994, 1038, 1080, 1123, 1166, 1208, 1253, 1295, 1338, 1380, 1424, 1466, 1509, 1552].map((v) => 151 + ((v - 266) * 1344) / 1286);
  L.cornice(x0, Y[0], x1, Y[16]);
  etichetta(f, 'NOTE', 98, Y[0], 8);
  L.H(Y[1], x0, x1, SPESSO); L.H(Y[2], x0, x1); L.H(Y[3], x0, x1);
  for (let i = 4; i <= 8; i++) L.H(Y[i], x0, x1);
  for (let i = 9; i <= 11; i++) L.H(Y[i], x0, x1, 1.8);
  L.H(Y[12], x0, x1, SPESSO); L.V(c1, Y[2], Y[16]); L.V(c2, Y[2], Y[12]);
  f.rett(kc(c1), kc(Y[9]), kc(x1 - c1), kc(Y[12] - Y[9]), 2, INK);
  const avanzano = scriviNote(f, voci, Y[0], Y[1]);
  f.testo(kc((x0 + x1) / 2), kc(Y[1]) + kc(Y[2] - Y[1]) / 2 + 4, 'CALCOLO CONSUMI', { f: 'B', pt: 9.5, al: 'c' });
  [['TRATTA', (x0 + c1) / 2], ['TEMPO DI VOLO', (c1 + c2) / 2], ['CONSUMO', (c2 + x1) / 2]].forEach(([t, x]) => f.testo(kc(x), kc(Y[2]) + 11, t, { f: 'B', pt: 8, al: 'c' }));
  const lh = Number(p.consumo) || 0, l = (v) => (lh ? LC.virgola(v) + ' l' : ''), ora = (m) => LC.oreMinuti(Math.round(m)), alt = Number(p.minutiAlternato) || 0;
  [tot ? ['Generale', ora(tot.generale), l(tot.viaggio)] : [], [], [], [], // solo il tempo di volo in tutto: le tratte non servono
    ['ALTERNATO', tot && ora(alt), tot && l(tot.alternato)], ['RISERVA', tot && ora(30), tot && l(tot.riserva)], ['TOTALE', tot && ora(tot.generale + 30 + alt), tot && l(tot.totale)],
    ['CARBURANTE EFFETTIVO'], ['AUTONOMIA EFFETTIVA']].forEach(([nome, tempo, consumo], i) => {
    const a = Y[3 + i], b = Y[4 + i];
    if (i >= 4) f.testo(kc(98), kc(a) + 11, nome, { f: 'B', pt: 7 }); else dentro(f, nome, 98, a, c1, b);
    if (tempo) dentro(f, tempo, c1, a, c2, b, 12, 'c'); else f.testo(kc((c1 + c2) / 2), kc(b) - 4, ':', { f: 'B', pt: 9, al: 'c' });
    dentro(f, consumo, c2, a, x1, b, 12, 'c');
  });
  bloccoAeroporto(f, L, p.alt2, '2° AEROPORTO ALTERNATO', Y[12], Y[16], c1, true);
  return avanzano;
}

// Dal PIN di Como al Lago di Pusiano: la rotta per l'alternato, sul foglio dietro.
const VERSO_PUSIANO = { da: 'PIN Como', prima: 0, t: { punto: 'Pusiano', quota: 2500, rm: '085', dist: 8, tempo: 7 } };

// Il cosciale: davanti, dietro e, solo se riporti o note non ci stanno, altri fogli uguali finché c'è tutto.
// `tipo` è il tipo dell'aereo (per esempio «C-172 IDRO»), `modello` serve solo a capire la categoria.
function pdfCosciale(piano, tipo = '', modello = '') {
  const p = LC.conAlternato(piano), foglio = () => new PDFC.Foglio(842, 595), davanti = foglio(), dietro = foglio(), quale = `${tipo} ${modello}`;
  const da = nomeLuogo({ icao: p.da }), a = nomeLuogo({ icao: p.a }), note = dividiNote(davanti, p, kc(2230 - 1458) - 32);
  const riporti = p.tratte.map((t, i) => ({ da: i ? p.tratte[i - 1].punto : LC.luogoDi(p.da), prima: i ? p.tratte[i - 1].quota : 0, t })), resto = riporti.slice(RIGHE_VOLO);
  if (/pusiano/i.test((p.alt1 && p.alt1.ubic) || '')) resto.push(...(resto.length % RIGHE_VOLO && resto.length % RIGHE_VOLO < RIGHE_VOLO - 1 ? [null] : []), VERSO_PUSIANO); // dopo una riga vuota, la rotta per l'alternato
  const volo = (f) => { const righe = resto.splice(0, RIGHE_VOLO); pannelloVolo(f, p, righe[0] === VERSO_PUSIANO ? { da: 'PIN Como', a: 'Lago di Pusiano', righe } : { da, a, righe }); };
  pannelloInfo(davanti, p, tipo, /anf/i.test(quale) ? 'Anfibio' : /idro/i.test(quale) ? 'Idro' : '');
  pannelloVolo(davanti, p, { da, a, righe: riporti.slice(0, RIGHE_VOLO), qnh: p.qnh, note: note.davanti, segue: note.dietro.length > 0 });
  let avanzano = pannelloConsumi(dietro, p, LC.totaliPiano(p), note.dietro.flatMap((v) => (v.capo ? [v] : v.righe.map((r) => ({ capo: '', righe: [r] }))))); // le note generali si possono dividere tra due fogli, una riga alla volta
  volo(dietro);
  const fogli = [davanti, dietro];
  while (resto.length || avanzano.length) {
    const f = foglio(); fogli.push(f);
    lineeFoglio(f).cornice(93, 151, 1131, 1495); etichetta(f, 'NOTE', 98, 151, 8);
    avanzano = scriviNote(f, avanzano, 151, 1495);
    volo(f);
  }
  return PDFC.pdfDaFogli(fogli);
}

// Il foglio in bianco, davanti e dietro, da riempire a penna.
function pdfCoscialeVuoto() {
  const p = { tratte: [] }, davanti = new PDFC.Foglio(842, 595), dietro = new PDFC.Foglio(842, 595), vuoto = { da: '', a: '', righe: [] };
  pannelloInfo(davanti, p, '', ''); pannelloVolo(davanti, p, vuoto);
  pannelloConsumi(dietro, p, null, []); pannelloVolo(dietro, p, vuoto);
  return PDFC.pdfDaFogli([davanti, dietro]);
}

if (typeof module !== 'undefined') module.exports = { pdfCosciale, pdfCoscialeVuoto };
