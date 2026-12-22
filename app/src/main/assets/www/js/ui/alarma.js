// Pestaña Alarma: lista, editor y permisos.
import { html, useState, useEffect, Btn, IconBtn, Icon, Sheet, Seg, Switch, Step, toast, sfx } from './kit.js';
import { S, mut, newAlarm, nextAlarm, hhmm, DL, DIAS } from '../state.js';
import { native } from '../native.js';

export const TONES = [['amanecer', 'Amanecer', 'suave y va creciendo'], ['campana', 'Campana', 'clara e insistente'], ['sirena', 'Sirena', 'para sueño pesado'], ['sistema', 'La de tu teléfono', 'tono de alarma predeterminado']];
const toneName = a => (a.tone.startsWith('content:') ? a.toneName || 'Tu tono' : (TONES.find(t => t[0] === a.tone) || TONES[0])[1]);
const daysTxt = d => (d.length === 0 ? 'Una sola vez' : d.length === 7 ? 'Todos los días' : d.join() === '1,2,3,4,5' ? 'Lunes a viernes' : d.join() === '6,7' ? 'Fines de semana' : d.map(k => DL[k]).join(' '));
const PERM = [
  ['notif', 'bell', 'Notificaciones', 'Sin esto la alarma no puede aparecer.'],
  ['exact', 'clock', 'Alarmas exactas', 'Para que suene a la hora en punto.'],
  ['full', 'phone', 'Pantalla completa', 'Para abrirse con el teléfono bloqueado.'],
  ['overlay', 'layers', 'Mostrar sobre otras apps', 'Regresa a los ejercicios si te sales de la alarma.'],
  ['battery', 'battery', 'Sin límite de batería', 'Evita que el sistema apague la alarma en la noche.'],
];
export const Permisos = ({ all }) => {
  const [p, setP] = useState(native.perms());
  useEffect(() => { const f = () => setP(native.perms()); window.addEventListener('ea-resume', f); return () => window.removeEventListener('ea-resume', f); }, []);
  const miss = PERM.filter(q => !p[q[0]]); if (!miss.length && !all) return null;
  return html`<div class="card" style="background:var(--mark);color:var(--mark-ink)"><h3 style="margin-bottom:4px">${miss.length ? 'Para que la alarma no falle' : 'Todo listo: la alarma puede sonar'}</h3>${miss.map(([k, ic, t, d]) => html`<div class="row" style="padding:8px 0"><${Icon} n=${ic}/><div class="grow"><b style="font-family:Gabarito">${t}</b><div class="small">${d}</div></div><button class="btn small" style="background:var(--mark-ink);color:var(--mark)" onClick=${() => native.fix(k)}>Activar</button></div>`)}</div>`;
};

export const Alarma = () => {
  const [ed, setEd] = useState(null), na = nextAlarm(), left = na ? Math.max(0, na.d - Date.now()) : 0, hh = Math.floor(left / 36e5), mm = Math.floor((left % 36e5) / 6e4);
  return html`<div class="scroll"><div class="field head"><div class="wrap"><h1>Alarma</h1>
      ${na ? html`<div class="big" style="text-align:left;margin-top:14px">${hhmm(na.a.h, na.a.m)}</div><p class="muted" style="margin-top:6px">Suena el ${DIAS[na.d.getDay() || 7]}, en ${hh ? `${hh} h ` : ''}${mm} min. Se apaga con ${na.a.n} ${na.a.n === 1 ? 'ejercicio correcto' : 'ejercicios correctos'}.</p>` : html`<p class="muted" style="margin-top:8px">No hay ninguna alarma activa.</p>`}</div></div>
    <div class="wrap"><section class="sec stack"><${Permisos}/>
      ${S.alarms.map(a => html`<div class="row" style="padding:12px 0;border-bottom:1px solid var(--line)" key=${a.id}><button class="grow" onClick=${() => setEd(a)}><div class="num" style=${`font-size:38px;line-height:1;${a.on ? '' : 'color:var(--ink-3)'}`}>${hhmm(a.h, a.m)}</div><div class="small muted" style="font-family:Atkinson;margin-top:4px">${a.label ? a.label + ', ' : ''}${daysTxt(a.days).toLowerCase()}</div></button><${Switch} on=${a.on} label=${`Alarma ${hhmm(a.h, a.m)}`} set=${on => { mut(s => { s.alarms.find(q => q.id === a.id).on = on; }); sfx('tap'); }}/></div>`)}
      <${Btn} icon="plus" onClick=${() => setEd(newAlarm({ isNew: true, id: '' }))}>Nueva alarma<//></section>
      <section class="sec"><h2 style="margin-bottom:8px">Cómo funciona</h2><div class="steps">${['Suena aunque el teléfono esté bloqueado o en silencio, y sube de volumen poco a poco.', 'Solo se apaga resolviendo. Si fallas, ves la solución y aparece otro ejercicio.', 'Mientras respondes baja el volumen. Si te quedas quieto, vuelve a subir.', 'Si te sales, sigue sonando. Durante una llamada se silencia sola.'].map(t => html`<div class="step">${t}</div>`)}</div></section></div></div>
    ${ed && html`<${Editor} a=${ed} onClose=${() => { native.stopPreview(); setEd(null); }}/>`}`;
};

const Editor = ({ a, onClose }) => {
  const [f, setF] = useState({ ...a }), up = o => setF(q => ({ ...q, ...o })), p2 = n => String(n).padStart(2, '0'), [play, setPlay] = useState(false);
  useEffect(() => { const h = e => up({ tone: e.detail.uri, toneName: e.detail.name }); window.addEventListener('ea-tone', h); return () => window.removeEventListener('ea-tone', h); }, []);
  const saveIt = () => { const o = { ...f, on: true }; delete o.isNew; mut(s => { if (a.isNew) s.alarms.push({ ...o, id: Math.random().toString(36).slice(2, 9) }); else s.alarms = s.alarms.map(q => (q.id === a.id ? o : q)); }); sfx('check'); const n = nextAlarm(); if (n) { const l = n.d - Date.now(); toast(`Próxima alarma en ${Math.floor(l / 36e5)} h ${Math.floor((l % 36e5) / 6e4)} min`, 'alarm'); } onClose(); };
  const tog = u => up({ units: f.units.includes(u) ? (f.units.length > 1 ? f.units.filter(q => q !== u) : f.units) : [...f.units, u] });
  return html`<${Sheet} title=${a.isNew ? 'Nueva alarma' : 'Editar alarma'} onClose=${onClose}><div class="stack">
    <input id="ah" aria-label="Hora" type="time" value=${`${p2(f.h)}:${p2(f.m)}`} style="font:700 46px/1.1 Gabarito;text-align:center;padding:14px" onInput=${e => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0) up({ h, m }); }}/>
    <div class="days">${[1, 2, 3, 4, 5, 6, 7].map(d => html`<button aria-pressed=${f.days.includes(d) ? 'true' : 'false'} aria-label=${DIAS[d]} onClick=${() => up({ days: f.days.includes(d) ? f.days.filter(q => q !== d) : [...f.days, d].sort() })}>${DL[d]}</button>`)}</div><p class="small muted">${daysTxt(f.days)}</p>
    <div class="opt"><span class="grow"><h3>Ejercicios para apagarla</h3></span><${Step} v=${f.n} set=${n => up({ n })} min=${1} max=${10}/></div>
    <div class="lbl" style="margin-top:14px">Dificultad</div><${Seg} v=${f.lvl} set=${lvl => up({ lvl })} opts=${[[1, 'Suave'], [2, 'Normal'], [3, 'Difícil']]}/>
    <div class="lbl" style="margin-top:14px">Temas</div><div class="seg">${[['lim', 'Límites'], ['der', 'Derivadas'], ['int', 'Integrales']].map(([k, t]) => html`<button aria-pressed=${f.units.includes(k) ? 'true' : 'false'} onClick=${() => tog(k)}>${t}</button>`)}</div>
    <${Seg} v=${f.scope} set=${scope => up({ scope })} opts=${[['seen', 'Solo clases que ya vi'], ['all', 'Todas']]}/>
    <div class="lbl" style="margin-top:14px">Sonido</div><div>${TONES.map(([k, t, d]) => html`<button class="opt" onClick=${() => { up({ tone: k }); native.preview(k, f.vol); setPlay(true); }}><span class="grow"><h3>${t}</h3><span class="small muted" style="font-family:Atkinson">${d}</span></span>${f.tone === k && html`<span style="color:var(--pen)"><${Icon} n="check"/></span>`}</button>`)}
      <button class="opt" onClick=${() => { native.stopPreview(); native.pickTone(); }}><span class="grow"><h3>${f.tone.startsWith('content:') ? toneName(f) : 'Elegir otro tono'}</h3><span class="small muted" style="font-family:Atkinson">de los que tiene tu teléfono</span></span><${Icon} n=${f.tone.startsWith('content:') ? 'check' : 'music'}/></button></div>
    ${play && html`<${Btn} kind="soft" icon="pause" onClick=${() => { native.stopPreview(); setPlay(false); }}>Detener prueba de sonido<//>`}
    <label class="lbl" for="vol" style="margin-top:14px">Volumen máximo: ${f.vol} %</label><input id="vol" type="range" min="40" max="100" step="5" value=${f.vol} onInput=${e => up({ vol: +e.target.value })}/>
    <div class="opt"><span class="grow"><h3>Vibrar</h3></span><${Switch} on=${f.vib} label="Vibrar" set=${vib => up({ vib })}/></div>
    <div class="opt"><span class="grow"><h3>Comprobar que sigo despierto</h3><span class="small muted">A los 5 minutos te pregunta. Si no contestas, vuelve a sonar.</span></span><${Switch} on=${f.check} label="Comprobar que sigo despierto" set=${check => up({ check })}/></div>
    <label class="fld" for="lab" style="margin-top:14px"><span>Nombre</span><input id="lab" value=${f.label} maxlength="30" onInput=${e => up({ label: e.target.value })}/></label>
    <div style="height:6px"/><${Btn} onClick=${saveIt}>Guardar<//><${Btn} kind="soft" icon="play" onClick=${() => { native.stopPreview(); const o = { ...f }; delete o.isNew; native.test(o); toast('Sonará en 5 segundos. Prueba a bloquear el teléfono.', 'alarm'); }}>Probar en 5 segundos<//>
    ${!a.isNew && html`<${Btn} kind="red" icon="trash" onClick=${() => { mut(s => { s.alarms = s.alarms.filter(q => q.id !== a.id); }); onClose(); }}>Eliminar<//>`}</div><//>`;
};
