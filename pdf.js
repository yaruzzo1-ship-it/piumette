// PDF scritti a mano, senza librerie. Due usi: il piano di volo ENAV (si scrive sopra il modulo ufficiale, copiato così com'è in modello-fpl.pdf)
// e il cosciale (cosciale.js lo disegna da zero). Il file non dice da che programma viene: niente /Info, niente titolo.
const LARGHEZZE_PDF = { // larghezza di ogni carattere da 32 a 126, in millesimi del corpo (Helvetica e Helvetica grassetto)
  H: [278, 278, 355, 556, 556, 889, 667, 222, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 222, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
  B: [278, 333, 474, 556, 556, 889, 722, 278, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 278, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584],
};
const MANO_PDF = typeof MANO === 'undefined' ? require('./mano.js').MANO : MANO; // il carattere a mano (mano.js)

const latino = (s) => Uint8Array.from(String(s), (c) => c.charCodeAt(0) & 255); // i testi dei PDF sono tutti Latin-1: un carattere, un byte
const dalBase64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
function unisci(pezzi) {
  const v = pezzi.map((p) => (typeof p === 'string' ? latino(p) : p)), fuori = new Uint8Array(v.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of v) { fuori.set(x, i); i += x.length; }
  return fuori;
}

// Testo da mettere tra parentesi in un PDF: scappatoie per ( ) \ e codici ottali per le lettere accentate e l'euro (WinAnsi).
const codifica = (t) => String(t).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, (c) => { const n = c === '€' ? 0x80 : c.charCodeAt(0); return n < 256 ? '\\' + n.toString(8).padStart(3, '0') : '?'; });

// Scrive gli oggetti numerati [[n, [pezzi]]] con l'indice finale. Con `base` (un PDF già fatto) aggiunge in fondo, senza toccare il resto.
function scriviPdf(oggetti, base) {
  const pezzi = base ? [base.dati, '\n'] : ['%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'];
  let pos = base ? base.dati.length + 1 : pezzi[0].length;
  const voci = [];
  for (const [n, corpo] of oggetti) {
    voci.push([n, pos]);
    for (const x of [`${n} 0 obj\n`, ...corpo, '\nendobj\n']) { pezzi.push(x); pos += x.length; }
  }
  const size = Math.max(base ? base.size : 0, ...voci.map((v) => v[0] + 1));
  const righe = voci.sort((a, b) => a[0] - b[0]).map(([n, o]) => `${n} 1\n${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pezzi.push(`xref\n${base ? '' : '0 1\n0000000000 65535 f \n'}${righe}trailer\n<< /Size ${size} /Root 1 0 R${base ? ` /Prev ${base.prev}` : ''} >>\nstartxref\n${pos}\n%%EOF\n`);
  return unisci(pezzi);
}
const flusso = (testo) => [`<< /Length ${testo.length} >>\nstream\n`, testo, '\nendstream'];

// Un foglio: i comandi di disegno in punti (come la pagina, con l'origine in alto a sinistra). Il carattere sceglie la riga: H, B (Helvetica), C (Courier), M (a mano).
class Foglio {
  constructor(w, h) { this.w = w; this.h = h; this.c = []; }
  y(v) { return (this.h - v).toFixed(2); }
  larghezza(t, f, pt) {
    let s = 0;
    for (const ch of String(t)) {
      const n = ch === '€' ? 0x80 : ch.charCodeAt(0);
      s += f === 'C' ? 600 : f === 'M' ? (MANO_PDF.larghezze[n - 32] || 300) : (LARGHEZZE_PDF[f][n - 32] || 556);
    }
    return (s * pt) / 1000;
  }
  // Quanto la scritta a mano sale sopra e scende sotto la sua riga di base, in punti: serve a non farle toccare le linee.
  ingombro(t, pt) {
    let su = 0, giu = 0;
    for (const ch of String(t)) { const i = (ch === '€' ? 0x80 : ch.charCodeAt(0)) - 32; su = Math.max(su, MANO_PDF.su[i] || 0); giu = Math.max(giu, MANO_PDF.giu[i] || 0); }
    return { su: (su * pt) / 1000, giu: (giu * pt) / 1000 };
  }
  linea(x1, y1, x2, y2, sp = 1, col = '0 0 0', tratti = '') { this.c.push(`${tratti ? `[${tratti}] 0 d ` : ''}${col} RG ${sp} w ${x1.toFixed(2)} ${this.y(y1)} m ${x2.toFixed(2)} ${this.y(y2)} l S${tratti ? ' [] 0 d' : ''}`); }
  // Un tratto a penna: più segmenti con gli estremi arrotondati.
  traccia(punti, sp = 1.2, col = '0 0 0') { this.c.push(`1 J 1 j ${col} RG ${sp} w ${punti.map(([x, y], i) => `${x.toFixed(2)} ${this.y(y)} ${i ? 'l' : 'm'}`).join(' ')} S 0 J 0 j`); }
  // Un poligono (punti [x, y]); `riempi` è un colore «r g b» oppure vuoto.
  poligono(punti, sp = 1, col = '0 0 0', riempi = '') {
    this.c.push(`${col} RG ${riempi ? riempi + ' rg ' : ''}${sp} w ${punti.map(([x, y], i) => `${x.toFixed(2)} ${this.y(y)} ${i ? 'l' : 'm'}`).join(' ')} h ${riempi ? 'B' : 'S'}`);
  }
  cerchio(x, y, r, riempi = '0 0 0', col = '0 0 0', sp = 1) {
    const k = 0.5523 * r, Y = (v) => this.y(v), p = (a, b) => `${a.toFixed(2)} ${Y(b)}`;
    this.c.push(`${riempi} rg ${col} RG ${sp} w ${p(x + r, y)} m ${p(x + r, y + k)} ${p(x + k, y + r)} ${p(x, y + r)} c ${p(x - k, y + r)} ${p(x - r, y + k)} ${p(x - r, y)} c ${p(x - r, y - k)} ${p(x - k, y - r)} ${p(x, y - r)} c ${p(x + k, y - r)} ${p(x + r, y - k)} ${p(x + r, y)} c B`);
  }
  rett(x, y, w, h, sp = 1, col = '0 0 0') { this.c.push(`${col} RG ${sp} w ${x.toFixed(2)} ${this.y(y + h)} ${w.toFixed(2)} ${h.toFixed(2)} re S`); }
  // `y` è la riga di base del testo; al: 's' parte da x, 'c' è centrato su x, 'd' finisce in x. rot in gradi, senso antiorario.
  testo(x, y, t, { f = 'H', pt = 10, c = '0 0 0', rot = 0, al = 's' } = {}) {
    if (t == null || t === '') return;
    const w = this.larghezza(t, f, pt), x0 = al === 'c' ? x - w / 2 : al === 'd' ? x - w : x, r = (rot * Math.PI) / 180, co = Math.cos(r).toFixed(4), si = Math.sin(r).toFixed(4);
    this.c.push(`BT /F${f} ${pt} Tf ${c} rg ${co} ${si} ${-si} ${co} ${x0.toFixed(2)} ${this.y(y)} Tm (${codifica(t)}) Tj ET`);
  }
  // Scritto «a penna»: lo stesso testo non esce mai identico (inclinazione e altezza cambiano un poco, sempre le stesse per lo stesso testo).
  penna(x, y, t, { pt = 13, c = '0.09 0.19 0.48', al = 's' } = {}) {
    const s = [...String(t)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, Math.round(x * 3 + y * 5));
    const w = this.larghezza(t, 'M', pt), massimo = w ? Math.min(1.5, (Math.asin(Math.min(1, 0.6 / w)) * 180) / Math.PI) : 0; // una scritta lunga si inclina meno: in fondo non si sposta mai più di 0,6 punti
    this.testo(x, y + ((s % 5) - 2) * 0.25, t, { f: 'M', pt, c, al, rot: (((s % 7) - 3) / 3) * massimo });
  }
}

const NOMI_FONT = { H: 'Helvetica', B: 'Helvetica-Bold', C: 'Courier' };

// Un PDF nuovo con tutti i fogli dati (Foglio[]).
function pdfDaFogli(fogli) {
  const o = [[1, ['<< /Type /Catalog /Pages 2 0 R >>']], [2, [`<< /Type /Pages /Kids [${fogli.map((_, i) => `${10 + i * 2} 0 R`).join(' ')}] /Count ${fogli.length} >>`]]];
  Object.keys(NOMI_FONT).forEach((f, i) => o.push([3 + i, [`<< /Type /Font /Subtype /Type1 /BaseFont /${NOMI_FONT[f]} /Encoding /WinAnsiEncoding >>`]]));
  const font = dalBase64(MANO_PDF.ttf), nome = 'QMNVRX+Caveat', m = MANO_PDF;
  o.push([6, [`<< /Type /Font /Subtype /TrueType /BaseFont /${nome} /FirstChar 32 /LastChar 255 /Widths [${m.larghezze.join(' ')}] /FontDescriptor 7 0 R /Encoding /WinAnsiEncoding >>`]],
    [7, [`<< /Type /FontDescriptor /FontName /${nome} /Flags 32 /FontBBox [${m.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${m.asc} /Descent ${m.desc} /CapHeight ${m.alt} /StemV 80 /FontFile2 8 0 R >>`]],
    [8, [`<< /Length ${font.length} /Length1 ${font.length} >>\nstream\n`, font, '\nendstream']]);
  fogli.forEach((fg, i) => {
    o.push([9 + i * 2, flusso(fg.c.join('\n'))]);
    o.push([10 + i * 2, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fg.w} ${fg.h}] /Resources << /Font << /FH 3 0 R /FB 4 0 R /FC 5 0 R /FM 6 0 R >> >> /Contents ${9 + i * 2} 0 R >>`]]);
  });
  return scriviPdf(o);
}

// Il piano di volo sul modulo ENAV: `modello` sono i byte di modello-fpl.pdf. Si aggiunge un livello di testo sopra la pagina, senza toccare il modulo.
// Le caselle a tacche (una lettera per casella) sono scritte lettera per lettera; la rotta e le altre informazioni vanno a capo sulle righe del modulo.
function pdfPiano(p, modello, tipo = '') {
  const L = typeof totaliPiano === 'function' ? { totaliPiano } : require('./logic.js');
  const tot = L.totaliPiano(p), hhmm = (m) => String(Math.floor(Math.round(m) / 60)).padStart(2, '0') + String(Math.round(m) % 60).padStart(2, '0');
  const quotaMax = Math.max(0, ...p.tratte.map((t) => Number(t.quota) || 0));
  const f = new Foglio(595, 842), PT = 10;
  const caselle = (x0, x1, n, basso, t) => String(t).toUpperCase().slice(0, n).split('').forEach((ch, i) => f.testo(x0 + ((i + 0.5) * (x1 - x0)) / n, basso - 3.3, ch, { f: 'C', pt: PT, al: 'c' }));
  const righe = (t, ...misure) => { // spezza il testo sulle righe del modulo: misure = [x, basso, larghezza in caratteri]
    const parole = String(t).toUpperCase().split(/\s+/).filter(Boolean), fuori = misure.map(() => '');
    let k = 0;
    for (const w of parole) {
      while (k < misure.length && (fuori[k] + (fuori[k] ? ' ' : '') + w).length > misure[k][2]) k++;
      if (k >= misure.length) break;
      fuori[k] += (fuori[k] ? ' ' : '') + w;
    }
    fuori.forEach((s, i) => f.testo(misure[i][0], misure[i][1] - 3.3, s, { f: 'C', pt: 9 }));
  };
  const icao = (x) => String(x || '').toUpperCase();
  const tipoIcao = String(tipo).split(/\s+/)[0].replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4);
  caselle(218.5, 317.8, 7, 214.5, String(p.aereo || '').replace(/[^A-Za-z0-9]/g, '')); // 7 identificazione
  caselle(390.6, 404.8, 1, 214.5, 'V'); caselle(496.7, 510.8, 1, 214.5, 'G'); // 8 regole di volo, tipo di volo
  caselle(190.6, 247.2, 4, 246.7, tipoIcao); if (tipoIcao) caselle(345.8, 360.0, 1, 246.7, 'L'); // 9 tipo di aeromobile e turbolenza
  f.testo(505, 243.4, 'C', { f: 'C', pt: PT }); // 10 equipaggiamento: la S è già stampata, dopo la barra il transponder
  caselle(119.3, 175.9, 4, 280.2, icao(p.da)); caselle(265.8, 322.6, 4, 280.2, String(p.oraPartenza || '').replace(/\D/g, '')); // 13 partenza e ora
  caselle(81.8, 152.8, 5, 315.1, 'N' + String(Number(p.ias) || 0).padStart(4, '0')); // 15 velocità
  caselle(173.2, 244.0, 5, 315.1, quotaMax ? 'A' + String(Math.round(quotaMax / 100)).padStart(3, '0') : '');
  righe(p.tratte.map((t) => t.punto).join(' '), [267, 315, 52], [58, 329.1, 90], [58, 343.4, 90], [58, 357.6, 90], [58, 372.7, 80]); // rotta
  caselle(111.7, 168.5, 4, 413.5, icao(p.a)); caselle(227.6, 284.3, 4, 413.5, hhmm(tot.generale)); // 16 destinazione e EET
  const alt = (a) => (a && (a.icao || (a.ubic ? 'ZZZZ' : ''))) || '';
  caselle(345.2, 401.9, 4, 413.5, alt(p.alt1)); caselle(462.0, 518.8, 4, 413.5, alt(p.alt2));
  const altn = p.alt1 && !p.alt1.icao && p.alt1.ubic ? 'ALTN/' + p.alt1.ubic : '', dof = /^\d{4}-\d\d-\d\d/.test(p.data || '') ? 'DOF/' + p.data.slice(2, 4) + p.data.slice(5, 7) + p.data.slice(8, 10) : '';
  righe([dof, altn, p.note ? 'RMK/' + p.note : ''].filter(Boolean).join(' '), [72, 449.5, 87], [58, 465, 91], [58, 478.5, 91], [58, 493.5, 87]); // 18 altre informazioni
  caselle(94.6, 151.2, 4, 555.2, hhmm(tot.autonomiaMin)); caselle(211.2, 253.7, 3, 555.2, String(Number(p.persone) || 1).padStart(3, '0')); // 19 autonomia e persone a bordo
  f.testo(110, 677.3, icao(p.colore), { f: 'C', pt: PT }); f.testo(110, 742.5, icao(p.pilota), { f: 'C', pt: PT }); // colore dell'aereo, comandante

  const t = new TextDecoder('latin1').decode(modello), tr = t.slice(t.lastIndexOf('trailer'));
  const fine = t.indexOf('/Type/Page>>'), ini = t.lastIndexOf(' obj', fine), pagina = parseInt(t.slice(t.lastIndexOf('\n', ini) + 1, ini), 10);
  const dizionario = t.slice(t.indexOf('<<', ini), fine + 12), nuovo = Number(/\/Size (\d+)/.exec(tr)[1]);
  const base = { dati: modello, size: nuovo, prev: Number(/startxref\s+(\d+)/.exec(t.slice(t.lastIndexOf('startxref')))[1]) };
  const cont = /\/Contents (\d+) 0 R/.exec(dizionario)[1], elenco = new RegExp(`\\n${cont} 0 obj\\s*\\[([^\\]]*)\\]`).exec(t); // i contenuti possono essere un elenco in un oggetto a parte: si riscrive piatto
  const dopo = dizionario.replace(/\/Contents \d+ 0 R/, `/Contents [${elenco ? elenco[1] : cont + ' 0 R'} ${nuovo} 0 R]`).replace('/Font<<', `/Font<</FC ${nuovo + 1} 0 R `);
  return scriviPdf([[nuovo, flusso(f.c.join('\n'))], [nuovo + 1, [`<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>`]], [pagina, [dopo]]], base);
}

if (typeof module !== 'undefined') module.exports = { Foglio, pdfDaFogli, pdfPiano, scriviPdf };
