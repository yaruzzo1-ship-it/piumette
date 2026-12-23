// Schede, testata, impostazioni e ciclo di vita dell'app.
// Ogni scheda ha il suo colore (variabile CSS --<id>). Le schede non ancora costruite mostrano un segnaposto.
const SCHEDE = [
  ['volo', 'Volo', '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', () => disegnaVolo()],
  ['meteo', 'Meteo', '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>', () => disegnaMeteo()],
  ['piano', 'Piano', '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4zM8 2v16M16 6v16"/>', () => disegnaPiano()],
  ['peso', 'Peso', '<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>', () => disegnaPeso()],
  ['piuma', 'Piuma', '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5zM16 8 2 22M17.5 15H9"/>', () => disegnaPiuma()],
];
let scheda = SCHEDE.map((s) => s[0]).find((s) => s === location.hash.slice(1)) || carica('scheda', 'volo');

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
  if (nome === 'piano') aggiornaPiani();
  if (['piano', 'peso', 'piuma'].includes(nome)) aggiornaAerei(); // tipo, crociera e radio degli aerei, da Notion
  disegna();
}

ridisegna = disegna;
iniziaVolo();
iniziaPiuma();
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
