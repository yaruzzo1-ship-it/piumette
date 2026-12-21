// Il foglio del peso e bilanciamento in PDF: tabella dei carichi, verdetto e grafico dell'inviluppo con la griglia. Si scarica da Peso.
const PDFP = typeof Foglio === 'function' ? { Foglio, pdfDaFogli } : require('./pdf.js');
const LP = typeof virgola === 'function' ? { virgola, giornoIt } : require('./logic.js');

// `a` sono i dati dell'aereo (pesi.js), `v` i carichi (kg e litri per posto), `r` il risultato di calcolaPeso.
function pdfPeso(reg, a, v, r, tipo = '') {
  const f = new PDFP.Foglio(595, 842), n = (x, d = 1) => LP.virgola(Number(x).toFixed(d)), INK = '0.1 0.1 0.1', BLU = '0.09 0.19 0.48';
  f.testo(40, 56, `Peso e bilanciamento: ${reg}`, { f: 'B', pt: 18 });
  f.testo(40, 74, `${tipo || a.modello}, pesata del ${LP.giornoIt(a.pesata)}`, { pt: 10 });
  if (a.falso) f.testo(40, 90, 'Attenzione: dati falsi', { f: 'B', pt: 11, c: '0.7 0.1 0.1' });
  // tabella
  const col = [40, 215, 300, 385, 470, 555], righe = [['Voce', 'Carico', 'Peso (lb)', 'Braccio (in)', 'Momento'], ['Aereo vuoto', '', n(a.vuoto.lb), n(a.vuoto.braccio, 2), n(a.vuoto.lb * a.vuoto.braccio)],
    ...r.posti.map((p) => [p.nome, `${n(v[p.id] || 0, 0)} ${p.unita}`, n(p.lb), n(p.braccio), n(p.momento)]), ['Totale', '', n(r.pesoLb), n(r.cg, 2), n(r.momento)]];
  const top = 104, H = 18;
  righe.forEach((riga, i) => {
    const y = top + i * H, forte = i === 0 || i === righe.length - 1;
    f.linea(col[0], y, col[5], y, 0.7, INK);
    riga.forEach((t, k) => f.testo(k ? col[k + 1] - 6 : col[0] + 5, y + 12.5, t, { f: forte ? 'B' : 'H', pt: 9.5, al: k ? 'd' : 's' }));
  });
  const fondo = top + righe.length * H; f.linea(col[0], fondo, col[5], fondo, 0.7, INK);
  col.forEach((x) => f.linea(x, top, x, fondo, 0.7, INK));
  // risultato
  let y = fondo + 22;
  const lim = r.limiti ? `consentito da ${n(r.limiti[0], 2)} a ${n(r.limiti[1], 2)}` : "fuori dall'inviluppo";
  f.testo(40, y, `Peso ${n(r.pesoLb, 0)} lb (${n(r.pesoKg, 0)} kg), massimo ${a.mtow} lb. Baricentro ${n(r.cg, 2)} pollici, ${lim}.`, { pt: 10 });
  y += 24;
  const colore = r.ok ? '0.05 0.45 0.2' : '0.75 0.1 0.1';
  f.rett(40, y - 15, 515, 24 + r.motivi.length * 14, 1.6, colore);
  f.testo(48, y, r.ok ? 'Puoi partire' : 'Non puoi partire', { f: 'B', pt: 14, c: colore });
  r.motivi.forEach((m, i) => f.testo(48, y + 16 + i * 14, m, { pt: 10 }));
  // grafico dell'inviluppo
  const gx = 90, gy = y + 60 + r.motivi.length * 14, gw = 450, gh = 842 - gy - 70;
  const xs = a.inviluppo.map((p) => p[0]), ys = a.inviluppo.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs, r.cg) - 1), x1 = Math.ceil(Math.max(...xs, r.cg) + 1), y0 = Math.floor((Math.min(...ys) - 100) / 100) * 100, y1 = Math.ceil((Math.max(...ys, r.pesoLb) + 100) / 100) * 100;
  const X = (x) => gx + ((x - x0) / (x1 - x0)) * gw, Y = (yy) => gy + gh - ((yy - y0) / (y1 - y0)) * gh;
  const tx = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i), ty = Array.from({ length: (y1 - y0) / 100 + 1 }, (_, i) => y0 + i * 100);
  tx.forEach((x) => { f.linea(X(x), gy, X(x), gy + gh, 0.4, '0.6 0.6 0.6'); f.testo(X(x), gy + gh + 12, String(x), { pt: 8, al: 'c' }); });
  ty.forEach((yy) => { f.linea(gx, Y(yy), gx + gw, Y(yy), 0.4, '0.6 0.6 0.6'); f.testo(gx - 6, Y(yy) + 3, String(yy), { pt: 8, al: 'd' }); });
  f.rett(gx, gy, gw, gh, 0.8, INK);
  f.poligono(a.inviluppo.map(([x, yy]) => [X(x), Y(yy)]), 1.8, BLU, '0.9 0.93 0.98');
  f.linea(X(r.cg), Y(y0), X(r.cg), Y(r.pesoLb), 0.8, '0.4 0.4 0.4', '3 3'); f.linea(X(x0), Y(r.pesoLb), X(r.cg), Y(r.pesoLb), 0.8, '0.4 0.4 0.4', '3 3');
  f.cerchio(X(r.cg), Y(r.pesoLb), 4.5, r.ok ? '0.05 0.45 0.2' : '0.75 0.1 0.1', '1 1 1', 1.2);
  f.testo(gx + gw / 2, gy + gh + 26, 'braccio (pollici)', { pt: 9, al: 'c' });
  f.testo(24, gy + gh / 2, 'peso (libbre)', { pt: 9, al: 'c', rot: 90 });
  return PDFP.pdfDaFogli([f]);
}

if (typeof module !== 'undefined') module.exports = { pdfPeso };
