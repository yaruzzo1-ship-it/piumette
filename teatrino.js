// Il teatrino di carta dietro l'app: scena di Como, cose appese che oscillano, e i blocchi di ogni scheda raccolti in fogli.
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
    [5, 226, 110, '<circle style="fill:var(--astro)" r="33"/>', 0, 'astro'],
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
  const COSE = { // x, filo dall'alto (negativo: distanza dal fondo), disegno, quanto si muove
    volo: [[34, 92, nuvola(60), 1], [350, 104, nuvola(54), 1], [306, -282, nuvola(92), .8], [70, -262, nuvola(70), .8], [196, -262, idro(104), .8], [40, -196, piuma(54, ...blu), 1.3], [262, -240, piuma(48, ...rosa), 1.3]],
    meteo: [[72, 92, sole, 1], [214, 96, nuvola(96), .8], [186, 152, goccia, 1.4], [214, 164, goccia, 1.4], [240, 150, goccia, 1.4], [334, 88, nuvola(56), 1], [286, -290, nuvola(110), .8], [262, -214, goccia, 1.4], [300, -200, goccia, 1.4], [70, -276, sole, 1]],
    piano: [[99, 80, mappa, .7], [275, 82, bussola, .8], [150, -290, idro(104), .8], [320, -310, nuvola(64), .8]],
    peso: [[126, 72, bilancia, .6], [226, 92, valigia, .9], [286, 84, nuvola(48), .9], [196, -286, bilancia, .7], [60, -250, valigia, 1.1], [330, -270, nuvola(76), .8]],
    piuma: [[76, 76, piuma(64, ...viola), .9], [124, 84, piuma(54, ...blu), 1], [188, 80, piuma(72, ...oro), .9], [250, 84, piuma(54, ...rosa), 1], [300, 76, piuma(64, ...panna), .9], [60, -300, piuma(70, ...blu), 1.2], [326, -310, piuma(76, ...viola), 1.2], [214, -300, nuvola(74), .8]],
  };

  // la scheda Meteo appende il tempo che fa; nelle altre, col sereno spariscono le nuvole
  const luna = s(58, 58, '58 58', f('astro', 'M38 2a28 28 0 1018 36A24 24 0 0138 2z')), fiocco = s(20, 20, '20 20', '<path d="M10 0v20M1 5l18 10M1 15L19 5" stroke="#fff" stroke-width="3.4"/>'), fulmine = s(34, 58, '34 58', P('#f4c542', 'M20 0L2 32h12L8 58l24-34H19z'));
  function cose(scheda) {
    if (scheda !== 'meteo') return COSE[scheda].filter((c) => tempo !== 'sereno' || !c[2].includes('--nube2'));
    const chiaro = [momento === 'notte' ? luna : sole, 1], cade = { pioggia: goccia, temporale: goccia, neve: fiocco }[tempo], n = (w) => [nuvola(w), .8];
    if (tempo === 'sereno') return [[104, 84, ...chiaro], [200, -276, ...chiaro]];
    if (tempo === 'nuvole' || tempo === 'foschia') return [[104, 84, ...chiaro], [202, 92, ...n(84)], [282, 86, ...n(48)], [286, -290, ...n(110)], [70, -276, ...chiaro]];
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
    aperta = nome; document.body.dataset.scheda = nome; nata = performance.now(); appendi(nome); if (!stessa && !vola) el.dataset.cala = '1'; if (!vola) { muovi(); cielo(); }
  }
  function cala() { // i fogli scendono dall'alto quando si cambia scheda
    const el = document.querySelector('main > section[data-cala]'); if (!el || calmo) return; const fogli = [...el.children].slice(0, 4); if (!fogli.length) return; delete el.dataset.cala;
    fogli.forEach((e, i) => e.animate([{ transform: `translateY(${-innerHeight * .9}px)` }, { transform: 'translateY(14px)', offset: .62 }, { transform: 'translateY(-5px)', offset: .84 }, { transform: 'none' }], { duration: 620, delay: i * 55, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }));
  }
  const occhio = new MutationObserver(() => { cambia(); cala(); });
  document.querySelectorAll('main > section').forEach((e) => occhio.observe(e, { childList: true, attributes: true, attributeFilter: ['hidden'] }));

  // ---- movimento: pendoli veri, spinti dallo scorrere della pagina
  const biglietti = document.getElementsByClassName('scadenza'); let prima = 0, y0 = scrollY, gira = false;
  function muovi() { if (!gira && !calmo) { gira = true; requestAnimationFrame(giro); } }
  function giro(t) {
    if (inVolo) { gira = false; return; } // in volo il motore si spegne del tutto
    requestAnimationFrame(giro); if (document.hidden) return;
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
    astro.setAttribute('cx', 62 + q * 290); astro.setAttribute('cy', 74 - Math.sin(Math.PI * q) * 62);
    if (nuovo && aperta) appendi(aperta);
    if (nuovo || e?.type === 'cielo') dispatchEvent(new Event('cielo-pronto'));
    if (!inVolo && ora - chiesto > 6e5 && navigator.onLine) { chiesto = ora; leggiTempo().then((x) => { letto = x; localStorage.setItem('piumette-cielo', JSON.stringify(x)); cielo(); }).catch(() => {}); } // ogni 10 minuti; senza rete resta l'ultimo, per 3 ore
  }
  cielo(); setInterval(cielo, 6e4); document.addEventListener('visibilitychange', cielo); addEventListener('cielo', cielo);
  muovi();
}
