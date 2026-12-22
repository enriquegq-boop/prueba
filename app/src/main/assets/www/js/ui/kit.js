// Piezas compartidas de la interfaz.
import { html, useState, useEffect, useLayoutEffect, useRef } from '../../vendor/preact-htm.js';
import ICONS from './icons.js';
import { S } from '../state.js';
import { native } from '../native.js';
export * from '../../vendor/preact-htm.js';

export const Icon = ({ n, s }) => html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style=${s ? `width:${s}px;height:${s}px` : ''} dangerouslySetInnerHTML=${{ __html: ICONS[n] || '' }}/>`;

// ───────── LaTeX (con caché y ajuste automático al ancho)
const cache = new Map();
const kx = (t, display) => {
  const k = (display ? 'D' : 'i') + t;
  if (!cache.has(k)) {
    if (cache.size > 600) cache.clear();
    cache.set(k, window.katex.renderToString(t, { displayMode: display, throwOnError: false, strict: 'ignore' }));
  }
  return cache.get(k);
};
export const Tex = ({ t, inline, left }) => {
  const r = useRef();
  useLayoutEffect(() => {
    const el = r.current; if (!el || inline) return;
    el.style.fontSize = '';
    const k = el.querySelector('.katex-html'); if (!k) return;
    k.style.display = 'inline-block'; k.style.whiteSpace = 'nowrap';
    const w = k.getBoundingClientRect().width, W = el.clientWidth;
    k.style.display = ''; k.style.whiteSpace = '';
    if (w > W && W > 0) el.style.fontSize = Math.max(0.52, (W - 2) / w) + 'em';
  }, [t]);
  return html`<span class="tex" ref=${r} style=${inline ? 'display:inline' : left ? 'text-align:left' : ''} dangerouslySetInnerHTML=${{ __html: kx(t, !inline).replace('katex-display', left ? 'katex-left' : 'katex-display') }}/>`;
};
/** Texto con $LaTeX$, $$bloques$$ y **negritas**. */
export const Rich = ({ t }) => html`<div class="rich">${t.split(/(\$\$[^$]*\$\$|\$[^$]+\$|\*\*(?:[^*$]|\$[^$]+\$)+\*\*)/).map(p => {
  if (p === '$$$$') return html`<span class="gap"/>`;
  if (p.startsWith('$$')) return html`<span class="blk"><${Tex} t=${p.slice(2, -2)}/></span>`;
  if (p.startsWith('$')) return html`<${Tex} t=${p.slice(1, -1)} inline/>`;
  if (p.startsWith('**')) return html`<b>${p.slice(2, -2).split(/(\$[^$]+\$)/).map(q => (q[0] === '$' ? html`<${Tex} t=${q.slice(1, -1)} inline/>` : q))}</b>`;
  return p;
})}</div>`;

// ───────── Sonidos cortos sintetizados
let ac;
const tone = (f, t, d, type = 'sine', g = 0.16) => {
  const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + t;
  o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + 0.012); v.gain.exponentialRampToValueAtTime(0.0008, at + d);
  o.connect(v).connect(ac.destination); o.start(at); o.stop(at + d + 0.02);
};
export const sfx = (k, force) => {
  native.haptic(k);
  if (!S.cfg.sound && !force) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    ({
      ok: () => { tone(659, 0, 0.16); tone(988, 0.08, 0.28); },
      mal: () => { tone(196, 0, 0.22, 'triangle', 0.2); tone(165, 0.1, 0.3, 'triangle', 0.2); },
      tap: () => tone(520, 0, 0.06, 'sine', 0.06),
      check: () => { tone(784, 0, 0.1); tone(1175, 0.06, 0.2); },
      gana: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.4)),
      pip: () => tone(880, 0, 0.12, 'sine', 0.2), ya: () => tone(1319, 0, 0.4, 'sine', 0.24),
    })[k]();
  } catch (e) { /* sin audio */ }
};

// ───────── Avisos y lluvia de símbolos
let push = () => {};
export const toast = (text, icon) => push({ text, icon, id: Math.random() });
export const Toasts = () => {
  const [q, set] = useState([]);
  push = m => set(a => [...a, m]);
  useEffect(() => { if (!q.length) return; const t = setTimeout(() => set(a => a.slice(1)), 1900); return () => clearTimeout(t); }, [q[0] && q[0].id]);
  return q.length ? html`<div class="toast" role="status" key=${q[0].id}><div>${q[0].icon && html`<${Icon} n=${q[0].icon}/>`}${q[0].text}</div></div>` : null;
};
let rainNow = () => {};
export const celebrate = () => rainNow(Date.now());
export const Rain = () => {
  const [k, set] = useState(0); rainNow = set;
  useEffect(() => { if (!k) return; const t = setTimeout(() => set(0), 3600); return () => clearTimeout(t); }, [k]);
  if (!k) return null;
  const sy = ['∫', 'Σ', 'π', '∞', 'dx', '√', 'e', 'Δ', '∂', 'θ'], co = ['var(--pen)', 'var(--mark)', 'var(--red)', 'var(--green)'];
  return html`<div class="rain" key=${k} aria-hidden="true">${Array.from({ length: 34 }, (_, i) => html`<span style=${`left:${(i * 37) % 100}%;color:${co[i % 4]};font-size:${20 + ((i * 13) % 24)}px;animation-duration:${1.7 + ((i * 7) % 16) / 10}s;animation-delay:${((i * 11) % 9) / 10}s`}>${sy[i % sy.length]}</span>`)}</div>`;
};

// ───────── Controles
export const Btn = ({ kind = '', icon, onClick, children, ...p }) => html`<button class=${'btn ' + kind} onClick=${onClick} ...${p}>${icon && html`<${Icon} n=${icon}/>`}${children}</button>`;
export const IconBtn = ({ n, label, onClick, soft }) => html`<button class=${'icon' + (soft ? ' soft' : '')} aria-label=${label} onClick=${onClick}><${Icon} n=${n} s=${24}/></button>`;
export const Switch = ({ on, set, label }) => html`<button class="sw" role="switch" aria-checked=${on ? 'true' : 'false'} aria-label=${label} onClick=${e => { e.stopPropagation(); set(!on); }}/>`;
export const Seg = ({ v, set, opts }) => html`<div class="seg" role="group">${opts.map(([k, t]) => html`<button aria-pressed=${v === k ? 'true' : 'false'} onClick=${() => set(k)}>${t}</button>`)}</div>`;
export const Sheet = ({ title, onClose, children }) => html`<div class="shade" onClick=${e => e.target === e.currentTarget && onClose()}><div class="sheet" role="dialog" aria-label=${title}><header><h2>${title}</h2><${IconBtn} n="x" label="Cerrar" onClick=${onClose}/></header>${children}</div></div>`;
export const Step = ({ v, set, min, max, by = 1, unit = '' }) => html`<div class="row"><button class="icon soft" aria-label="Menos" disabled=${v <= min} onClick=${() => set(Math.max(min, v - by))}><b style="font-size:24px">−</b></button><b class="num" style="min-width:54px;text-align:center;font-size:19px">${v}${unit}</b><button class="icon soft" aria-label="Más" disabled=${v >= max} onClick=${() => set(Math.min(max, v + by))}><b style="font-size:24px">+</b></button></div>`;

export const Arc = ({ k, icon, color = 'var(--pen)', size = 78, w = 9, track = 'var(--soft-2)', children }) => {
  const r = 39 - w / 2, c = 2 * Math.PI * r;
  return html`<svg class="r" viewBox="0 0 78 78" style=${size !== 78 ? `width:${size}px;height:${size}px` : ''} aria-hidden="true"><circle cx="39" cy="39" r=${r} fill="none" stroke=${track} stroke-width=${w}/>${k > 0 && html`<circle cx="39" cy="39" r=${r} fill="none" stroke=${color} stroke-width=${w} stroke-linecap="round" stroke-dasharray=${`${c * k} ${c}`} transform="rotate(-90 39 39)" style="transition:stroke-dasharray .4s"/>`}${icon && html`<g transform="translate(27 27)" stroke=${k >= 1 ? color : 'currentColor'} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" dangerouslySetInnerHTML=${{ __html: ICONS[icon] }}/>`}${children}</svg>`;
};
export const useTick = (ms = 1000, on = true) => { const [, s] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => s(n => n + 1), ms); return () => clearInterval(t); }, [ms, on]); };
