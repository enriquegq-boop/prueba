// Pestaña Hoy: tu curva, los tres aros, quehaceres y lo que sigue.
import { html, useState, Btn, IconBtn, Icon, Arc, Sheet, Seg, Tex, sfx, toast, celebrate } from './kit.js';
import { S, mut, today, shift, dow, diff, DL, DIAS, longDate, streak, rings, tasksFor, isDone, toggleTask, TPTS, closed, frozen, nextAlarm, hhmm, uid, nf, nextLesson, isRead, day, earn } from '../state.js';
import { PLAN } from '../content/rutina.js';

// La curva: f(x) = puntos por día. El área es lo acumulado y la tangente dice hacia dónde vas.
export const Curva = ({ n = 14, h = 150 }) => {
  const t = today(), ks = Array.from({ length: n }, (_, i) => shift(t, i - n + 1)), ys = ks.map(k => (S.days[k] || {}).p || 0), tot = ys.reduce((a, b) => a + b, 0), mx = Math.max(80, ...ys) * 1.18, W = 340, sx = i => 8 + (i / (n - 1)) * (W - 30), sy = y => h - 8 - (y / mx) * (h - 22);
  // pendientes monótonas para que la curva nunca baje de cero
  const D = ys.slice(1).map((y, i) => y - ys[i]), M = ys.map((_, i) => (i === 0 ? D[0] : i === n - 1 ? D[n - 2] : D[i - 1] * D[i] <= 0 ? 0 : (2 * D[i - 1] * D[i]) / (D[i - 1] + D[i]))), dx = (W - 30) / (n - 1) / 3;
  // Hoy todavía no termina: si va por debajo de ayer, se dibuja punteado y no cuenta en la tendencia.
  const e = ys[n - 1] >= ys[n - 2] ? n - 1 : n - 2, z = ys.slice(0, e + 1);
  let p = `M${sx(0)} ${sy(ys[0])}`; for (let i = 1; i <= e; i++) p += `C${(sx(i - 1) + dx).toFixed(1)} ${sy(ys[i - 1] + M[i - 1] / 3).toFixed(1)} ${(sx(i) - dx).toFixed(1)} ${sy(ys[i] - M[i] / 3).toFixed(1)} ${sx(i).toFixed(1)} ${sy(ys[i]).toFixed(1)}`;
  const m3 = (z[z.length - 1] + z[z.length - 2] + z[z.length - 3]) / 3 - (z[z.length - 4] + z[z.length - 5] + z[z.length - 6]) / 3, X = sx(e), Y = sy(ys[e]), sl = (sy(0) - sy(m3)) / 3 / (3 * dx), an = Math.atan(sl);
  return html`<div><svg viewBox=${`0 0 ${W} ${h}`} style="display:block;width:100%;height:auto;overflow:visible" role="img" aria-label=${`Puntos de los últimos ${n} días: ${tot}`}>
      <path d=${`M0 ${h - 8}H${W}`} stroke="currentColor" stroke-width="2"/>
      ${tot > 0 ? html`<path d=${`${p}L${X} ${h - 8}L${sx(0)} ${h - 8}Z`} fill="var(--mark)"/><path d=${p} fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d=${`M${X - 46 * Math.cos(an)} ${Y + 46 * Math.sin(an)}L${X + 22 * Math.cos(an)} ${Y - 22 * Math.sin(an)}`} stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>${e < n - 1 && html`<path d=${`M${X} ${Y}L${sx(n - 1)} ${sy(ys[n - 1])}`} stroke="var(--mark)" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/><circle cx=${sx(n - 1)} cy=${sy(ys[n - 1])} r="5" fill="var(--mark)"/>`}<circle cx=${X} cy=${Y} r="7" fill="var(--field)" stroke="currentColor" stroke-width="3.4"/>`
        : html`<path d=${`M8 ${h - 14}C120 ${h - 16} 210 ${h - 40} 318 26`} fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="8" cy=${h - 13} r="7" fill="var(--mark)"/>`}</svg>
    <div class="row between" style="margin-top:10px;font-size:15px;align-items:flex-start">${tot > 0 ? html`<span><${Tex} inline t=${`\\int`}/> <b class="num">${nf(tot)}</b> puntos en ${n} días</span><span style="text-align:right"><${Tex} inline t="f'"/> <b class="num">${m3 >= 0 ? '+' : '−'}${nf(Math.abs(m3))}</b> ${m3 >= 0 ? 'vas subiendo' : 'vas bajando'}</span>` : html`<span class="muted">Tu curva empieza hoy. Cada punto que ganes la levanta.</span>`}</div></div>`;
};

export const Aros = () => {
  const r = rings(), wk = dow(today()) > 5;
  const it = [['mente', 'brain', 'Mente', `${Math.floor(r.mente.n + 1e-6)} de ${r.mente.of} ejercicios`, 'var(--pen)'], ['cuerpo', 'gym', 'Cuerpo', r.cuerpo.ok ? 'rutina hecha' : wk ? 'movilidad, opcional' : r.cuerpo.n ? 'a medias' : 'rutina pendiente', 'var(--red)'], ['orden', 'list', 'Orden', r.orden.total ? `${r.orden.n} de ${r.orden.of} quehaceres` : 'agrega quehaceres', 'var(--green)']];
  return html`<div class="rings">${it.map(([k, ic, t, d, c]) => html`<div class="ring"><${Arc} k=${r[k].k} icon=${r[k].ok ? 'check' : ic} color=${c}/><b>${t}</b><small>${d}</small></div>`)}</div>`;
};

const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };
export const Hoy = ({ go }) => {
  const t = today(), [sel, setSel] = useState(t), [edit, setEdit] = useState(null), [quick, setQuick] = useState(''), st = streak(), na = nextAlarm(), ts = tasksFor(sel), nx = nextLesson(), wd = dow(t), r = rings(), mon = shift(sel, 1 - dow(sel)), n = [r.mente, r.cuerpo, r.orden].filter(o => o.ok).length, ex = S.exams.filter(e => e.date >= t).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const add = () => { const v = quick.trim(); if (!v) return; const m = /(?:^|\s)(?:a las\s+)?(\d{1,2}):(\d{2})\s*$/.exec(v), tm = m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; mut(s => { s.tasks.push({ id: uid(), t: tm ? v.slice(0, m.index).trim() || v : v, date: sel < t ? t : sel, w: 2, time: tm }); }); setQuick(''); sfx('tap'); };
  const tap = a => { if (sel !== t) return toast('Solo puedes marcar los quehaceres de hoy'); const p = toggleTask(a); if (p) { sfx('check'); toast(`+${p} puntos`, 'check'); } else sfx('tap'); };
  return html`<div class="scroll"><div class="field head"><div class="wrap">
      <div class="row between" style="margin-bottom:14px"><button class="chip" aria-label=${`Racha: ${st} días`} onClick=${() => go('yo')}><${Icon} n="flame"/>${st} ${st === 1 ? 'día' : 'días'}</button><button class="chip" onClick=${() => go('yo')}><${Icon} n="coin"/>${nf(S.bal)}</button></div>
      <h1>${hello()}, ${S.name}</h1><p class="muted" style="margin:4px 0 14px">${longDate(t).replace(/^./, c => c.toUpperCase())}</p><${Curva}/></div></div>
    <div class="wrap">
    <section class="sec"><header><h2>${n >= 3 ? 'Día perfecto' : n === 2 ? 'Día cumplido' : 'Cierra 2 de 3 aros'}</h2><span class="muted small">${n >= 2 ? 'racha a salvo' : 'para sumar a tu racha'}</span></header><${Aros}/></section>
    <section class="sec" style="padding-top:22px"><div class="stack">
      ${ex && html`<button class="card go" onClick=${() => go('yo')} style="background:var(--red-soft)"><span class="big" style="font-size:40px;color:var(--red);min-width:54px">${diff(t, ex.date)}</span><span class="grow"><h3>${diff(t, ex.date) === 0 ? 'Hoy es' : 'días para'} ${ex.t}</h3><span class="small muted">Tus clases sugeridas ya se enfocan en ese tema.</span></span></button>`}
      ${!r.mente.ok && html`<button class="card go" onClick=${() => go('clase', { id: nx.id })}><span class="sym"><${Icon} n="study" s=${28}/></span><span class="grow"><h3>${nx.t}</h3><span class="small muted">${isRead(nx.id) ? 'Toca repasar' : 'Tu siguiente clase'}</span></span><${Icon} n="next"/></button>`}
      ${!r.cuerpo.ok && html`<button class="card go" onClick=${() => go('entrenar')}><span class="sym"><${Icon} n="gym" s=${28}/></span><span class="grow"><h3>${PLAN[wd].t}</h3><span class="small muted">${PLAN[wd].d}</span></span><${Icon} n="next"/></button>`}
      <div class="row"><button class="card go grow" style="padding:14px" onClick=${() => go('alarma')}><${Icon} n="alarm" s=${26}/><span><h3>${na ? hhmm(na.a.h, na.a.m) : 'Sin alarma'}</h3><span class="small muted">${na ? (() => { const k = shift(t, 1), q = `${na.d.getFullYear()}-${String(na.d.getMonth() + 1).padStart(2, '0')}-${String(na.d.getDate()).padStart(2, '0')}`; return q === t ? 'hoy' : q === k ? 'mañana' : DIAS[dow(q)]; })() : 'prográmala'}</span></span></button>
        <button class="card go grow" style="padding:14px" onClick=${() => go('enfoque')}><${Icon} n="timer" s=${26}/><span><h3>Enfoque</h3><span class="small muted">25 minutos</span></span></button></div></div></section>
    <section class="sec"><header><h2>Quehaceres</h2><button class="link" onClick=${() => setEdit({ rep: [], date: sel < t ? t : sel, w: 2, t: '' })}>Nuevo</button></header>
      <div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => { const k = shift(mon, i); return html`<button aria-pressed=${k === sel ? 'true' : 'false'} aria-label=${longDate(k)} class=${closed(k) ? 'c' : frozen(k) ? 'z' : ''} onClick=${() => setSel(k)}><span>${DL[i + 1]}</span><b style=${k === t && k !== sel ? 'color:var(--pen)' : ''}>${+k.slice(8)}</b><i/></button>`; })}</div>
      ${ts.length ? ts.map(a => { const on = isDone(a, sel); return html`<div class=${'task' + (on ? ' on' : '')} key=${a.id}><button class="hit" role="checkbox" aria-checked=${on ? 'true' : 'false'} aria-label=${a.t} onClick=${() => tap(a)}><span class="box"><${Icon} n="check" s=${20}/></span></button><button class="grow" onClick=${() => setEdit(a)}><div class="tt" style="font-family:Atkinson">${a.t}</div><div class="meta" style="font-family:Atkinson">${[a.time && a.time.replace(/^0/, ''), a.rep && a.rep.length ? (a.rep.length === 7 ? 'cada día' : a.rep.length === 5 && !a.rep.includes(6) && !a.rep.includes(7) ? 'lunes a viernes' : a.rep.map(d => DL[d]).join(' ')) : ''].filter(Boolean).join(', ')}${!on && !(a.rep && a.rep.length) && a.date < t ? html` <span class="late">pendiente desde el ${DIAS[dow(a.date)]}</span>` : ''}</div></button><span class="num small muted">+${TPTS[a.w || 2]}</span></div>`; }) : html`<p class="muted" style="padding:12px 0">${sel === t ? 'Nada para hoy. Escribe lo primero que quieras resolver.' : 'Nada programado para este día.'}</p>`}
      <form class="add" onSubmit=${e => { e.preventDefault(); add(); }}><input id="nueva" aria-label="Agregar quehacer" placeholder="Lavar los platos 18:30" value=${quick} onInput=${e => setQuick(e.target.value)} enterkeyhint="done"/><button class="icon" type="submit" style="background:var(--pen);color:var(--pen-ink);width:50px;height:auto" aria-label="Agregar"><${Icon} n="plus"/></button></form></section>
    ${new Date().getHours() >= 19 || day().mood ? html`<${Cierre}/>` : ''}
    </div></div>${edit && html`<${EditTask} a=${edit} onClose=${() => setEdit(null)}/>`}`;
};

const MOODS = ['Difícil', 'Regular', 'Bien', 'Muy bien'];
const Cierre = () => {
  const d = day(), [v, setV] = useState(''), tm = shift(today(), 1);
  if (d.fin) return html`<section class="sec"><header><h2>Cierre del día</h2></header><p class="muted">${MOODS[d.mood - 1] ? `Hoy fue: ${MOODS[d.mood - 1].toLowerCase()}. ` : ''}Prioridad de mañana guardada. Descansa.</p></section>`;
  return html`<section class="sec"><header><h2>Cierre del día</h2><span class="muted small">+10 puntos</span></header><div class="lbl">¿Cómo estuvo hoy?</div><${Seg} v=${d.mood} set=${m => mut(() => { day().mood = m; })} opts=${MOODS.map((m, i) => [i + 1, m])}/>
    <label class="fld" style="margin:16px 0 12px" for="prio"><span>Lo más importante de mañana</span><input id="prio" value=${v} placeholder="Una sola cosa" onInput=${e => setV(e.target.value)}/></label>
    <${Btn} disabled=${!d.mood || !v.trim()} onClick=${() => { mut(s => { s.tasks.push({ id: uid(), t: v.trim(), date: tm, w: 3 }); day().fin = 1; earn(10); }); sfx('gana'); }}>Cerrar el día<//></section>`;
};

const EditTask = ({ a, onClose }) => {
  const [f, setF] = useState({ ...a, rep: a.rep || [] }), up = o => setF({ ...f, ...o }), t = today(), isRep = f.rep.length > 0, [rep, setRep] = useState(isRep);
  const ok = f.t.trim() && (rep ? f.rep.length : f.date);
  const saveIt = () => { mut(s => { const o = { ...f, t: f.t.trim(), rep: rep ? f.rep : [], from: rep ? f.from || t : undefined, date: rep ? undefined : f.date }; if (a.id) s.tasks = s.tasks.map(q => (q.id === a.id ? o : q)); else s.tasks.push({ ...o, id: uid() }); }); sfx('check'); onClose(); };
  const del = () => { mut(s => { if (a.rep && a.rep.length && a.from < t) s.tasks.find(q => q.id === a.id).to = t; else s.tasks = s.tasks.filter(q => q.id !== a.id); }); onClose(); };
  return html`<${Sheet} title=${a.id ? 'Editar quehacer' : 'Nuevo quehacer'} onClose=${onClose}><div class="stack">
    <label class="fld" for="tt"><span>¿Qué hay que hacer?</span><input id="tt" value=${f.t} placeholder="Ordenar mi cuarto" onInput=${e => up({ t: e.target.value })}/></label>
    <div class="lbl" style="margin-top:16px">Esfuerzo</div><${Seg} v=${f.w || 2} set=${w => up({ w })} opts=${[[1, 'Fácil +5'], [2, 'Normal +10'], [3, 'Difícil +20']]}/>
    <div class="lbl" style="margin-top:16px">¿Cuándo?</div><${Seg} v=${rep ? 'r' : 'u'} set=${k => { setRep(k === 'r'); if (k === 'r' && !f.rep.length) up({ rep: [1, 2, 3, 4, 5, 6, 7] }); }} opts=${[['u', 'Una vez'], ['r', 'Se repite']]}/>
    ${rep ? html`<div class="days" style="margin-top:12px">${[1, 2, 3, 4, 5, 6, 7].map(d => html`<button aria-pressed=${f.rep.includes(d) ? 'true' : 'false'} aria-label=${DIAS[d]} onClick=${() => up({ rep: f.rep.includes(d) ? f.rep.filter(q => q !== d) : [...f.rep, d].sort() })}>${DL[d]}</button>`)}</div>` : html`<input id="fecha" aria-label="Fecha" type="date" min=${t} value=${f.date || t} onInput=${e => up({ date: e.target.value })}/>`}
    <label class="fld" for="hora" style="margin-top:16px"><span>Hora del aviso (opcional)</span><input id="hora" type="time" value=${f.time || ''} onInput=${e => up({ time: e.target.value })}/></label>
    <div style="height:6px"/><${Btn} disabled=${!ok} onClick=${saveIt}>Guardar<//>${a.id && html`<${Btn} kind="red" icon="trash" onClick=${del}>Eliminar<//>`}</div><//>`;
};
