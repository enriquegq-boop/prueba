// Pestaña Estudiar, clases, práctica y juegos.
import { html, useState, useEffect, useMemo, useRef, Tex, Rich, Btn, IconBtn, Icon, Arc, Seg, Sheet, sfx, celebrate } from './kit.js';
import { UNITS, LESSONS, LES, ofUnit } from '../content/lecciones.js';
import { S, mut, answer, mastery, isRead, nextLesson, weakest, errorTpls, seenSet, earn, day, addSeen, today, diff } from '../state.js';
import { make } from '../math/engine.js';
import { pairs, hunt } from '../math/modes.js';
import { Exercise, Steps } from './ejercicio.js';
import { LABS, Lab } from './labs.js';

export const newEx = (les, o = {}) => make({ les, lvl: S.cfg.lvl, seen: seenSet(), typed: S.cfg.typed, ...o }) || make({ les: LESSONS.map(l => l.id), lvl: 2, seen: seenSet(), typed: 'no' });

const MODES = [
  { id: 'repaso', ic: 'repeat', t: 'Repaso inteligente', d: 'Lo que más te cuesta, con números nuevos', big: 1 },
  { id: 'rush', ic: 'timer', t: 'Contrarreloj', d: '90 segundos, todas las que puedas' },
  { id: 'vidas', ic: 'heart', t: 'Supervivencia', d: 'Tres vidas y cada vez más difícil' },
  { id: 'caza', ic: 'search', t: 'Caza el error', d: 'Encuentra la línea que está mal' },
  { id: 'pares', ic: 'puzzle', t: 'Empareja', d: 'Une cada función con su pareja' },
];
export const lessonsRead = () => LESSONS.filter(l => isRead(l.id) || mastery(l.id) > 0).map(l => l.id);

export const Estudiar = ({ go }) => {
  const nx = nextLesson(), [sheet, setSheet] = useState(null);
  return html`<div class="scroll"><div class="field head"><div class="wrap">
      <h1>Estudiar</h1><p class="muted" style="margin:6px 0 16px">${S.cnt.ok ? `${S.cnt.ok} ejercicios correctos. Ninguno se repite.` : 'Cada ejercicio se crea al momento. Ninguno se repite.'}</p>
      <button class="card go" style="background:var(--mark);color:var(--mark-ink)" onClick=${() => go('clase', { id: nx.id })}><span class="grow"><span class="small" style="font-family:Atkinson;font-weight:400">${isRead(nx.id) ? 'Conviene repasar' : 'Tu siguiente clase'}</span><h2 style="margin-top:2px">${nx.t}</h2></span><${Icon} n="play" s=${28}/></button>
    </div></div><div class="wrap">
    <section class="sec"><header><h2>Dinámicas</h2></header><div class="modes">${MODES.map(m => html`<button class=${'mode' + (m.big ? ' wide' : '')} onClick=${() => (m.id === 'repaso' ? go('practica', { mode: 'repaso' }) : setSheet(m))}><${Icon} n=${m.ic}/><span><h3>${m.t}</h3><small>${m.d}</small></span></button>`)}
      <button class="mode" onClick=${() => go('laboratorio')}><${Icon} n="flask"/><span><h3>Laboratorio</h3><small>${Object.keys(LABS).length} gráficas que puedes mover</small></span></button>
      <button class="mode" onClick=${() => go('formulario')}><${Icon} n="book"/><span><h3>Formulario</h3><small>Todas las fórmulas a la mano</small></span></button></div></section>
    ${UNITS.map(u => { const ls = ofUnit(u.id), m = ls.reduce((s, l) => s + mastery(l.id), 0) / ls.length; return html`<section class="sec"><header><div><h2>${u.name}</h2><span class="muted small">${u.sub}</span></div><b class="num" style="color:var(--pen)">${Math.round(m * 100)} %</b></header>
      ${ls.map(l => html`<button class=${'les' + (l.id === nx.id ? ' next' : '')} onClick=${() => go('clase', { id: l.id })}><${Arc} k=${mastery(l.id)} size=${46} w=${10} icon=${mastery(l.id) >= 0.8 ? 'check' : isRead(l.id) ? 'edit' : 'book'}/><span class="grow"><h3>${l.t}</h3><small>${l.s}</small></span><${Icon} n="next"/></button>`)}</section>`; })}
    </div></div>${sheet && html`<${Start} m=${sheet} onClose=${() => setSheet(null)} go=${go}/>`}`;
};

const Start = ({ m, onClose, go }) => {
  const [u, setU] = useState('all'), known = lessonsRead(), [k, setK] = useState(known.length > 1 ? 'known' : 'all'), tpl = m.id === 'rush' || m.id === 'vidas';
  const opts = [['all', 'Todo'], ...UNITS.filter(q => m.id !== 'pares' || q.id !== 'lim').map(q => [q.id, q.name])];
  const les = () => { const f = LESSONS.filter(l => (u === 'all' || l.u === u) && (k === 'all' || known.includes(l.id))).map(l => l.id); return f.length ? f : LESSONS.filter(l => u === 'all' || l.u === u).map(l => l.id); };
  return html`<${Sheet} title=${m.t} onClose=${onClose}><div class="stack"><p class="muted">${{ rush: 'Un toque por respuesta. Cada acierto suma y cada error te cuesta 3 segundos.', vidas: 'Empieza fácil y sube de nivel cada 5 aciertos. Con tres errores se acaba.', caza: 'Te muestro un procedimiento resuelto con un solo paso falso. Toca la línea equivocada.', pares: 'Tres rondas de cinco parejas. Toca una función y luego su pareja.' }[m.id]}</p>
    <div class="lbl">Tema</div><${Seg} v=${u} set=${setU} opts=${opts}/>
    ${tpl && known.length > 1 && html`<div class="lbl" style="margin-top:16px">Clases</div><${Seg} v=${k} set=${setK} opts=${[['known', 'Las que ya vi'], ['all', 'Todas']]}/>`}
    <div style="height:8px"/><${Btn} onClick=${() => { onClose(); go(m.id, { u, les: les() }); }}>Empezar<//></div><//>`;
};

// ───────── Clase por tarjetas
export const Clase = ({ id, go, back }) => {
  const l = LES[id], [i, setI] = useState(0), n = l.c.length + 1, c = l.c[i], box = useRef(), first = !isRead(id);
  const ex = useMemo(() => newEx([id], { lvl: 1, typed: 'no' }), [id]);
  useEffect(() => { box.current && (box.current.scrollTop = 0); }, [i]);
  const fin = () => { if (first) { mut(s => { s.les[id] = s.les[id] || { n: 0, ok: 0, m: 0 }; s.les[id].read = today(); s.les[id].last = today(); earn(25); }); sfx('gana'); celebrate(); } go('practica', { les: [id], n: 6 }, true); };
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/><div class="dots" aria-label=${`Tarjeta ${i + 1} de ${n}`}>${Array.from({ length: n }, (_, k) => html`<i class=${k <= i ? 'on' : ''}/>`)}</div><span style="width:44px"/></div>
    ${i < l.c.length ? html`<div class="scroll" ref=${box} key=${i}><div class="wrap pad stack">
      ${i === 0 && html`<p class="muted">${UNITS.find(u => u.id === l.u).name}: ${l.t}</p>`}
      ${c.ojo ? html`<div class="ojo"><h2>Ojo con esto</h2><${Rich} t=${c.ojo}/></div>` : c.ej ? html`<${Ejemplo} e=${c.ej}/>` : html`<h1 style="margin-bottom:14px">${c.h}</h1><${Rich} t=${c.p}/>${c.viz && html`<div style="margin-top:18px"><${Lab} id=${c.viz}/></div>`}`}
      </div></div><div class="foot"><div class="wrap row">${i > 0 && html`<button class="btn soft" style="width:auto" aria-label="Anterior" onClick=${() => setI(i - 1)}><${Icon} n="back"/></button>`}<div class="grow"><${Btn} onClick=${() => { sfx('tap'); setI(i + 1); }}>${i === l.c.length - 1 ? 'Tu turno' : 'Continuar'}<//></div></div></div>`
      : html`<${Exercise} ex=${ex} onResult=${(ok, o) => answer(ex, ok, { ...o, lvl: 1 })} onNext=${fin} nextLabel=${first ? 'Terminar clase (+25 puntos)' : 'Practicar este tema'}/>`}</div>`;
};
const Ejemplo = ({ e }) => {
  const [k, setK] = useState(0);
  return html`<h1>Ejemplo resuelto</h1><div class="paper q" style="margin-top:14px"><${Tex} t=${e.q}/></div><${Steps} s=${e.s.slice(0, k)}/>${k < e.s.length ? html`<${Btn} kind="soft" onClick=${() => { sfx('tap'); setK(k + 1); }}>${k ? 'Siguiente paso' : 'Piénsalo y mira el primer paso'}<//>` : html`<p class="muted">Eso es todo. Fíjate en el orden de los pasos: siempre se repite.</p>`}`;
};

// ───────── Práctica y repaso
export const Practica = ({ les, n = 10, mode, go, back }) => {
  const st = useRef({ last: null }), [i, setI] = useState(0), [ok, setOk] = useState(0), [pts, setPts] = useState(0), [combo, setC] = useState(0), [end, setEnd] = useState(false);
  const pick = () => {
    const er = errorTpls(), wk = weakest(5), o = { avoid: st.current.last };
    const e = mode === 'repaso' ? (er.length && Math.random() < 0.55 ? newEx([], { only: er.slice(0, 8), ...o }) : newEx(wk.length ? wk : ['l1', 'd2', 'i1'], o)) : newEx(les, o);
    st.current.last = e.id; return e;
  };
  const [ex, setEx] = useState(pick);
  if (end) return html`<${Fin} t=${mode === 'repaso' ? 'Repaso terminado' : LES[les[0]] && les.length === 1 ? LES[les[0]].t : 'Práctica terminada'} ok=${ok} n=${n} pts=${pts} back=${back} again=${() => { setI(0); setOk(0); setPts(0); setC(0); setEnd(false); setEx(pick()); }} les=${les}/>`;
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/><div class="bar"><i style=${`width:${(100 * i) / n}%`}/></div><span class="row num" style="gap:4px;padding:0 8px;color:${combo > 2 ? 'var(--red)' : 'var(--ink-3)'}"><${Icon} n="bolt" s=${18}/>${combo}</span></div>
    <${Exercise} key=${ex.key} ex=${ex} onResult=${(good, o) => { const c = good ? combo + 1 : 0; setC(c); if (good) setOk(ok + 1); const p = answer(ex, good, { ...o, combo: c }); setPts(pts + p); return p; }} onNext=${() => { if (i + 1 >= n) { setEnd(true); if (ok / n >= 0.7) { sfx('gana'); celebrate(); } } else { setI(i + 1); setEx(pick()); } }} nextLabel=${i + 1 >= n ? 'Ver resultado' : 'Siguiente'}/></div>`;
};
const Fin = ({ t, ok, n, pts, back, again, les, big, sub }) => html`<div class="app"><div class="scroll field" style="display:flex;flex-direction:column;justify-content:center"><div class="wrap pad" style="text-align:center">
    <div class="big" style="font-size:96px">${big !== undefined ? big : html`${ok}<span style="opacity:.55;font-size:52px">/${n}</span>`}</div>
    <h1 style="margin:14px 0 6px">${t}</h1><p class="muted">${sub || (ok / n >= 0.9 ? 'Lo dominas. Sube de nivel o cambia de tema.' : ok / n >= 0.6 ? 'Buen avance. Un repaso más y queda.' : 'Es normal al principio. Vuelve a la clase y repite.')}</p>
    <div class="row" style="justify-content:center;margin-top:20px"><span class="chip mark"><${Icon} n="coin"/>+${pts} puntos</span>${les && les.length === 1 && html`<span class="chip">Dominio ${Math.round(mastery(les[0]) * 100)} %</span>`}</div></div></div>
  <div class="foot"><div class="wrap stack"><${Btn} onClick=${back}>Listo<//><${Btn} kind="soft" onClick=${again}>Otra ronda<//></div></div></div>`;

// ───────── Contrarreloj y supervivencia
export const Rush = ({ les, vidas, back }) => {
  const [t, setT] = useState(90), [hp, setHp] = useState(3), [n, setN] = useState(0), [pts, setPts] = useState(0), [combo, setC] = useState(0), [on, setOn] = useState(true), rec = useRef(S.cnt[vidas ? 'surv' : 'rush'] || 0), end = useRef(0), life = useRef(3); // refs: el avance automático corre con datos viejos
  const lv = vidas ? Math.min(3, 1 + Math.floor(n / 5)) : S.cfg.lvl === 3 ? 2 : S.cfg.lvl, gen = l => newEx(les, { lvl: l, typed: 'no' }), [ex, setEx] = useState(() => gen(lv));
  useEffect(() => { if (vidas || !on) return; end.current = end.current || Date.now() + 90000; const q = setInterval(() => { const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000)); setT(s); if (!s) setOn(false); }, 200); return () => clearInterval(q); }, [on]);
  useEffect(() => { if (on) return; mut(s => { const k = vidas ? 'surv' : 'rush'; s.cnt[k] = Math.max(s.cnt[k] || 0, n); }); if (n > rec.current) { sfx('gana'); celebrate(); } }, [on]);
  if (!on) return html`<${Fin} big=${n} t=${n > rec.current ? '¡Nuevo récord!' : vidas ? 'Se acabaron las vidas' : 'Se acabó el tiempo'} sub=${n > rec.current ? `Tu marca anterior era ${rec.current}.` : `Tu récord es ${rec.current}.`} pts=${pts} back=${back} again=${() => { rec.current = Math.max(rec.current, n); end.current = 0; life.current = 3; setT(90); setHp(3); setN(0); setPts(0); setC(0); setEx(gen(1)); setOn(true); }}/>`;
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/>${vidas ? html`<div class="grow row" style="gap:4px;color:var(--red)">${[1, 2, 3].map(k => html`<span style=${`opacity:${k <= hp ? 1 : 0.22}`}><${Icon} n="heart" s=${26}/></span>`)}</div>` : html`<div class="bar"><i style=${`width:${(100 * t) / 90}%;background:${t < 15 ? 'var(--red)' : 'var(--pen)'}`}/></div><b class="num" style="width:36px;text-align:right">${t}</b>`}<b class="num chip mark" style="margin:0 6px">${n}</b></div>
    <${Exercise} key=${ex.key} quick ex=${ex} onResult=${ok => { const c = ok ? combo + 1 : 0; setC(c); const p = answer(ex, ok, { lvl: lv, combo: c }); if (ok) { setN(n + 1); setPts(pts + p); } else if (vidas) setHp(--life.current); else end.current -= 3000; return p; }} onNext=${() => { if (vidas && life.current <= 0) setOn(false); else setEx(gen(lv)); }}/></div>`;
};

// ───────── Caza el error
export const Caza = ({ u, back }) => {
  const us = u === 'all' ? ['lim', 'der', 'int'] : [u], gen = () => hunt({ unit: us[Math.floor(Math.random() * us.length)], seen: seenSet() }), N = 5;
  const [h, setH] = useState(gen), [i, setI] = useState(0), [ok, setOk] = useState(0), [pick, setPick] = useState(-1), [pts, setPts] = useState(0), [end, setEnd] = useState(false), box = useRef();
  if (end) return html`<${Fin} t="Cacería terminada" ok=${ok} n=${N} pts=${pts} back=${back} again=${() => { setI(0); setOk(0); setPts(0); setPick(-1); setH(gen()); setEnd(false); }}/>`;
  const res = pick >= 0, good = pick === h.bad;
  const tap = k => { if (res) return; setPick(k); const g = k === h.bad; sfx(g ? 'ok' : 'mal'); mut(s => { addSeen(h.key); const d = day(); d.ex = (d.ex || 0) + 1; d.g = s.cfg.goal; if (g) { d.ok = (d.ok || 0) + 1; s.cnt.hunt++; s.cnt.ok++; earn(12); } }); if (g) { setOk(ok + 1); setPts(pts + 12); } setTimeout(() => box.current && box.current.scrollTo({ top: 9999, behavior: 'smooth' }), 60); };
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/><div class="bar"><i style=${`width:${(100 * i) / N}%`}/></div><span style="width:44px"/></div>
    <div class="scroll" ref=${box} key=${h.key}><div class="wrap pad stack"><h2>¿En qué línea está el error?</h2><div class="paper q"><${Tex} t=${h.q}/></div><div style="margin-top:16px">${h.lines.map(([t, m], k) => html`<button class=${'ans' + (res ? (k === h.bad ? ' no' : k === pick ? ' sel' : ' dim') : '')} onClick=${() => tap(k)}><span class="o">${k + 1}</span><span class="grow"><span class="small muted" style="font-family:Atkinson">${t}</span><${Tex} t=${m} left/></span></button>`)}</div>
      ${res && html`<div style="padding-top:8px"><h3>${good ? 'Lo encontraste' : `Era la línea ${h.bad + 1}`}</h3><p style="margin:6px 0 12px">${h.why}</p><div class="ans ok"><span class="o"><${Icon} n="check" s=${18}/></span><span class="grow"><${Tex} t=${h.fix} left/></span></div></div>`}</div></div>
    ${res && html`<div class=${'foot ' + (good ? 'ok' : 'no')}><div class="wrap"><${Btn} onClick=${() => { if (i + 1 >= N) { setEnd(true); if (ok >= 4) { sfx('gana'); celebrate(); } } else { setI(i + 1); setPick(-1); setH(gen()); } }}>${i + 1 >= N ? 'Ver resultado' : 'Siguiente'}<//></div></div>`}</div>`;
};

// ───────── Empareja
const mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
export const Pares = ({ u, back }) => {
  const gen = () => { const un = u === 'all' ? (Math.random() < 0.5 ? 'der' : 'int') : u, p = pairs(un, 5); return { un, p, L: mix([0, 1, 2, 3, 4]), R: mix([0, 1, 2, 3, 4]) }; }, N = 3;
  const [g, setG] = useState(gen), [i, setI] = useState(0), [a, setA] = useState(null), [done, setDone] = useState([]), [bad, setBad] = useState(null), [miss, setMiss] = useState(0), [pts, setPts] = useState(0), [end, setEnd] = useState(false);
  if (end) return html`<${Fin} big=${miss} t=${miss === 0 ? 'Sin un solo fallo' : miss === 1 ? 'Un fallo en total' : 'Fallos en total'} sub="Reconocer parejas de un vistazo es media integral resuelta." pts=${pts} back=${back} again=${() => { setEnd(false); setI(0); setMiss(0); setPts(0); setDone([]); setG(gen()); }}/>`;
  const tap = (side, k) => {
    if (done.includes(k) || bad) return;
    if (!a || a.side === side) { sfx('tap'); return setA({ side, k }); }
    if (a.k === k) { sfx('check'); const d = [...done, k]; setDone(d); setA(null); mut(s => { const q = day(); q.ok = (q.ok || 0) + 0.4; q.ex = (q.ex || 0) + 0.4; q.g = s.cfg.goal; s.cnt.pair++; earn(4); }); setPts(pts + 4);
      if (d.length === 5) setTimeout(() => { if (i + 1 >= N) { setEnd(true); sfx('gana'); celebrate(); } else { setI(i + 1); setDone([]); setG(gen()); } }, 500); }
    else { sfx('mal'); setMiss(miss + 1); setBad([a, { side, k }]); setTimeout(() => { setBad(null); setA(null); }, 600); }
  };
  const col = side => html`<div>${g[side].map(k => { const is = o => o && o.side === side && o.k === k; return html`<button class=${'ans' + (done.includes(k) ? ' ok dim' : bad && bad.some(is) ? ' no' : is(a) ? ' sel' : '')} style="min-height:76px;padding:8px" onClick=${() => tap(side, k)}><span class="grow"><${Tex} t=${side === 'L' ? g.p[k].a : g.p[k].b}/></span></button>`; })}</div>`;
  return html`<div class="app"><div class="top"><${IconBtn} n="x" label="Salir" onClick=${back}/><div class="bar"><i style=${`width:${(100 * (i + done.length / 5)) / N}%`}/></div><span style="width:44px"/></div><div class="scroll"><div class="wrap pad" key=${i}><h2 style="margin-bottom:16px">${g.un === 'der' ? 'Une cada función con su derivada' : 'Une cada integral con su resultado'}</h2><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${col('L')}${col('R')}</div></div></div></div>`;
};

export const Laboratorio = ({ back }) => {
  const [id, set] = useState(null);
  return html`<div class="app"><div class="top"><${IconBtn} n="back" label="Volver" onClick=${id ? () => set(null) : back}/><h2>${id ? LABS[id].t : 'Laboratorio'}</h2></div><div class="scroll"><div class="wrap pad">${id ? html`<${Lab} id=${id} key=${id}/>` : Object.entries(LABS).map(([k, l]) => html`<button class="les" onClick=${() => set(k)}><span class="icon soft"><${Icon} n="flask"/></span><h3 class="grow">${l.t}</h3><${Icon} n="next"/></button>`)}</div></div></div>`;
};
export const Formulario = ({ back }) => {
  const [u, setU] = useState('der');
  return html`<div class="app"><div class="top"><${IconBtn} n="back" label="Volver" onClick=${back}/><h2>Formulario</h2></div><div style="padding:4px 18px 10px"><div class="wrap"><${Seg} v=${u} set=${setU} opts=${UNITS.map(q => [q.id, q.name])}/></div></div><div class="scroll" key=${u}><div class="wrap" style="padding:4px 18px 30px">${ofUnit(u).map(l => html`<section style="padding:14px 0"><h3 style="margin-bottom:8px">${l.t}</h3><div class="paper" style="padding:6px 14px">${l.f.map(f => html`<div style="padding:10px 0;font-size:17px"><${Tex} t=${f} left/></div>`)}</div></section>`)}</div></div></div>`;
};
