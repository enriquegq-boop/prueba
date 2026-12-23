// Grabaciones reales de dominio público (sonidos/ORIGEN.md). Viajan juntas en sonidos.bin y se abren al arrancar.
const { v: VERSION, l: LISTA } = SONIDOS; // lo pone build.mjs: de cada toma, dónde empieza y cuánto mide
/** Qué tan fuerte va cada uno. Las grabaciones vienen parejas: aquí se decide cuál manda y cuál acompaña. */
const VOL = { toque: .2, paso: .42, carta: .5, cae: .6, voltea: .5, baraja: .6, sube: .45, arde: .6, tic: .3, roza: .4, campana: .38, turno: .7, box: .7, gong: .8, brindis: .6, trago: .65, pulso: .8, latido: .7, mecha: .32, explota: 1, dados: .75, salta: .45, come: .85, celda: .75, abre: .4, cadenas: .5, gloria: .7, sombra: .6, voto: .4, redoble: .55, susto: .65, viva: .55, fiesta: .7, bu: .5, rien: .5, risa: .7, piropo: .5, beso: .55, gallina: .55, espada: .6 };
const AFINADO = new Set(['dados', 'voltea', 'redoble', 'gloria', 'sombra', 'gong', 'box', 'turno', 'campana', 'sube']); // van con una animación o tienen nota: no se les cambia el tono
const GOLPE = 2.59, LAZO = { mecha: 3, roza: 2.1 }; // segundo en que cae el golpe final del redoble; cuánto dura cada sonido que se repite
let ax, sal, demora = 0; const tomas = {}, ultima = {}, vivos = {}; // mudo: en los celulares invitados, mientras juega otra persona
export const estado = { sonido: true, vibra: true, mudo: false };
// En iPhone, «ambient» deja sonar a la vez la música que tengan puesta; y tras una llamada el estado queda en «interrupted»
function abrir() {
  if (!ax) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ax = new A(); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* no se puede elegir */ } const c = ax.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 5; sal = ax.createGain(); sal.connect(c).connect(ax.destination); carga().catch(() => { /* sin sonidos se juega igual */ }); }
  if (ax.state !== 'running') ax.resume(); return true;
}
async function carga() {
  const r = await fetch('sonidos.bin?' + VERSION); if (!r.ok) return; const d = await r.arrayBuffer(), abre = ([a, n]) => new Promise((si, no) => { ax.decodeAudioData(d.slice(a, a + n), si, no); });
  // Cada navegador agrega un silencio distinto al abrir un mp3: se mide con un golpe que está justo a los 0,1 segundos
  { const b = await abre(LISTA.regla[0]), x = b.getChannelData(0); let k = 0; x.forEach((y, i) => { if (Math.abs(y) > Math.abs(x[k])) k = i; }); demora = Math.max(0, k / b.sampleRate - .1); }
  for (const [n, l] of Object.entries(LISTA)) if (n !== 'regla') tomas[n] = await Promise.all(l.map(abre));
}
/** Los va abriendo desde que carga la página, para que el primer toque ya suene. */
export const prepara = () => { if (estado.sonido) try { abrir(); } catch { /* sin audio */ } };
function toma(n) { const l = tomas[n]; if (!l) return null; let i = Math.floor(Math.random() * l.length); if (i === ultima[n]) i = (i + 1) % l.length; ultima[n] = i; const s = ax.createBufferSource(), g = ax.createGain(); s.buffer = l[i]; s.connect(g).connect(sal); return { s, g: g.gain }; }
// x: en «paso», cuál paso es (van subiendo de tono); en «redoble», en cuántos segundos debe caer el golpe
function toca(n, x = 0) { const t = toma(n); if (!t) return; t.g.value = VOL[n]; t.s.playbackRate.value = (n === 'paso' ? 1.03 ** Math.min(x, 14) : 1) * (AFINADO.has(n) ? 1 : .97 + Math.random() * .06); const de = n === 'redoble' ? GOLPE - x : 0; t.s.start(ax.currentTime + Math.max(0, -de), demora + Math.max(0, de)); }
// Alterna vibración y pausa. Un cero al principio es la espera que pide Android; el navegador empieza ya vibrando
const VIBRA = { toque: '8', cae: '28', voltea: '12,40,20', tic: '6', campana: '30', brindis: '40,50,40', arde: '60', explota: '0,500,80,300', gong: '90', box: '0,60,240,60,240,90', pulso: '10', latido: '10', dados: '0,10,60,10,70,10,340,40,360,28,250,18', paso: '5', come: '0,70,50,120', celda: '0,80,40,35', gloria: '0,40,60,40,60,160', turno: '0,90,70,90', voto: '10', risa: '0,40,200,40,200,40' };
export function sonar(n, x) {
  if (estado.mudo && n !== 'toque') return;
  if (estado.vibra && VIBRA[n]) try { window.Native ? window.Native.vibrar(VIBRA[n]) : navigator.vibrate?.(VIBRA[n].replace(/^0,/, '').split(',').map(Number)); } catch { /* sin vibración */ }
  if (estado.sonido) try { abrir() && toca(n, x); } catch { /* sin audio */ }
}
/** Sonido que dura mientras lo sigan llamando (la mecha, la botella girando): si dejan de llamarlo, se apaga solo. v: fuerza; r: velocidad. */
export function sigue(n, v = 1, r = 1) {
  if (!ax || !estado.sonido || estado.mudo) return; let t = vivos[n]; const ya = ax.currentTime;
  if (!t) { t = toma(n); if (!t) return; vivos[n] = t; t.s.loop = true; t.s.loopStart = demora; t.s.loopEnd = demora + LAZO[n]; t.g.value = 0; t.s.onended = () => { if (vivos[n] === t) delete vivos[n]; }; t.s.start(ya, demora + Math.random()); }
  t.s.playbackRate.setTargetAtTime(r, ya, .05); t.g.cancelScheduledValues(ya); t.g.setTargetAtTime(VOL[n] * v, ya, .04); t.g.setTargetAtTime(0, ya + .2, .06); t.s.stop(ya + .7);
}
export const callar = si => { if (ax) si ? ax.suspend() : ax.resume(); };
