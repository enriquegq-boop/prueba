// Pestaña Entrenar y reproductor de la rutina.
import { html, useState, useEffect, useRef, Btn, IconBtn, Icon, Sheet, sfx, celebrate, toast, useTick } from './kit.js';
import { EX, PLAN, session } from '../content/rutina.js';
import { Figura } from './figura.js';
import { S, mut, day, earn, today, shift, dow, diff, DL, DIAS, longDate } from '../state.js';
import { native } from '../native.js';

const amount = o => (EX[o.id].u === 's' ? `${o.n} s` : `${o.n}`);
export const week = () => Math.floor(diff(S.start, today()) / 7);
const build = d => session(d, { fit: S.cfg.fit, load: S.cfg.load, week: week() });

export const Entrenar = ({ go }) => {
  const t = today(), wd = dow(t), [sel, setSel] = useState(wd), [info, setInfo] = useState(null), s = build(sel), mon = shift(t, 1 - wd), done = (day(t).w || 0) >= 1;
  const list = [...new Map(s.steps.filter(o => o.k === 'ex').map(o => [o.id, o])).values()];
  return html`<div class="scroll"><div class="field head"><div class="wrap"><div class="row between"><h1>Entrenar</h1><button class="chip" onClick=${() => go('yo')}>Nivel ${['', 'principiante', 'intermedio', 'avanzado'][S.cfg.fit]}</button></div>
      <p class="muted" style="margin:6px 0 16px">En casa, sin equipo. Semana ${week() + 1}: la carga sube sola un 4 % cada semana.</p>
      <div class="week" style="margin:0">${[1, 2, 3, 4, 5, 6, 7].map(d => { const k = shift(mon, d - 1), w = (S.days[k] || {}).w >= 1; return html`<button aria-pressed=${sel === d ? 'true' : 'false'} class=${w ? 'c' : ''} style=${sel === d ? 'background:var(--mark);color:var(--mark-ink)' : 'color:var(--field-2)'} onClick=${() => setSel(d)} aria-label=${DIAS[d]}><span>${DL[d]}</span>${w ? html`<${Icon} n="check" s=${20}/>` : html`<b style="color:inherit">${k.slice(8) * 1}</b>`}</button>`; })}</div></div></div>
    <div class="wrap"><section class="sec"><header><div><h2>${s.t}</h2><span class="muted">${s.d}</span></div><span class="num" style="white-space:nowrap">${s.min} min</span></header>
      ${sel === wd ? html`<${Btn} kind=${done ? 'soft' : ''} icon=${done ? 'check' : 'play'} onClick=${() => go('rutina', { d: sel })}>${done ? 'Hecha hoy. Repetir' : 'Empezar rutina'}<//>` : html`<p class="small muted">Rutina del ${DIAS[sel]}. <button class="link" onClick=${() => go('rutina', { d: sel })}>Hacerla hoy</button></p>`}
      <div style="margin-top:14px">${list.map(o => html`<button class="les" onClick=${() => setInfo(o.id)}><span style="width:84px;flex:none"><${Figura} ex=${EX[o.id]} still=${EX[o.id].p.length > 1 ? 0.5 : 0}/></span><span class="grow"><h3>${EX[o.id].t}</h3><small>${o.sets ? `${o.sets} series de ${amount(o)}${EX[o.id].u === 'r' ? ' repeticiones' : ''}` : `${o.ph}, ${amount(o)}`}</small></span><${Icon} n="next"/></button>`)}</div></section></div></div>
    ${info && html`<${Sheet} title=${EX[info].t} onClose=${() => setInfo(null)}><${Figura} ex=${EX[info]}/><div class="steps" style="margin-top:10px">${EX[info].how.map(h => html`<div class="step">${h}</div>`)}</div><//>`}`;
};

export const Rutina = ({ d, back }) => {
  const [s] = useState(() => build(d)), [i, setI] = useState(-1), [left, setLeft] = useState(3), [pause, setPause] = useState(false), [end, setEnd] = useState(false), at = useRef(0), beep = useRef(0), t0 = useRef(Date.now());
  const o = s.steps[i], e = o && o.k === 'ex' ? EX[o.id] : null, timed = i < 0 || (o && (o.k === 'rest' || e.u === 's')), nxt = s.steps.slice(i + 1).find(q => q.k === 'ex');
  const say = t => S.cfg.voice && native.speak(t);
  const jump = k => {
    if (k >= s.steps.length) return fin();
    const q = s.steps[k]; setI(k); setPause(false); beep.current = 0;
    const secs = q.k === 'rest' ? q.n : EX[q.id].u === 's' ? q.n : 0; at.current = Date.now() + secs * 1000; setLeft(secs);
    if (q.k === 'rest') { const n = s.steps.slice(k + 1).find(z => z.k === 'ex'); say(`Descansa. Sigue ${EX[n.id].t}.`); } else say(`${EX[q.id].t}. ${q.n} ${EX[q.id].u === 's' ? 'segundos' : 'repeticiones'}.`);
    mut(() => { day().w = Math.max(day().w || 0, Math.min(0.95, k / s.steps.length)); });
  };
  const fin = () => { native.keepOn(false); setEnd(true); sfx('gana'); celebrate(); say('Rutina terminada. ¡Gran trabajo!'); mut(q => { const was = (day().w || 0) >= 1; day().w = 1; day().wm = (day().wm || 0) + Math.max(1, Math.round((Date.now() - t0.current) / 60000)); if (!was) { q.cnt.work++; earn(s.main.length ? 60 : 25); } }); };
  useEffect(() => { native.keepOn(true); at.current = Date.now() + 5000; setLeft(5); say(`Prepárate. Empezamos con ${EX[s.steps[0].id].t}.`); return () => { native.keepOn(false); native.hush(); }; }, []);
  useEffect(() => {
    if (!timed || pause || end) return;
    const q = setInterval(() => { const n = Math.max(0, Math.ceil((at.current - Date.now()) / 1000)); setLeft(n); if (n <= 3 && n > 0 && beep.current !== n) { beep.current = n; sfx('pip'); } if (n === 0) { clearInterval(q); sfx('ya'); jump(i + 1); } }, 150);
    return () => clearInterval(q);
  }, [i, pause, end]);
  const toggle = () => { if (pause) at.current = Date.now() + left * 1000; setPause(!pause); };
  if (end) { const rate = k => { mut(q => { q.cfg.load = Math.min(2, Math.max(0.6, q.cfg.load + k)); }); toast(k > 0 ? 'La próxima será un poco más dura' : k < 0 ? 'La próxima será más suave' : 'Seguimos igual'); back(); };
    return html`<div class="app"><div class="scroll field" style="display:flex;flex-direction:column;justify-content:center"><div class="wrap pad" style="text-align:center"><div class="big">${day().wm || 1}<span style="font-size:34px"> min</span></div><h1 style="margin:14px 0 6px">Rutina completa</h1><p class="muted">${s.t}, ${longDate(today())}.</p><div class="row" style="justify-content:center;margin-top:18px"><span class="chip mark"><${Icon} n="coin"/>+${s.main.length ? 60 : 25} puntos</span></div></div></div><div class="foot"><div class="wrap stack"><h3 style="text-align:center">¿Cómo la sentiste?</h3><div class="row"><${Btn} kind="soft" onClick=${() => rate(0.08)}>Fácil<//><${Btn} onClick=${() => rate(0)}>Bien<//><${Btn} kind="soft" onClick=${() => rate(-0.1)}>Pesada<//></div></div></div></div>`; }
  const show = e || (nxt && EX[nxt.id]), rest = !e;
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/><div class="bar"><i style=${`width:${(100 * Math.max(0, i)) / s.steps.length}%`}/></div><${IconBtn} n=${S.cfg.voice ? 'volume' : 'bell'} label="Voz" onClick=${() => { mut(q => { q.cfg.voice = !q.cfg.voice; }); toast(S.cfg.voice ? 'Voz activada' : 'Voz apagada'); native.hush(); }}/></div>
    <div class="scroll"><div class="wrap pad stack" style="text-align:center;padding-top:8px"><p class="muted">${i < 0 ? 'Prepárate' : rest ? 'Descanso' : `${o.ph}${o.sets ? `, serie ${o.s} de ${o.sets}` : ''}`}</p><h1>${rest ? html`<span class="muted" style="font-size:18px;font-weight:500;display:block;margin-bottom:2px">Sigue</span>` : ''}${show.t}</h1>
      <${Figura} ex=${show} play=${!pause}/><div class="big" style=${`padding-top:10px;color:${rest ? 'var(--ink-3)' : 'var(--pen)'}`}>${timed ? left : `${o.n}`}</div><p class="muted">${timed ? 'segundos' : 'repeticiones'}</p>
      <p style="padding:0 8px">${show.how[Math.floor(Date.now() / 6000) % show.how.length]}</p></div></div>
    <div class="foot"><div class="wrap row">${i > 0 && html`<button class="btn soft" style="width:auto" aria-label="Anterior" onClick=${() => { let k = i - 1; while (k > 0 && s.steps[k].k === 'rest') k--; jump(Math.max(0, k)); }}><${Icon} n="back"/></button>`}
      ${timed ? html`<div class="grow"><${Btn} kind="soft" icon=${pause ? 'play' : 'pause'} onClick=${toggle}>${pause ? 'Seguir' : 'Pausa'}<//></div>${rest && i >= 0 && html`<button class="btn soft" style="width:auto" onClick=${() => { at.current += 15000; setLeft(left + 15); }}>+15 s</button>`}<button class="btn" style="width:auto" aria-label="Saltar" onClick=${() => jump(i + 1)}><${Icon} n="skip"/></button>` : html`<div class="grow"><${Btn} icon="check" onClick=${() => { sfx('check'); jump(i + 1); }}>Hecho<//></div>`}</div></div></div>`;
};
