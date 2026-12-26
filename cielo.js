// Che cielo c'è su Como: il momento del giorno (calcolato qui, anche senza rete) e il tempo di adesso (Open-Meteo).
const COMO = { lat: 45.81, lon: 9.08 };

// Alba e tramonto in millisecondi, con la formula solare semplice: sbaglia di pochi minuti.
function soleDi(d, { lat, lon } = COMO) {
  const G = 864e5, r = Math.PI / 180, mezzogiorno = Math.floor(d / G) * G + 432e5, giorno = (mezzogiorno - Date.UTC(new Date(d).getUTCFullYear(), 0, 1, 12)) / G;
  const b = 2 * Math.PI * (giorno - 80) / 365.25, decl = 23.44 * Math.sin(b) * r, a = 2 * Math.PI * (giorno - 81) / 364;
  const eq = 9.87 * Math.sin(2 * a) - 7.53 * Math.cos(a) - 1.5 * Math.sin(a); // equazione del tempo, in minuti
  const mezzo = mezzogiorno - (lon * 4 + eq) * 6e4, arco = Math.acos((Math.sin(-.833 * r) - Math.sin(lat * r) * Math.sin(decl)) / (Math.cos(lat * r) * Math.cos(decl))) / r * 4 * 6e4;
  return { alba: mezzo - arco, tramonto: mezzo + arco };
}

// Il momento e a che punto del suo giro è il sole (o la luna): 0 sorge, 1 tramonta.
function momentoDi(ora) {
  const { alba, tramonto } = soleDi(ora), M = 6e4;
  if (ora >= alba && ora <= tramonto || ora > alba - 30 * M && ora < tramonto + 30 * M) {
    const nome = ora < alba + 50 * M ? 'alba' : ora > tramonto - 50 * M ? 'tramonto' : 'giorno';
    return { nome, giro: Math.max(0, Math.min(1, (ora - alba) / (tramonto - alba))) };
  }
  const da = ora > tramonto ? tramonto : soleDi(ora - 864e5).tramonto, a = ora > tramonto ? soleDi(ora + 864e5).alba : alba;
  return { nome: 'notte', giro: (ora - da) / (a - da) };
}

// Dal dato «current» di Open-Meteo a uno dei cieli che il teatrino sa montare. Nebbia: sotto 1 km. Foschia: sotto 5 km.
function tempoDa(c) {
  const k = c.weather_code, v = c.visibility ?? 99999;
  if (k >= 95) return 'temporale';
  if ((k >= 71 && k <= 77) || k === 85 || k === 86) return 'neve';
  if ((k >= 51 && k <= 67) || (k >= 80 && k <= 82)) return 'pioggia';
  if (k === 45 || k === 48 || v < 1000) return 'nebbia';
  if (v < 5000) return 'foschia';
  return c.cloud_cover >= 80 ? 'coperto' : c.cloud_cover >= 25 ? 'nuvole' : 'sereno';
}

const TEMPO_VALE = 3 * 36e5; // dopo 3 ore senza rete il tempo salvato non dice più niente: cielo con qualche nuvola
const tempoSalvato = (s, ora) => (s && ora - s.quando < TEMPO_VALE ? s : { tempo: 'nuvole', vento: 0 });

async function leggiTempo() {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${COMO.lat}&longitude=${COMO.lon}&current=weather_code,cloud_cover,visibility,wind_speed_10m`, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('meteo ' + r.status);
  const c = (await r.json()).current;
  return { tempo: tempoDa(c), vento: c.wind_speed_10m, quando: Date.now() };
}
if (typeof module !== 'undefined') module.exports = { soleDi, momentoDi, tempoDa, tempoSalvato };
