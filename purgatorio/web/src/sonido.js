// Efectos sintetizados: no hay archivos de audio ni licencias de por medio.
let ax, sal, ruido; // mudo: en los celulares invitados, mientras juega otra persona
export const estado = { sonido: true, vibra: true, mudo: false };
function abrir() {
  if (!ax) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ax = new A(); const c = ax.createDynamicsCompressor(); c.threshold.value = -14; sal = ax.createGain(); sal.gain.value = .8; sal.connect(c).connect(ax.destination); ruido = ax.createBuffer(1, ax.sampleRate * 2, ax.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ax.state === 'suspended') ax.resume(); return true;
}
const nota = (f, d, { v = .3, tipo = 'sine', a = .005, t = 0, f2 } = {}) => { const o = ax.createOscillator(), g = ax.createGain(), T = ax.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + d); o.connect(g).connect(sal); o.start(T); o.stop(T + d + .05); };
const soplo = (d, f1, f2, { v = .4, q = 1, a = .3, t = 0, tipo = 'bandpass' } = {}) => { const s = ax.createBufferSource(), g = ax.createGain(), k = ax.createBiquadFilter(), T = ax.currentTime + t; s.buffer = ruido; k.type = tipo; k.Q.value = q; k.frequency.setValueAtTime(f1, T); k.frequency.exponentialRampToValueAtTime(f2, T + d); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + d * a); g.gain.exponentialRampToValueAtTime(.0001, T + d); s.connect(k).connect(g).connect(sal); s.start(T, Math.random()); s.stop(T + d + .05); };
const FX = {
  toque: () => { nota(520, .06, { v: .12, tipo: 'triangle', f2: 380 }); }, carta: () => { soplo(.5, 700, 2600, { v: .35 }); soplo(.45, 900, 2200, { v: .22, t: .45 }); soplo(.4, 700, 1500, { v: .18, t: .9 }); },
  cae: () => { nota(130, .22, { v: .5, f2: 60 }); soplo(.08, 2600, 900, { v: .4, a: .02 }); }, voltea: () => { soplo(.32, 900, 3200, { v: .4 }); nota(180, .12, { v: .25, t: .3, f2: 90 }); },
  sube: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, .7, { v: .16, t: i * .07 })); soplo(.6, 800, 4200, { v: .14 }); }, arde: () => { soplo(.8, 1400, 240, { v: .5, a: .12, tipo: 'lowpass' }); nota(92, .7, { v: .3, tipo: 'sawtooth', f2: 46, a: .03 }); },
  tic: () => { nota(1500, .035, { v: .2, tipo: 'square', f2: 700 }); }, roza: () => { soplo(.12, 500, 900, { v: .14 }); nota(2100, .05, { v: .04 }); },
  campana: () => { [[660, .3], [1320, .16], [1986, .1], [2790, .05]].forEach(([f, v]) => nota(f, 1.8, { v })); }, brindis: () => { [[2350, .16], [3480, .1], [5210, .06]].forEach(([f, v]) => nota(f, .9, { v })); [[2600, .1], [3900, .06]].forEach(([f, v]) => nota(f, .8, { v, t: .06 })); },
  pulso: () => { nota(210, .07, { v: .4, tipo: 'triangle', f2: 120 }); }, mecha: () => { soplo(.3, 5200, 4300, { v: .05, q: .7, a: .5 }); }, explota: () => { soplo(1.7, 2400, 70, { v: 1, a: .01, tipo: 'lowpass' }); nota(120, 1.3, { v: .9, f2: 28 }); nota(58, 1.6, { v: .6, tipo: 'triangle', f2: 24 }); },
  dados: () => { for (let i = 0; i < 9; i++) { const t = i * .085 + i * i * .009; nota(900 + Math.random() * 900, .05, { v: .22 * (1 - i / 14), tipo: 'square', f2: 300, t }); soplo(.05, 2600, 1200, { v: .3 * (1 - i / 14), a: .02, t }); } nota(150, .16, { v: .4, f2: 80, t: 1.36 }); },
  paso: (i = 0) => { nota(330 * 1.059 ** i, .11, { v: .26, tipo: 'triangle', f2: 300 * 1.059 ** i }); soplo(.04, 1800, 900, { v: .16, a: .02 }); }, salta: () => { nota(260, .4, { v: .2, tipo: 'triangle', f2: 980 }); soplo(.4, 500, 2600, { v: .2 }); },
  come: () => { nota(190, .1, { v: .5, tipo: 'square', f2: 90 }); nota(150, .16, { v: .5, tipo: 'square', f2: 60, t: .13 }); soplo(.7, 1700, 200, { v: .5, a: .1, tipo: 'lowpass', t: .2 }); }, celda: () => { [[1180, .12], [1733, .1], [2470, .07], [590, .12]].forEach(([f, v]) => nota(f, .7, { v, tipo: 'triangle' })); soplo(.1, 3800, 1500, { v: .3, a: .02 }); },
  gloria: () => { [[523, 0], [659, .13], [784, .26], [1047, .39], [1319, .52]].forEach(([f, t]) => { nota(f, .9, { v: .16, t }); nota(f / 2, .9, { v: .1, tipo: 'triangle', t }); }); soplo(1.4, 700, 5200, { v: .12 }); }, turno: () => { nota(659, .4, { v: .2 }); nota(988, .7, { v: .18, t: .13 }); }, voto: () => { nota(740, .07, { v: .14, tipo: 'triangle', f2: 880 }); },
  gong: () => { [[98, .5], [147, .22], [233, .12], [311, .08]].forEach(([f, v]) => nota(f, 2.4, { v, a: .02 })); },
};
// Alterna vibración y pausa. Un cero al principio es la espera que pide Android; el navegador empieza ya vibrando
const VIBRA = { toque: '8', cae: '28', voltea: '12,40,20', tic: '6', campana: '30', brindis: '40,50,40', arde: '60', explota: '0,500,80,300', gong: '90', pulso: '10', dados: '0,20,60,20,60,20,60,30', paso: '5', come: '0,70,50,120', celda: '35', gloria: '0,40,60,40,60,160', turno: '0,90,70,90', voto: '10' };
export function sonar(n, x) {
  if (estado.mudo && n !== 'toque') return;
  if (estado.vibra && VIBRA[n]) try { window.Native ? window.Native.vibrar(VIBRA[n]) : navigator.vibrate?.(VIBRA[n].replace(/^0,/, '').split(',').map(Number)); } catch { /* sin vibración */ }
  if (estado.sonido && FX[n]) try { abrir() && FX[n](x); } catch { /* sin audio */ }
}
export const callar = si => { if (ax) si ? ax.suspend() : ax.resume(); };
