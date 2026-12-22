// Pantalla de la alarma: amanece un poco más con cada ejercicio correcto.
import { html, useState, useEffect, useRef, Btn, Icon, sfx, celebrate, useTick } from './kit.js';
import { S, mut, answer, alarmLessons, earn, day, tasksFor, today, dow, hhmm, rings, streak } from '../state.js';
import { PLAN } from '../content/rutina.js';
import { native } from '../native.js';
import { Exercise } from './ejercicio.js';
import { newEx } from './estudiar.js';

const C = [['#0a0f38', '#29306f', '#0a0d2a'], ['#1e2261', '#7a4a8f', '#14143a'], ['#40449b', '#e9785c', '#262552'], ['#3d74cf', '#ffc06a', '#2c4a5a'], ['#3b95ea', '#d6eeff', '#2f7d52']];
const hx = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const Cielo = ({ k, h = 180 }) => {
  const [v, set] = useState(k), cur = useRef(k);
  useEffect(() => { let r; const f = () => { cur.current += (k - cur.current) * 0.06; if (Math.abs(k - cur.current) < 0.002) cur.current = k; set(cur.current); if (cur.current !== k) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [k]);
  const q = v * (C.length - 1), i = Math.min(C.length - 2, Math.floor(q)), c = [0, 1, 2].map(j => hx(C[i][j], C[i + 1][j], q - i)), top = 260 - h, s0 = 232, s1 = top + h * 0.42, sx = 196 + 84 * v, sy = s0 - (s0 - s1) * Math.sin((v * Math.PI) / 2);
  return html`<svg viewBox=${`0 ${top} 360 ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${c[0]}/><stop offset="1" stop-color=${c[1]}/></linearGradient></defs><rect width="360" height="260" fill="url(#sk)"/>
    <g fill="#fff" opacity=${Math.max(0, 1 - v * 2.2)}>${[[40, 150], [92, 108], [150, 140], [200, 60], [232, 122], [286, 88], [322, 142], [340, 40], [176, 100], [268, 30], [120, 172], [306, 176]].map(([x, y], j) => html`<circle cx=${x} cy=${y} r=${j % 3 ? 1.3 : 2.1}/>`)}</g>
    <path d=${`M196 ${s0}Q204 ${s1} 280 ${s1}H330`} fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
    <circle cx=${sx} cy=${sy} r="44" fill="#ffdd3c" opacity=".22"/><circle cx=${sx} cy=${sy} r="26" fill="#ffdd3c"/>
    <path d="M0 214C60 168 110 176 168 204S290 232 360 178V260H0Z" fill=${hx(c[2], c[1], 0.28)}/><path d="M0 236C80 206 150 240 226 232S330 208 360 216V260H0Z" fill=${c[2]}/></svg>`;
};

export const Sonando = () => {
  const [a] = useState(() => native.alarm() || { n: 3, lvl: 1, units: ['lim', 'der', 'int'], scope: 'seen', label: 'Despertar' }), t0 = useRef(Date.now()), last = useRef(null);
  const gen = () => { const e = newEx(alarmLessons(a), { lvl: a.lvl, typed: a.lvl === 3 ? 'mix' : 'no', avoid: last.current }); last.current = e.id; return e; };
  const [ex, setEx] = useState(gen), [ok, setOk] = useState(0), [end, setEnd] = useState(null); useTick(1000);
  useEffect(() => { native.ready(); }, []);
  const now = new Date(), n = a.n || 3;
  const done = () => {
    native.solved(); const quick = Date.now() - (a.since || t0.current) < 6e5, pts = a.test ? 0 : 30 + (quick ? 20 : 0);
    if (!a.test) mut(s => { s.cnt.alarm++; if (now.getHours() < 7) s.cnt.early++; day().al = hhmm(now.getHours(), now.getMinutes()); earn(pts); });
    setEnd({ pts, quick }); sfx('gana', true); celebrate();
  };
  const head = html`<div class="clock">${hhmm(now.getHours(), now.getMinutes())}</div>`;
  if (end) { const ts = tasksFor(today()), wd = dow(today());
    return html`<div class="app"><div class="sky full"><${Cielo} k=${1} h=${250}/>${head}<div class="lab2">${now.getHours() < 12 ? 'Buenos días' : 'Bien hecho'}, ${S.name}</div></div>
      <div class="ringq"><div class="scroll"><div class="wrap pad stack" style="padding-bottom:calc(22px + var(--b))"><h1>${a.test ? 'Prueba superada' : now.getHours() < 12 ? 'Ya ganaste la mañana' : 'Alarma resuelta'}</h1><p class="muted">${a.test ? 'Así se apaga tu alarma. La de verdad suma puntos.' : end.quick ? 'La apagaste en menos de 10 minutos.' : 'Mañana intenta hacerlo en menos de 10 minutos y ganas 20 puntos más.'}</p>
        ${end.pts > 0 && html`<div class="row"><span class="chip mark"><${Icon} n="coin"/>+${end.pts} puntos</span><span class="chip" style="background:var(--soft);color:var(--pen)"><${Icon} n="flame"/>${streak()} de racha</span></div>`}
        <h3 style="margin-top:22px">Tu día</h3><div>${ts.slice(0, 4).map(q => html`<div class="opt" style="min-height:48px"><${Icon} n="list"/><span class="grow">${q.t}</span><span class="small muted">${q.time || ''}</span></div>`)}<div class="opt" style="min-height:48px"><${Icon} n="gym"/><span class="grow">${PLAN[wd].t}: ${PLAN[wd].d.toLowerCase()}</span></div><div class="opt" style="min-height:48px"><${Icon} n="study"/><span class="grow">${S.cfg.goal} ejercicios${rings().mente.n >= 1 ? `, ya llevas ${Math.floor(rings().mente.n)}` : ''}</span></div></div>
        <${Btn} onClick=${() => native.finish()}>Empezar el día<//></div></div></div></div>`; }
  return html`<div class="app" onPointerDown=${() => native.touch()}><div class="sky"><${Cielo} k=${ok / n}/>${head}<div class="lab2">${a.label || 'Alarma'}</div><div class="suns" aria-label=${`${ok} de ${n}`}>${Array.from({ length: n }, (_, i) => html`<i class=${i < ok ? 'on' : ''}/>`)}</div></div>
    <div class="ringq"><${Exercise} key=${ex.key} ex=${ex} wait=${5} onResult=${(g, o) => { if (g) setOk(ok + 1); return answer(ex, g, { ...o, lvl: a.lvl, pts: !a.test }); }} onNext=${() => (ok >= n ? done() : setEx(gen()))} nextLabel=${ok >= n ? 'Apagar alarma' : 'Siguiente'}/></div></div>`;
};
