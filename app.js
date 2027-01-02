// Schede, testata, impostazioni e ciclo di vita dell'app.
// Ogni scheda ha il suo colore (variabile CSS --<id>). Le schede non ancora costruite mostrano un segnaposto.
const SCHEDE = [
  ['volo', 'Volo', '<path d="M22 2 2 9.500 11 13l3.500 9z"/>', () => disegnaVolo()],
  ['meteo', 'Meteo', '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>', () => disegnaMeteo()],
  ['piano', 'Piano', '<path d="M1 5.600l6.400-3.500v16.300L1 21.900zM8.800 2.100l6.400 3.500v16.300l-6.400-3.500zM16.600 5.600L23 2.100v16.300l-6.400 3.500z"/>', () => disegnaPiano()],
  ['peso', 'Peso', '<path d="M10.900 2h2.200v2.600H20v2.200h-6.900v12.400H18v2.300H6v-2.300h4.900V6.800H4V4.600h6.900z"/><path d="M.6 14.300h8.800a4.400 4.400 0 0 1-8.800 0zM14.600 14.300h8.800a4.400 4.400 0 0 1-8.800 0z"/><path fill-rule="evenodd" d="M5 5.500L9 14.500H1zM5 8.900L3 13.300h4zM19 5.500l4 9h-8zM19 8.900l-2 4.400h4z"/>', () => disegnaPeso()],
  ['piuma', 'Piuma', '<path fill-rule="evenodd" d="M21.500 2.500C12.500 2 5.500 6.500 5 15L2 20.700l1.900 1.200L7.300 17.300C16 17.500 22 11.500 21.500 2.500zM16.800 7.400L7.800 16l-.8-.8z"/>', () => disegnaPiuma()],
  ['galleria', 'Galleria', '<path fill-rule="evenodd" d="M11 1.500h2l4.500 5H22v15.500H2V6.500h4.500zM12 3.400L9.200 6.500h5.600zM4.500 9v10.500h15V9z"/><path d="M5.500 18.500l4-5 2.500 2.700 3-4.200 3.500 6.500z"/><circle cx="8" cy="11.500" r="1.300"/>', () => disegnaGalleria()],
];
const inCorso = inVolo.partenza != null && piano.tratte.some((t, i) => inVolo.ato[i] == null); // a metà volo l'app si riapre sul timer, qualunque fosse la scheda
let scheda = inCorso ? 'piano' : SCHEDE.map((s) => s[0]).find((s) => s === location.hash.slice(1)) || carica('scheda', 'volo');

function disegnaInArrivo(nome) {
  const [, titolo] = SCHEDE.find((s) => s[0] === nome);
  $('s-' + nome).replaceChildren(h('p', {}, `La scheda ${titolo} arriva con uno dei prossimi aggiornamenti.`));
}

function disegnaTestata() {
  const ora = new Date(quandoStato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  $('attesa').textContent = coda.voci.length ? `${coda.voci.length} da inviare` : (offline && quandoStato ? `Offline, dati delle ${ora}` : '');
}

function inModifica() {
  const a = document.activeElement;
  return a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox' && $('s-' + scheda).contains(a); // una casella spuntata non ha niente di scritto da perdere
}

function disegna() {
  disegnaTestata();
  if (inModifica()) return; // le liste si ricostruiscono: i campi che stai scrivendo non vanno persi
  SCHEDE.find((x) => x[0] === scheda)[3]();
}

function mostra(nome) {
  scheda = nome;
  salva('scheda', nome);
  SCHEDE.forEach(([id, titolo]) => {
    $('s-' + id).hidden = id !== nome;
    if (id === nome) $('titolo').textContent = titolo;
  });
  document.documentElement.style.setProperty('--accento', `var(--${nome})`);
  $('nav').replaceChildren(...SCHEDE.map(([id, titolo, d]) => h('button', { type: 'button', style: `--a: var(--${id})`, 'aria-current': id === nome ? 'page' : false, onclick: () => mostra(id) },
    icona(`<svg viewBox="0 0 24 24">${d}</svg>`), titolo)));
  if (nome === 'piuma') aggiornaLogbook();
  if (nome === 'meteo') aggiornaMeteo();
  if (nome === 'piano') { aggiornaPiani(); aggiornaCartine(); }
  if (['piano', 'peso', 'piuma'].includes(nome)) aggiornaAerei(); // tipo, crociera e radio degli aerei, da Notion
  disegna();
}

ridisegna = disegna;
iniziaVolo();
iniziaPiuma();
iniziaGalleria();
$('errore-chiudi').onclick = chiudiErrore;

$('ingranaggio').onclick = () => {
  $('url').value = config().url || '';
  $('chiave').value = config().chiave || '';
  (self.caches ? caches.keys() : Promise.resolve([])).then((k) => { $('versione').textContent = 'Versione ' + (k.filter((n) => n.startsWith('piumette-')).sort((a, b) => parseInt(a.split('-v')[1]) - parseInt(b.split('-v')[1])).pop() || 'non installata').replace('piumette-', ''); });
  $('impostazioni').showModal();
};
$('impostazioni').onclose = () => {
  if ($('impostazioni').returnValue !== 'ok') return;
  salva('config', { url: $('url').value.trim(), chiave: $('chiave').value.trim() });
  chiudiErrore();
  aggiorna();
};

addEventListener('online', () => invia());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { disegna(); aggiorna(); return; }
  invia(true); // chi esce dall'app non annulla più: parte tutto adesso
});
setInterval(() => { invia(); disegnaTestata(); }, 5000);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}); // senza service worker (pagina isolata, anteprima) l'app funziona lo stesso
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.aggiornamentoIncompleto) mostraErrore(`Aggiornamento incompleto: su GitHub mancano ${e.data.aggiornamentoIncompleto.join(', ')}. Caricali e riapri l'app.`);
  });
}
if (!config().url) $('impostazioni').showModal();
mostra(scheda);
aggiorna();
