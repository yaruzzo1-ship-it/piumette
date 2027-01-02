// Il teatrino di carta dietro l'app: scena di Como, cose appese che oscillano, una scenetta sul lago e un uccellino per ogni scheda, e i blocchi di ogni scheda raccolti in fogli.
// Non sa niente dei dati: guarda solo la pagina che l'app disegna.
{
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const crea = (classe, html) => { const e = document.createElement('div'); e.className = classe; e.innerHTML = html; e.setAttribute('aria-hidden', 'true'); return e; };
  const f = (v, d) => `<path style="fill:var(--${v})" d="${d}"/>`;

  // ---- la sagoma di Como: Tempio Voltiano, Broletto, Duomo, case del lungolago. Finestre e archi sono fori.
  function como() {
    const r = (x, y, w, a) => `<rect x="${x}" y="${y}" width="${w}" height="${a}"/>`, p = (d) => `<path d="${d}"/>`;
    const casa = (x, y, w, t) => p(`M${x} 170V${y}l${w / 2} ${-t} ${w / 2} ${t}V170z`);
    const foro = (x, y, w, a) => p(`M${x} ${y + a}v${-a + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + a}z`);
    const c = r(0, 160, 415, 10) + casa(0, 124, 26, 9) + r(34, 156, 74, 14) + p('M38 156v-5h66v5zM42 126h58v4H42zM40 126l31-15 31 15zM52 116v-8h38v8zM54 108c0-22 34-22 34 0zM68 92h6v-7h-6z') + [44, 54, 64, 74, 84, 94].map((x) => r(x, 130, 5, 22)).join('')
      + casa(114, 128, 24, 8) + r(142, 78, 17, 92) + p('M140 78h21v-6h-4v3h-4v-3h-5v3h-4v-3h-4zM143 72l7.500-14 7.500 14z') + p('M164 170v-58l5-3V96l2.500-9 2.500 9v9l11-13V80l2.500-10 2.500 10v12l11 13v-9l2.500-9 2.500 9v13l5 3v58z')
      + r(200, 116, 74, 54) + p('M200 116l6-8h62l6 8z') + r(224, 84, 44, 26) + p('M221 84h50v-4h-50zM224 80c0-44 44-44 44 0zM241 47v-12h10v12zM239 35h14l-7-12zM245 24v-9h-3v-2h3v-4h2v4h3v2h-3v9zM276 170v-46l9-9 9 9v46z')
      + casa(296, 122, 28, 10) + casa(322, 134, 24, 8) + r(347, 92, 13, 78) + p('M345 92h17l-8.500-17z') + casa(360, 126, 28, 9) + casa(386, 134, 29, 8);
    const b = '<circle cx="187.500" cy="116" r="6.500"/><circle cx="150.500" cy="108" r="4"/>' + foro(183, 144, 9, 18) + foro(170, 146, 6, 15) + foro(199, 146, 6, 15) + [214, 228, 242, 256].map((x) => foro(x, 126, 6, 20)).join('') + [230, 243, 256].map((x) => foro(x, 90, 5, 13)).join('') + foro(147, 84, 7, 12) + foro(350, 98, 7, 13)
      + [[6, 134], [15, 134], [119, 138], [128, 138], [301, 132], [312, 132], [301, 146], [312, 146], [327, 143], [336, 143], [366, 136], [377, 136], [366, 149], [377, 149], [392, 143], [403, 143], [281, 134]].map(([x, y]) => r(x, y, 5, 7)).join('');
    return `<g style="fill:var(--como)">${c}</g><g style="fill:var(--finestre)">${b}</g>${f('rame', 'M224 80c0-44 44-44 44 0z')}`;
  }
  const onda = (passo, a, su) => { let d = `M-30 ${su}`; for (let x = -30; x < 445; x += passo) d += `q${passo / 2} ${-a} ${passo} 0`; return d + 'V130H-30z'; };
  // il tempo, sempre di carta: tetto di nuvole sulle cime, strisce di velina per la nebbia, stelle ritagliate
  const smerlo = (y, passo, a, x0) => { let d = `M-30 -300V${y}`; for (let x = x0; x < 450; x += passo) d += `q${passo / 2} ${a} ${passo} 0`; return d + 'V-300z'; };
  const soffitto = f('nube2', smerlo(262, 62, 44, -30)) + f('nube', smerlo(228, 78, 52, -52));
  const velina = (n) => f('velina', ['', 'M-30 30q40-26 90-12t96-6 92 8 104-10 100 12V62q-60 14-118 4t-120 6-130-4-114 4z', 'M-30 26q60-18 130-6t130-4 120 4 100-6V46q-90 10-170 2t-150 4-160-2z', 'M-30 34q50-30 110-14t110-10 120 12 140-8V78q-80 12-160 2t-160 6-160-4z'][n]);
  const stelle = [[30, 40], [78, 120], [120, 22], [168, 86], [214, 30], [262, 130], [300, 58], [348, 18], [384, 104], [52, 196], [322, 190], [196, 170]].map(([x, y], i) => { const a = i % 3 ? 3.5 : 5.5; return f('astro', `M${x} ${y - a}l${a * .3} ${a * .7} ${a * .7} ${a * .3}-${a * .7} ${a * .3}-${a * .3} ${a * .7}-${a * .3}-${a * .7}-${a * .7}-${a * .3} ${a * .7}-${a * .3}z`); }).join('');
  const STRATI = [ // profondità, distanza dal fondo, altezza, disegno
    [3, 0, 560, f('cielo2', 'M0 46C40 20 70 52 112 34s70-34 118-12 66 22 108 0 52-12 77 4v560H0z')],
    [2, 230, 330, stelle, 0, 'stelle'],
    [5, 226, 110, '<path style="stroke:var(--filo);opacity:.65"/><circle style="fill:var(--astro)" r="33"/>', 0, 'astro'],
    [7, 120, 230, f('monti', 'M0 120l34-26 28 10 40-38 26 20 30-16 36 34 40-20 34 16 50-52 36 18 34-26 27 10v182H0z')],
    [11, 110, 220, f('bosco', 'M0 128l22-22 26-8 24 18 30 22 40 14 60 8 46-18 34-40 30-44 26-26 24-6 26 12 27 26v160H0zM36 100V72h4v-5h3v5h4v-5h3v5h4v28zM337 30V10h-2V6h3l4-6 4 6h3v4h-2v20z') + '<path d="M262 142L330 46" stroke="#a9cfae" stroke-width="3" stroke-dasharray="7 3" fill="none"/><path fill="#f4c542" d="M290 94l9 6-6 9-9-6z"/>'],
    [9, 0, 560, soffitto, 0, 'soffitto'], [13, 150, 90, velina(3), 5, 'velina nebbia'],
    [16, 104, 150, f('case', 'M0 150V96l14-10 14 10v-8l16-11 16 11v14h12V86l13-9 13 9v-4l12-8 12 8v68h128V84l14-10 14 10v8h10V78l15-10 15 10v10h12v-9l12-8 12 8v7h16V74l15-10 14 10v76z')],
    [22, 98, 170, como()],
    [24, 118, 74, velina(1), 9, 'velina nebbia'], [22, 128, 60, velina(2), 6, 'velina foschia'],
    [27, 66, 60, f('lago1', onda(38, 13, 14)), 7], [33, 46, 60, f('lago2', onda(46, 16, 16)), 7], [40, 26, 60, f('lago3', onda(54, 18, 18)), 7],
  ];

  // ---- le cose appese, diverse per ogni scheda
  const s = (w, a, vb, d) => `<svg width="${w}" height="${a}" viewBox="0 0 ${vb}">${d}</svg>`, P = (c, d) => `<path fill="${c}" d="${d}"/>`;
  const nuvola = (w) => `<svg width="${w}" height="${w * .55}" viewBox="0 0 120 66">${f('nube2', 'M22 62a18 18 0 01-2-36 24 24 0 0144-12 20 20 0 0134 12 17 17 0 01-2 36z')}</svg><svg style="position:absolute;left:0;top:${w * .06}px" width="${w}" height="${w * .55}" viewBox="0 0 120 66">${f('nube', 'M14 62a14 14 0 012-28 19 19 0 0135-9 16 16 0 0128 6 14 14 0 0124 6 12.500 12.500 0 01-1 25z')}</svg>`;
  const piuma = (a, c, d) => s(a * .42, a, '42 100', P(c, 'M21 0C38 16 42 40 36 58l-7 3 5 4c-3 8-7 13-11 16l-1 19h-2l-1-19c-6-4-10-10-12-17l6-3-8-2C0 38 6 14 21 0z') + P(d, 'M20.300 12h1.400l.8 70h-3zM21 34l11-9v2L21 38zM21 50l12-9v2L21 54zM21 64l9-6v2l-9 8zM21 34L10 25v2l11 11zM21 50L9 41v2l12 11zM21 64l-9-6v2l9 8z'));
  const idro = (w) => s(w, w * .52, '130 68', P('#c8382f', 'M18 22l-8-18h10l14 16h34l8-8h22l10 12c14 1 24 5 24 10s-8 8-20 8H42z') + P('#fbfaf4', 'M44 6h66v7H44zM42 56h74c6 0 10-3 12-6l-86-1c-6 0-12 2-18 7z') + P('#9fd3dc', 'M70 21l6-6h9v8H70zM88 15h9l7 8H88z') + P('#1d3a4c', 'M58 42h3l-4 8h-3zM92 42h3l5 8h-3zM131 20h3v28h-3z'));
  const sole = s(62, 62, '62 62', P('#e0822c', 'M31 0l6 11 10-7 1 12 13-1-6 11 7 5-7 5 6 11-13-1-1 12-10-7-6 11-6-11-10 7-1-12-13 1 6-11-7-5 7-5-6-11 13 1 1-12 10 7z')) + `<svg style="position:absolute;left:14px;top:14px" width="34" height="34"><circle cx="17" cy="17" r="17" fill="#f4c542"/></svg>`;
  const goccia = s(15, 22, '15 22', P('#2f6fb4', 'M7.500 0C11 8 15 11 15 15a7.500 7.500 0 01-15 0C0 11 4 8 7.500 0z'));
  const mappa = s(78, 56, '78 56', P('#fbfaf4', 'M0 6L26 0v50L0 56zM52 6l26-6v50l-26 6z') + P('#dcd6c2', 'M26 0l26 6v50L26 50z') + P('#7fc0ce', 'M4 30l18-12v16L4 44zM56 12l18 6v10L56 24z') + '<path d="M8 46L30 28l16 8 24-24" fill="none" stroke="#c8382f" stroke-width="3" stroke-dasharray="6 4"/>');
  const bussola = s(56, 56, '56 56', '<circle cx="28" cy="28" r="28" fill="#b0590f"/>') + `<svg style="position:absolute;left:6px;top:6px" width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="#fbfaf4"/>${P('#c8382f', 'M22 4l6 18H16z')}${P('#1d3a4c', 'M22 40l-6-18h12z')}</svg>`;
  const bilancia = s(120, 72, '120 72', P('#3f8f5c', 'M58 0h4v8h48v5H10V8h48z') + P('#1d3a4c', 'M15 13h1l14 32h-2L16 18 4 45H2zM104 13h1l13 32h-2l-12-27-12 27h-2z') + P('#f4c542', 'M0 45h32c-2 14-30 14-32 0zM88 45h32c-2 14-30 14-32 0z'));
  const valigia = s(58, 46, '58 46', P('#1d3a4c', 'M18 0h22v12h-5V5H23v7h-5z') + P('#b9683a', 'M0 10h58v36H0z') + P('#f4c542', 'M10 10h6v36h-6zM42 10h6v36h-6z'));
  const blu = ['#2f6fb4', '#9fd3dc'], oro = ['#f4c542', '#b9683a'], rosa = ['#e58aa0', '#fbfaf4'], viola = ['#8f64b8', '#e7d9f5'], panna = ['#fbfaf4', '#7fc0ce'];
  // ---- gli uccellini: corpo e ali sono fogli separati, così l'ala sbatte sul corpo
  const su = (x, y, html, classe = '') => `<div class="pezzo ${classe}" style="left:${x}px;top:${y}px">${html}</div>`;
  const SPECIE = { // corpo, pancia, ala, ala dietro, becco, disegno in più
    gabbiano: ['#fbfaf4', '#cfdde0', '#8fa9b8', '#6c8898', '#f0932b', P('#1d3a4c', 'M1 20l9-2 1 6-9 1z')],
    rondine: ['#3a78b5', '#fbfaf4', '#1f4a70', '#163650', '#f4c542', P('#c8382f', 'M48 19l6-3-1 6-6 4z') + P('#3a78b5', 'M10 19L-9 13l12 7-12 9 15-3z')],
    piccione: ['#7f93ad', '#a9b8ca', '#5f7390', '#4b5d78', '#f4c542', P('#3f8f5c', 'M39 14c4 3 8 5 13 5l-3 6c-5 0-9-2-12-5z')],
    pettirosso: ['#8a5a3c', '#fbeed6', '#6b4129', '#54321f', '#1d3a4c', P('#e0622c', 'M53 12c4 7-1 17-10 20-3-5-4-9-3-15 4-1 8-3 9-7z')],
    gazza: ['#1d3a4c', '#fbfaf4', '#2f6fb4', '#12293a', '#12293a', P('#1d3a4c', 'M10 19L-10 24l2 4 20-2z')],
    martino: ['#1f7fb8', '#ee8a2f', '#175f8f', '#114a70', '#1d3a4c', P('#1d3a4c', 'M54 12l17 3-17 3z') + P('#fbfaf4', 'M42 17l8 1-6 5z')],
  };
  const corpo = ([c, pancia, , , becco, extra], w, zampe) => s(w, w * 40 / 62, '62 40', (zampe ? P('#c4501c', 'M27 30h2v10h-2zM34 30h2v10h-2z') : '') + P(becco, 'M53 11l9 4-9 4z') + P(c, 'M0 19l13-2C20 10 31 13 39 11 41 5 54 4 56 13c1 12-9 21-22 21-9 0-16-4-21-10L1 26z') + P(pancia, 'M52 20C49 29 42 34 34 34c-8 0-14-3-19-8 14 3 27 1 37-6z') + extra + '<circle cx="49" cy="12.500" r="1.700" fill="#1d3a4c"/><circle cx="49.600" cy="12" r=".6" fill="#fff"/>');
  const ala = (c, w) => s(w * .5, w * .55, '31 34', P(c, 'M4 34C-3 20 0 8 10 0c1 5 3 6 6 7 1 5 3 6 6 7 0 5 2 6 5 8 0 6-4 11-9 12z'));
  const vola = (specie, w, extra = '') => { const c = SPECIE[specie]; return `<div class="uccello" style="width:${w}px;height:${w * .65}px">${su(w * .36, -w * .28, ala(c[3], w), 'ala')}${extra}${su(0, 0, corpo(c, w))}${su(w * .24, -w * .22, ala(c[2], w), 'ala')}</div>`; };
  const fermo = (specie, w) => { const c = SPECIE[specie]; return `<div class="uccello" style="width:${w}px;height:${w * .65}px">${su(0, 0, corpo(c, w, 1))}${su(w * .13, w * .26, s(w * .5, w * .24, '31 15', P(c[2], 'M31 2C27 13 16 16 0 11l7-3-5-2 8-2-3-3c8 1 15-3 24 1z')))}</div>`; };
  const lettera = (w) => su(w * .82, w * .2, s(w * .36, w * .25, '26 18', P('#fbfaf4', 'M0 0h26v18H0z') + P('#dcd6c2', 'M0 0h26L13 11z') + '<circle cx="13" cy="10" r="3" fill="#c8382f"/>'));

  // ---- le scenette sul lago: una per scheda, in Meteo una per ogni tempo. Spuntano dalle onde.
  const legno = '#8a4f2d', scuro = '#1d3a4c';
  const vela = (w, a, b) => su(0, 0, s(w, w * 1.15, '64 74', P(scuro, 'M30 0h3v60h-3z') + P(a, 'M28 5v47H4z') + P(b, 'M35 12c10 12 17 26 19 40H35z'))) + su(0, w * .86, s(w, w * .29, '64 18', P('#b0332a', 'M0 0h64L53 18H10z') + P('#fbfaf4', 'M0 0h64l-2.500 4H2.500z')));
  const lucia = (w, carico) => su(0, 0, s(w, w * .5, '120 60', `<path d="M24 46C24 2 58 2 58 46M44 46C44-3 80-3 80 46M66 46C66 2 98 2 98 46" fill="none" stroke="#e8b04a" stroke-width="3.500"/>`)) + carico + su(0, w * .29, s(w, w * .24, '120 29', P(legno, 'M0 0c12 6 30 8 60 8s48-2 60-8c-4 16-16 29-30 29H30C16 29 4 16 0 0z') + P('#c98a52', 'M0 0c12 6 30 8 60 8s48-2 60-8l-2 6c-14 5-32 7-58 7S16 11 2 6z')));
  const boa = (c) => s(26, 34, '26 34', P(c, 'M10 0h6v6h3l6 28H1L7 6h3z') + P('#fbfaf4', 'M5.200 14h15.600l1.700 8h-19z'));
  const pontile = (w) => s(w, 26, `${w} 26`, P(legno, `M8 4h6v22H8zM${w - 16} 4h6v22h-6z`) + P('#c98a52', `M0 0h${w}v6H0z`));
  const manica = s(8, 100, '8 100', P(scuro, 'M2 0h4v100H2z')) + su(6, 3, s(56, 20, '56 20', P('#ee7a22', 'M0 0l14 1.500v17L0 20zM28 3l14 1.500v11L28 17z') + P('#fbfaf4', 'M14 1.500L28 3v14l-14 1.500zM42 4.500L56 6v8l-14 1.500z')), 'sventola');
  const barchetta = (w) => su(w * .24, 0, s(w * .52, w * .3, '44 25', P('#dcd6c2', 'M22 0l22 25H0z') + P('#fbfaf4', 'M22 0v25H0z'))) + su(0, w * .27, s(w, w * .29, '84 24', P('#fbfaf4', 'M0 0h84L67 24H17z') + P('#7fc0ce', 'M8 0h20l-5 10-10 2zM54 24l6-10 13 2-6 8z') + '<path d="M22 17l14-9 12 7 18-10" fill="none" stroke="#c8382f" stroke-width="2.600" stroke-dasharray="5 3"/>'));
  const bandiera = (c) => s(30, 58, '30 58', P(scuro, 'M5 0h3v34H5z') + P(c, 'M8 1l20 7-20 8z') + P('#f4c542', 'M2 32h9l4 26H-2z'));
  const anatra = (w, testa = '#2f7d57', c = '#b9875a', petto = '#7a4a2c') => s(w, w * .7, '50 35', P('#f0a52c', 'M44 8l6 3-6 3z') + P(testa, 'M31 20c0-6-1-8-1-12 0-10 15-10 15 0 0 6-4 7-3 14z') + P('#fbfaf4', 'M30.500 17h11l.5 3H31z') + P(c, 'M0 17c5 2 8 3 13 2 6-3 12-2 17 0h12c3 9-3 16-12 16H12C5 35 1 27 0 17z') + P(petto, 'M9 23c8-4 16-4 22 0-4 7-15 9-22 0z') + '<circle cx="39" cy="7.500" r="1.400" fill="#1d3a4c"/>');
  const cigno = (w) => su(0, 0, s(w, w * .95, '64 61', P('#f0932b', 'M55 9l8 5-8 2z') + P(scuro, 'M52 7l5 2v5l-4-1z') + P('#fffdf6', 'M36 45c10-8-2-20 1-33C39 1 54 0 56 10l-3 4c-3-4-8-4-9 1-1 9 9 17 5 31z') + P('#fffdf6', 'M0 36c4 1 7 0 10-3 10-6 38-3 40 8-1 12-9 20-20 20H17C7 61 1 49 0 36z') + '<circle cx="51" cy="8.500" r="1.300" fill="#1d3a4c"/>')) + su(w * .06, w * .42, s(w * .6, w * .36, '38 23', P('#cfdde0', 'M0 2c6 3 10-2 17-2 9 0 17 5 21 12-8 2-9 5-15 5-2 3-5 4-9 3C6 19 1 12 0 2z')));
  const canne = s(54, 82, '54 82', P('#3f8f5c', 'M10 82C10 50 6 30 0 16c10 14 15 36 15 66zM26 82c0-30 4-50 14-66-6 20-9 40-9 66zM38 82c0-20 5-34 16-46-8 16-11 30-11 46z') + P('#5f7a3a', 'M18 82V8h2v74zM33 82V24h2v58z') + P(legno, 'M16 10a3 3 0 016 0v18a3 3 0 01-6 0zM31 26a3 3 0 016 0v16a3 3 0 01-6 0z'));
  const ombrello = (a, b, veste) => su(6, 18, s(22, 44, '22 44', P('#f0c9a4', 'M11 0a6 6 0 010 12 6 6 0 010-12z') + P(veste, 'M6 12h10l5 32H1z'))) + su(0, 0, s(36, 22, '36 22', P(a, 'M0 19C1-5 35-5 36 19l-6-3-6 3-6-3-6 3-6-3z') + P(b, 'M12 19C12 8 15 2 18 1c3 1 6 7 6 18l-6-3z')));
  const pupazzo = s(44, 70, '44 70', '<circle cx="22" cy="50" r="19" fill="#fbfaf4"/><circle cx="22" cy="24" r="12.500" fill="#fffdf6"/>' + P('#c8382f', 'M10 32c8 5 16 5 24 0l1 6c-3 2-6 3-9 3l2 13-7 1-1-14c-4 0-8-1-11-3z') + P(scuro, 'M12 14h20v-3h-4V0H16v11h-4zM17 20h3v3h-3zM25 20h3v3h-3z') + P('#ee7a22', 'M22 25l12 3-12 2z'));
  const abete = (w) => s(w, w * 1.5, '48 72', P(legno, 'M21 58h6v14h-6z') + P('#2c6b58', 'M24 0l14 22h-7l11 18h-8l14 20H0l14-20H6l11-18h-7z') + P('#fbfaf4', 'M24 0l9 14-5 3-4-3-5 4-4-4zM17 22h14l5 8-6 3-6-4-6 5-6-4zM14 40h20l6 9-8 3-7-4-8 5-9-4z'));
  const galletto = su(0, 44, s(50, 66, '50 66', P(scuro, 'M23.500 0h3v66h-3zM8 20h34v2.500H8z') + '<circle cx="8" cy="21" r="3.500" fill="#f4c542"/><circle cx="42" cy="21" r="3.500" fill="#f4c542"/>')) + su(0, 0, s(50, 48, '50 48', P(scuro, 'M2 42h38v-4l10 5.500-10 5.500v-4H2l-4 5v-12z') + P('#c8382f', 'M17 40C8 36 5 26 8 20 2 20 0 12 3 4c8 1 13 8 15 15 6 3 11-1 12-9l12 2c1 14-4 25-14 28z') + P('#f4c542', 'M3 4c8 1 13 8 15 15-3 1-7 0-10 1C2 20 0 12 3 4zM42 11l7 3-7 3z') + P('#972620', 'M29 11c-1-6 2-6 3-3 1-5 5-5 5 0 3-3 6 0 5 4z') + '<circle cx="37.500" cy="13" r="1.400" fill="#fffdf6"/>'), 'gira');
  const lanterna = su(30, 11, s(20, 28, '20 28', P(scuro, 'M9 0h2v5h5v4H4V5h5zM4 24h12v4H4z') + P('#ffd84a', 'M5 9h10v15H5z') + P('#fff3b8', 'M8 12h4v9H8z')));
  const bagagli = su(33, 4, s(24, 20, '58 46', P(scuro, 'M18 0h22v12h-5V5H23v7h-5z') + P('#2f6fb4', 'M0 10h58v36H0z') + P('#f4c542', 'M10 10h6v36h-6zM42 10h6v36h-6z'))) + su(56, -2, s(30, 26, '58 46', P(scuro, 'M18 0h22v12h-5V5H23v7h-5z') + P('#b9683a', 'M0 10h58v36H0z') + P('#f4c542', 'M10 10h6v36h-6zM42 10h6v36h-6z'))) + su(37, -8, s(18, 13, '58 46', P(scuro, 'M18 0h22v12h-5V5H23v7h-5z') + P('#c8382f', 'M0 10h58v36H0z')));
  const cavalletto = s(54, 72, '54 72', P(legno, 'M25 0h4v72h-4zM12 20h4L7 72H3zM38 20h4l9 52h-4z') + P('#c98a52', 'M4 46h46v4H4z') + P('#fffdf6', 'M5 8h44v38H5z') + P('#9fd3dc', 'M8 11h38v20H8z') + P('#2c86a0', 'M8 31h38v12H8z') + P('#3f7f74', 'M8 31l10-9 8 6 9-10 11 13z') + P('#c8382f', 'M20 34h14l-3 4H23z'));
  const LAGO = { // x, altezza sul fondo del punto più basso, piano (0 davanti a Como, 1 e 2 tra le onde), larghezza, altezza, disegno
    volo: () => [[264, 96, 0, 84, 118, su(28, 0, manica) + su(0, 92, pontile(84))], [222, 84, 1, 26, 34, boa('#c8382f')], [112, 88, 1, 58, 67, vela(58, '#f4c542', '#2f6fb4')]],
    meteo: () => [[304, 96, 0, 50, 110, galletto], ...({
      pioggia: [[36, 106, 0, 36, 62, ombrello('#f4c542', '#e0822c', '#2f6fb4')], [150, 106, 0, 36, 62, ombrello('#c8382f', '#e58aa0', scuro)], [196, 106, 0, 36, 62, ombrello('#8f64b8', '#e7d9f5', '#2c7044')]],
      neve: [[22, 96, 0, 48, 72, abete(48)], [186, 104, 0, 44, 70, pupazzo], [236, 96, 0, 36, 54, abete(36)]],
      foschia: [[166, 82, 1, 116, 62, lucia(116, lanterna)]],
    }[{ temporale: 'pioggia', nebbia: 'foschia' }[tempo] || tempo] || [[30, 86, 1, 56, 65, vela(56, '#c8382f', '#f4c542')], [196, 88, 1, 46, 53, vela(46, '#3f8f5c', '#fbfaf4')]])],
    piano: () => [[29, 104, 1, 296, 34, `<svg width="296" height="34">${['stroke="#54402a" stroke-width="1.600"', 'stroke="#fffdf6" stroke-width="4.500" stroke-dasharray="9 7"'].map((x) => `<path d="M0 3Q148 58 296 3" fill="none" ${x}/>`).join('')}</svg>`, 'rotta'], [22, 82, 1, 30, 58, bandiera('#3f8f5c')], [318, 82, 1, 30, 58, bandiera('#c8382f')], [92, 82, 1, 84, 48, barchetta(84)]],
    peso: () => [[74, 82, 1, 124, 62, lucia(124, `<div class="pezzo" style="left:7px;top:14px">${bagagli}</div>`)], [292, 74, 2, 44, 31, anatra(44)], [40, 74, 2, 20, 14, anatra(20, '#f4c542', '#f7d774', '#e8b04a')]],
    galleria: () => [[40, 96, 0, 96, 92, su(0, 66, pontile(96)) + su(22, 0, cavalletto)], [286, 84, 1, 50, 58, vela(50, '#e58aa0', '#fbfaf4')]],
    piuma: () => [[26, 82, 1, 62, 59, cigno(62)], [92, 74, 2, 24, 17, anatra(24, '#aab4b8', '#c4ccce', '#98a4a9')], [306, 84, 1, 54, 82, canne]],
  };
  const POSATI = { volo: 'gabbiano', meteo: 'rondine', piano: 'piccione', peso: 'pettirosso', piuma: 'martino', galleria: 'gazza' };

  const COSE = { // x, filo dall'alto (negativo: distanza dal fondo), disegno, quanto si muove
    volo: [[34, 92, nuvola(60), 1], [350, 104, nuvola(54), 1], [306, -282, nuvola(92), .8], [70, -262, nuvola(70), .8], [196, -262, idro(104), .8], [40, -196, piuma(54, ...blu), 1.3], [258, -296, piuma(48, ...rosa), 1.3], [112, -318, vola('gabbiano', 50), .8]],
    meteo: [[72, 92, sole, 1], [214, 96, nuvola(96), .8], [186, 152, goccia, 1.4], [214, 164, goccia, 1.4], [240, 150, goccia, 1.4], [334, 88, nuvola(56), 1], [286, -290, nuvola(110), .8], [262, -214, goccia, 1.4], [300, -200, goccia, 1.4], [70, -276, sole, 1]],
    piano: [[99, 80, mappa, .7], [275, 82, bussola, .8], [150, -290, idro(104), .8], [320, -310, nuvola(64), .8], [46, -222, vola('piccione', 52, lettera(52)), .8]],
    peso: [[126, 72, bilancia, .6], [226, 92, valigia, .9], [286, 84, nuvola(48), .9], [196, -286, bilancia + su(8, -17, fermo('pettirosso', 38)), .7], [60, -250, valigia, 1.1], [330, -270, nuvola(76), .8]],
    galleria: [[92, 78, piuma(50, ...rosa), 1], [188, 88, nuvola(70), .8], [284, 76, piuma(56, ...oro), .9], [46, -250, piuma(58, ...blu), 1.2], [330, -262, piuma(62, ...rosa), 1.2], [196, -236, vola('gazza', 50), .8]],
    piuma: [[76, 76, piuma(64, ...viola), .9], [124, 84, piuma(54, ...blu), 1], [188, 80, piuma(72, ...oro), .9], [250, 84, piuma(54, ...rosa), 1], [300, 76, piuma(64, ...panna), .9], [60, -300, piuma(70, ...blu), 1.2], [326, -310, piuma(76, ...viola), 1.2], [214, -300, nuvola(74), .8]],
  };

  // la scheda Meteo appende il tempo che fa; nelle altre, col sereno spariscono le nuvole
  const luna = s(58, 58, '58 58', f('astro', 'M38 2a28 28 0 1018 36A24 24 0 0138 2z')), fiocco = s(20, 20, '20 20', '<path d="M10 0v20M1 5l18 10M1 15L19 5" stroke="#fff" stroke-width="3.4"/>'), fulmine = s(34, 58, '34 58', P('#f4c542', 'M20 0L2 32h12L8 58l24-34H19z'));
  const riparo = () => ['pioggia', 'temporale', 'neve'].includes(tempo); // col brutto tempo gli uccelli in cielo si riparano
  const rondini = [[186, -250, vola('rondine', 44), .9]];
  function cose(scheda) {
    if (scheda !== 'meteo') return COSE[scheda].filter((c) => (tempo !== 'sereno' || !c[2].includes('--nube2')) && !(riparo() && c[2].includes('pezzo ala')));
    const chiaro = [momento === 'notte' ? luna : sole, 1], cade = { pioggia: goccia, temporale: goccia, neve: fiocco }[tempo], n = (w) => [nuvola(w), .8];
    if (tempo === 'sereno') return [[104, 84, ...chiaro], [200, -276, ...chiaro], [120, -238, vola('rondine', 44), .9]];
    if (tempo === 'nuvole' || tempo === 'foschia') return [[104, 84, ...chiaro], [202, 92, ...n(84)], [282, 86, ...n(48)], [286, -290, ...n(110)], [70, -276, ...chiaro], ...rondini];
    return [[80, 90, ...n(100)], [214, 98, ...n(84)], [324, 88, ...n(74)], [286, -300, ...n(110)], [92, -290, ...n(90)], ...(cade ? [[62, 152, cade, 1.4], [98, 160, cade, 1.4], [200, 154, cade, 1.4], [232, 162, cade, 1.4], [322, 148, cade, 1.4], [262, -222, cade, 1.4], [306, -212, cade, 1.4], [88, -218, cade, 1.4]] : []), ...(tempo === 'temporale' ? [[152, 100, fulmine, 1.2], [190, -262, fulmine, 1.2]] : [])];
  }

  const scena = crea('scena', '<div class="palco"></div>'), palco = scena.firstChild;
  const tenda = '<svg viewBox="0 0 13 812" preserveAspectRatio="none"><path style="fill:var(--sipario2)" d="M0 0h12c4 90-5 170-1 260s-5 180-1 280 3 180-3 272H0z"/><path style="fill:var(--sipario)" d="M0 0h7c3 100-3 160-1 250s-3 200-1 290-1 180-2 272H0z"/></svg>';
  document.body.prepend(scena, crea('quinte', tenda + tenda));
  const strati = STRATI.map(([p, giu, a, d, mosso = 0, tempo = ''], i) => { const e = crea('strato ' + (tempo && tempo !== 'astro' ? 'tempo ' : '') + tempo, `<svg width="415" height="${a}">${d}</svg>`); e.style.bottom = giu + 'px'; palco.append(e); return { e, p, mosso, i }; });
  // in Piuma l'idrovolante ammara e resta a galla, con i galleggianti dietro alla seconda onda
  palco.insertBefore(crea('strato ammarato', `<div>${idro(124)}<svg class="schiuma" width="150" height="12">${f('nube', 'M0 12q9-10 20-5t22-3 24 3 24-4 22 4 20-1 18 6z')}</svg></div>`), strati.at(-2).e);
  const lago = strati.at(-3).e, astro = palco.querySelector('.astro circle');
  // pioggia e neve: strisce e dischetti di carta, ripetuti ogni 406 px così la discesa non ha fine
  const cade = (classe, n, pezzo) => { const uno = Array.from({ length: n }, (_, i) => pezzo((i * 97) % 440, (i * 151) % 406, i)).join(''), e = crea('strato tempo cade ' + classe, `<div><svg width="440" height="1624">${[0, 1, 2, 3].map((j) => `<g transform="translate(${26 - 26 * j / 4} ${j * 406})">${uno}</g>`).join('')}</svg></div>`); e.style.cssText = 'bottom:60px;top:0'; e.firstChild.style.cssText = 'position:absolute;top:-406px;left:0'; palco.insertBefore(e, lago); };
  cade('pioggia', 34, (x, y) => `<path d="M${x} ${y}l-1.6 25" stroke="#dcebf0" stroke-width="2.4"/><path d="M${x + 1.6} ${y + 2}l-1.6 25" stroke="#4f86a8" stroke-width="1.4"/>`);
  cade('neve', 40, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${2 + i % 3}" fill="#fff"/>`);
  let k = 1, alto = 812;
  const misura = () => { k = Math.min(innerWidth, 480) / 375; alto = innerHeight / k; palco.style.setProperty('--k', k); palco.style.setProperty('--alto', alto + 'px'); };

  // le scenette spuntano dalle onde e ci tornano sotto; l'uccellino spunta da dietro la linguetta toccata
  let sulLago = [], posato = null;
  function spunta(scheda) {
    sulLago.forEach((e) => { if (calmo || inVolo) e.remove(); else e.animate([{ translate: '0 0' }, { translate: '0 170px' }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove(); });
    sulLago = inVolo ? [] : LAGO[scheda]().map(([x, giu, piano, w, a, html, classe = 'galla'], i) => {
      const e = crea('riva', `<div class="${piano ? classe : ''}" style="animation-delay:${-i * .9}s">${html}</div>`); e.style.cssText = `left:${x}px;bottom:${giu}px;width:${w}px;height:${a}px`;
      palco.insertBefore(e, strati.at(piano - 3).e);
      if (!calmo) e.animate([{ translate: '0 170px' }, { translate: '0 -9px', offset: .65 }, { translate: '0 3px', offset: .85 }, { translate: '0 0' }], { duration: 760, delay: 220 + i * 90, easing: 'ease-out', fill: 'backwards' });
      return e;
    });
  }
  function posa(scheda) {
    const via = posato; posato = null;
    if (via) { if (calmo || inVolo) via.remove(); else { via.classList.add('via'); via.firstChild.animate([{ translate: '0 -16px' }, { translate: '0 32px' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).onfinish = () => via.remove(); } }
    if (inVolo) return;
    posato = crea('posato', `<div><div>${fermo(POSATI[scheda], 40)}</div></div>`); posato.style.setProperty('--posto', Object.keys(POSATI).indexOf(scheda)); document.body.append(posato);
    if (!calmo) posato.firstChild.animate([{ translate: '0 32px' }, { translate: '0 14px', offset: .3 }, { translate: '0 14px', offset: .55 }, { translate: '0 -5px', offset: .85 }, { translate: '0 0' }], { duration: 1000, delay: 420, easing: 'ease-out', fill: 'backwards' }); // prima sbircia, poi sale
  }

  let pendoli = [], nata = 0;
  function appendi(scheda) {
    pendoli.forEach((p) => { if (calmo || inVolo) p.e.remove(); else p.e.animate([{ translate: '0 0' }, { translate: '0 -900px' }], { duration: 420, easing: 'ease-in', fill: 'forwards' }).onfinish = () => p.e.remove(); });
    pendoli = (inVolo ? COSE.piano.slice(0, 2) : cose(scheda)).map(([x, y, html, forza], i) => {
      const e = crea(y > 0 ? 'appeso vicino' : 'appeso', `<div>${html}</div>`), filo = y > 0 ? y : alto + y; e.style.left = x + 'px'; e.style.setProperty('--lungo', filo + 'px');
      palco.insertBefore(e, lago); // davanti a Como, dietro al lago
      if (!calmo && !inVolo) e.animate([{ translate: `0 ${-filo - 150}px` }, { translate: '0 12px', offset: .6 }, { translate: '0 -5px', offset: .82 }, { translate: '0 0' }], { duration: 900, delay: 120 + i * 45, easing: 'ease-out', fill: 'backwards' });
      return { e, filo, forza, a: inVolo ? 0 : (i % 2 ? 1 : -1) * .05 * forza, w: 0, f: i * 1.7 };
    });
  }

  // ---- i blocchi della scheda diventano fogli
  const SOLI = '.scadenze-club, .tendine, .modi', DA_SOLO = '.link-meteo, .parte, .gruppo, .riquadro, .piani-lista, .timer-card', APRE = 'h2, .testa-sezione, .per-segreteria';
  function raccogli(sezione) {
    const figli = [...sezione.children]; if (!figli.some((e) => !e.matches('.foglio-carta, .appesi, .annulla-barra'))) return;
    const fuoco = sezione.contains(document.activeElement) ? document.activeElement : null; let foglio = null;
    const nuovo = (classe, prima) => { const w = document.createElement('div'); w.className = classe; sezione.insertBefore(w, prima); return w; };
    for (const e of figli) {
      if (e.matches('.foglio-carta, .appesi, .annulla-barra')) { foglio = null; continue; }
      if (e.matches(SOLI)) { nuovo('appesi', e).append(e); foglio = null; } else if (e.matches(DA_SOLO)) { nuovo('foglio-carta', e).append(e); foglio = null; } else { if (!foglio || e.matches(APRE)) foglio = nuovo('foglio-carta', e); foglio.append(e); }
    }
    if (fuoco && document.activeElement !== fuoco) fuoco.focus({ preventScroll: true });
  }
  let aperta = '', inVolo = false;
  function cambia() {
    const el = [...document.querySelectorAll('main > section')].find((e) => !e.hidden); if (!el) return;
    raccogli(el); const nome = el.id.slice(2), vola = nome === 'piano' && !!el.querySelector('.timer-card'); if (nome === aperta && vola === inVolo) return;
    const stessa = nome === aperta; inVolo = vola; document.body.classList.toggle('in-volo', vola);
    aperta = nome; document.body.dataset.scheda = nome; nata = prima; appendi(nome); spunta(nome); posa(nome); if (!stessa && !vola) el.dataset.cala = '1'; if (!vola) { muovi(); cielo(); }
  }
  function cala() { // i fogli scendono dall'alto quando si cambia scheda
    const el = document.querySelector('main > section[data-cala]'); if (!el || calmo) return; const fogli = [...el.children].slice(0, 4); if (!fogli.length) return; delete el.dataset.cala;
    fogli.forEach((e, i) => e.animate([{ transform: `translateY(${-innerHeight * .9}px)` }, { transform: 'translateY(14px)', offset: .62 }, { transform: 'translateY(-5px)', offset: .84 }, { transform: 'none' }], { duration: 620, delay: i * 55, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }));
  }
  const occhio = new MutationObserver(() => { cambia(); cala(); });
  document.querySelectorAll('main > section').forEach((e) => occhio.observe(e, { childList: true, attributes: true, attributeFilter: ['hidden'] }));

  // ---- movimento: pendoli veri, spinti dallo scorrere della pagina
  const biglietti = document.getElementsByClassName('scadenza'); let prima = 0, y0 = scrollY, gira = false, riparte = false, saltato = 0;
  function muovi() { if (!gira && !calmo) { gira = riparte = true; requestAnimationFrame(giro); } }
  // senza tocchi per 30 secondi la scena si ferma: sul telefono, ferma, l'app consuma la metà (provato il 27 dicembre). Al primo tocco riprende
  let riposo = false, sonno = 0;
  function sveglia() {
    clearTimeout(sonno); sonno = setTimeout(() => { riposo = true; document.body.classList.add('a-riposo'); }, 3e4);
    if (riposo) { riposo = false; document.body.classList.remove('a-riposo'); muovi(); }
  }
  ['pointerdown', 'click', 'keydown', 'input', 'scroll', 'visibilitychange'].forEach((n) => document.addEventListener(n, sveglia, { capture: true, passive: true })); sveglia();
  function giro(t) {
    if (inVolo || riposo) { gira = false; return; } // in volo e a riposo il motore si spegne del tutto
    requestAnimationFrame(giro); if (document.hidden) return;
    if (riparte) { saltato = t - prima; riparte = false; } t -= saltato; // l'orologio della scena riprende da dov'era: niente scatti
    const dt = Math.min(2, (t - prima) / 16.7 || 1), spinta = Math.max(-40, Math.min(40, scrollY - y0)); prima = t; y0 = scrollY;
    strati.forEach((q) => { q.e.style.transform = `translateX(${(Math.sin(t / 7000) * q.p * .16 + (q.mosso ? Math.sin(t / 1400 + q.i * 1.3) * q.mosso : 0)).toFixed(2)}px)`; });
    pendoli.forEach((p, i) => { p.w += (-.32 / (p.filo + 60) * Math.sin(p.a) + Math.sin(t / 1900 + p.f) * .000045 * p.forza * (1 + Math.min(vento, 40) / 14) + spinta * (i % 2 ? 1 : -1) * .000012) * dt; p.w *= 1 - .006 * dt; p.a = Math.max(-.2, Math.min(.2, p.a + p.w * dt)); p.e.style.transform = `rotate(${p.a.toFixed(4)}rad)`; });
    for (let i = 0; i < biglietti.length; i++) biglietti[i].style.transform = `rotate(${(Math.sin(t / 1700 + i * 2.1) * .9 * (1 + 2.5 * Math.exp(-(t - nata) / 1400))).toFixed(3)}deg)`;
  }
  addEventListener('scroll', () => document.body.classList.toggle('scorso', scrollY > 70), { passive: true }); // le cose in alto si ritirano su: tra un foglio e l'altro restano solo i loro fili
  misura(); let largo = innerWidth; addEventListener('resize', () => { misura(); if (innerWidth !== largo) { largo = innerWidth; if (aperta) appendi(aperta); } }); // la barra del browser che va e viene non rifà la scena
  document.querySelector('meta[name="theme-color"]').content = '#a82c25';

  // ---- ora e tempo su Como. In volo non si chiede niente: cambia solo se lo scegli tu.
  window.CIELO_SCELTO = {}; // riempito da scelta-cielo.js; vuoto = adesso
  let momento = '', tempo = '', vento = 0, letto = null, chiesto = 0;
  try { letto = JSON.parse(localStorage.getItem('piumette-cielo')); } catch { /* niente di salvato */ }
  function cielo(e) {
    if (document.hidden || (inVolo && momento && e?.type !== 'cielo')) return;
    const ora = Date.now(), m = momentoDi(ora), t = tempoSalvato(letto, ora), scelto = window.CIELO_SCELTO;
    const nome = scelto.momento || m.nome, q = scelto.momento ? { alba: .04, giorno: .45, tramonto: .95, notte: .35 }[nome] : m.giro, nuovo = nome + (scelto.tempo || t.tempo) !== momento + tempo;
    momento = nome; tempo = scelto.tempo || t.tempo; vento = t.vento || 0;
    Object.assign(document.documentElement.dataset, { momento, tempo });
    astro.setAttribute('cx', 62 + q * 290); astro.setAttribute('cy', 74 - Math.sin(Math.PI * q) * 62); astro.previousSibling.setAttribute('d', `M${62 + q * 290} 40V-900`);
    if (nuovo && aperta) { appendi(aperta); if (aperta === 'meteo') spunta(aperta); }
    if (nuovo || e?.type === 'cielo') dispatchEvent(new Event('cielo-pronto'));
    if (!inVolo && ora - chiesto > 6e5 && navigator.onLine) { chiesto = ora; leggiTempo().then((x) => { letto = x; localStorage.setItem('piumette-cielo', JSON.stringify(x)); cielo(); }).catch(() => {}); } // ogni 10 minuti; senza rete resta l'ultimo, per 3 ore
  }
  cielo(); setInterval(cielo, 6e4); document.addEventListener('visibilitychange', cielo); addEventListener('cielo', cielo);
  muovi();
}
