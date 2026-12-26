// In testata, tra il titolo e le impostazioni: ora e tempo dello sfondo. Riparte da «Adesso» a ogni apertura. Cambia solo il fondale: i dati della sezione Meteo restano quelli veri.
{
  const SOLE = '<path d="M12 1.500V4M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.800 1.800M17.600 17.600l1.800 1.800M19.400 4.600l-1.800 1.800M6.400 17.600l-1.800 1.800"/><circle class="sole" cx="12" cy="12" r="5"/>', ORIZZONTE = (freccia) => `<path d="M12 3v3M4 8l2 2M20 8l-2 2"/><path class="sole" d="M6.500 16a5.500 5.500 0 0 1 11 0z"/><path d="M1.500 16h21${freccia}"/>`;
  const NUVOLA = (y, tinta) => `<path class="${tinta}" d="M17.500 ${y}H7.500a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.600 1.200 3.400 3.400 0 0 1-.2 6.800z"/>`;
  const SEGNI = {
    alba: ORIZZONTE('M9 21.500l3-2.500 3 2.500'), giorno: SOLE, tramonto: ORIZZONTE('M9 19l3 2.500 3-2.500'), notte: '<path class="luna" d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
    sereno: SOLE, nuvole: '<circle class="sole" cx="8" cy="8" r="4.500"/><path d="M8 1v1M1 8h1M3 3l.8.8"/>' + NUVOLA(20, 'nube'), coperto: NUVOLA(17, 'scura'), foschia: NUVOLA(15, 'nube') + '<path d="M5 19h14"/>', nebbia: '<path d="M4 6h16M2 10.500h14M8 15h14M4 19.500h12"/>',
    pioggia: NUVOLA(14, 'nube') + '<path d="M8 17l-1 4M12.500 17l-1 4M17 17l-1 4"/>', temporale: NUVOLA(14, 'scura') + '<path class="lampo" d="M13 11l-4 6.500h3l-1.500 5 5-7h-3l2-4.500z"/>', neve: NUVOLA(14, 'nube') + '<path stroke-width="2.600" d="M8 18v.1M12 18v.1M16 18v.1M10 21.500v.1M14 21.500v.1"/>',
  };
  const voci = { momento: ['Ora dello sfondo', 'alba', 'giorno', 'tramonto', 'notte'], tempo: ['Tempo su Como', 'sereno', 'nuvole', 'coperto', 'foschia', 'nebbia', 'pioggia', 'temporale', 'neve'] };
  const box = document.createElement('div'); box.className = 'scelta-cielo';
  const Nome = (v) => (v ? v[0].toUpperCase() + v.slice(1) : 'Adesso');
  for (const [cosa, [titolo, ...lista]] of Object.entries(voci)) {
    const e = document.createElement('label'); e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"></svg><span aria-hidden="true"></span><select></select>';
    const s = e.lastChild; s.setAttribute('aria-label', titolo); s.append(...['', ...lista].map((v) => new Option(Nome(v), v)));
    s.onchange = () => { window.CIELO_SCELTO[cosa] = s.value; dispatchEvent(new Event('cielo')); };
    e.segna = () => { e.firstChild.innerHTML = SEGNI[document.documentElement.dataset[cosa]] || ''; e.children[1].textContent = Nome(document.documentElement.dataset[cosa]); e.classList.toggle('scelto', !!s.value); };
    box.append(e);
  }
  document.getElementById('ingranaggio').before(box);
  const segna = () => [...box.children].forEach((e) => e.segna()); segna(); addEventListener('cielo-pronto', segna);
}
