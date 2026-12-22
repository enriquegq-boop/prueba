// Arranque y navegación.
import { html, render, useState, useEffect, Icon, Toasts, Rain, toast, celebrate, sfx } from './ui/kit.js';
import { S, load, subscribe, news, streak, rollover, sync, longDate } from './state.js';
import { native } from './native.js';
import { Hoy } from './ui/hoy.js';
import { Estudiar, Clase, Practica, Rush, Caza, Pares, Laboratorio, Formulario } from './ui/estudiar.js';
import { Entrenar, Rutina } from './ui/entrenar.js';
import { Alarma } from './ui/alarma.js';
import { Sonando } from './ui/sonando.js';
import { Yo, Ajustes, Enfoque, endFocus } from './ui/yo.js';
import { Inicio } from './ui/inicio.js';

const ringing = /[?&]alarm=1/.test(location.search);
const TABS = [['hoy', 'home', 'Hoy', Hoy], ['estudiar', 'study', 'Estudiar', Estudiar], ['entrenar', 'gym', 'Entrenar', Entrenar], ['alarma', 'alarm', 'Alarma', Alarma], ['yo', 'me', 'Yo', Yo]];
const FULL = { clase: Clase, practica: Practica, rush: Rush, vidas: p => html`<${Rush} ...${p} vidas/>`, caza: Caza, pares: Pares, laboratorio: Laboratorio, formulario: Formulario, rutina: Rutina, ajustes: Ajustes, enfoque: Enfoque };

const theme = full => { const d = S.cfg.theme === 'auto' ? native.dark() : S.cfg.theme === 'dark'; document.documentElement.dataset.theme = d ? 'dark' : 'light'; native.bars(!d && full && !ringing, !d); };
let ctl = {};
const App = () => {
  const [, up] = useState(0), [tab, setTab] = useState('hoy'), [st, setSt] = useState([]);
  useEffect(() => subscribe(() => up(n => n + 1)), []);
  const back = () => setSt(q => q.slice(0, -1));
  ctl = { st, tab, back, setTab, refresh: () => up(n => n + 1) };
  useEffect(() => { theme(st.length > 0 || !S.ready); });
  useEffect(() => { while (news.length) { const n = news.shift(); if (ringing) continue;
    if (n.t === 'dia') { toast(`Día cumplido. Racha: ${streak()}`, 'flame'); celebrate(); sfx('gana'); } else if (n.t === 'perfecto') { toast('Día perfecto: +50 puntos', 'trophy'); celebrate(); } else if (n.t === 'medalla') toast(`Medalla: ${n.m.t}`, 'trophy'); else if (n.t === 'protector') toast(`Un protector salvó tu racha del ${longDate(n.k)}`, 'shield'); } });
  if (ringing) return html`<${Sonando}/><${Rain}/>`;
  if (!S.ready) return html`<${Inicio} done=${() => {}}/><${Toasts}/><${Rain}/>`;
  const go = (id, p, replace) => { if (FULL[id]) setSt(q => [...(replace ? q.slice(0, -1) : q), { id, p: p || {}, k: Math.random() }]); else { setSt([]); setTab(id); } };
  const top = st[st.length - 1], T = TABS.find(t => t[0] === tab);
  return html`${top ? html`<${FULL[top.id]} key=${top.k} ...${top.p} go=${go} back=${back}/>` : html`<div class="app"><${T[3]} key=${tab} go=${go}/><nav class="nav">${TABS.map(([id, ic, t]) => html`<button aria-current=${tab === id ? 'page' : undefined} onClick=${() => { if (tab !== id) sfx('tap'); setTab(id); }}><${Icon} n=${ic} s=${24}/>${t}</button>`)}</nav></div>`}<${Toasts}/><${Rain}/>`;
};

// Lo que Android llama desde fuera
const fire = (n, d) => window.dispatchEvent(new CustomEvent(n, { detail: d }));
window.EA = {
  back: () => { if (ringing) return true; if (ctl.st && ctl.st.length) { ctl.back(); return true; } if (ctl.tab && ctl.tab !== 'hoy') { ctl.setTab('hoy'); return true; } return false; },
  resume: () => { if (!ringing) { load(); endFocus(); sync(); } fire('ea-resume'); ctl.refresh && ctl.refresh(); },
  insets: (t, b) => { const s = document.documentElement.style; s.setProperty('--t', t + 'px'); s.setProperty('--b', b + 'px'); },
  tone: (uri, name) => fire('ea-tone', { uri, name }), importData: s => fire('ea-import', s), open: id => ctl.setTab && ctl.setTab(id),
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && !window.Native) { rollover(); ctl.refresh && ctl.refresh(); } });
load(); theme(true); if (!ringing) sync();
// Espera las letras: evita la pantalla sin texto y que las fórmulas se midan con otra tipografía
const letras = Promise.all(['700 1em Gabarito', '1em Atkinson', '1em KaTeX_Main', 'italic 1em KaTeX_Math', ...[1, 2, 3, 4].map(n => `1em KaTeX_Size${n}`)].map(f => document.fonts.load(f))).catch(() => {});
Promise.race([letras, new Promise(r => setTimeout(r, 2500))]).then(() => { render(html`<${App}/>`, document.getElementById('app')); endFocus(); native.ready(); });
// Avanza al día siguiente si la app se queda abierta a medianoche.
setInterval(() => { if (!document.hidden && rollover()) { sync(); ctl.refresh && ctl.refresh(); } }, 60000);
