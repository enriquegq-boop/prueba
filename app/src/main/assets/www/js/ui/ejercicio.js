// Un ejercicio en pantalla: pregunta en papel cuadriculado y hoja de respuestas.
import { html, useState, useEffect, Tex, Btn, Icon, sfx } from './kit.js';
import { checkNum, parseNum } from '../math/engine.js';
import { native } from '../native.js';

export const Steps = ({ s }) => html`<div class="steps">${s.map(([t, m]) => html`<div class="step"><div>${t}</div><${Tex} t=${m} left/></div>`)}</div>`;

const Pad = ({ v, set, go }) => {
  const k = (t, f, p) => html`<button onClick=${() => { sfx('tap'); f(); }} ...${p}>${t}</button>`, add = c => () => v.length < 9 && set(v + c);
  const dig = n => k(n, add(n));
  return html`<div class="keys">${dig('7')}${dig('8')}${dig('9')}${k(html`<${Icon} n="del" s=${26}/>`, () => set(v.slice(0, -1)), { 'aria-label': 'Borrar' })}
    ${dig('4')}${dig('5')}${dig('6')}${k('±', () => set(v[0] === '−' ? v.slice(1) : '−' + v), { 'aria-label': 'Cambiar signo' })}
    ${dig('1')}${dig('2')}${dig('3')}${k('/', add('/'), { 'aria-label': 'Fracción' })}
    ${dig('0')}${k(',', add(','), { 'aria-label': 'Coma decimal' })}<button style="grid-column:span 2;background:var(--pen);color:var(--pen-ink);font-size:18px;font-weight:700" disabled=${parseNum(v) === null} onClick=${go}>Comprobar</button></div>`;
};

/**
 * onResult(ok, { hint }) devuelve los puntos ganados · onNext() pasa al siguiente.
 * quick: responde con un solo toque y avanza solo · wait: segundos de espera tras fallar (alarma).
 */
export const Exercise = ({ ex, onResult, onNext, quick, wait = 0, nextLabel = 'Siguiente' }) => {
  const [sel, setSel] = useState(-1), [v, setV] = useState(''), [res, setRes] = useState(null), [hint, setHint] = useState(false), [open, setOpen] = useState(false), [left, setLeft] = useState(0);
  useEffect(() => { if (left > 0) { const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); } }, [left]);
  const finish = ok => {
    if (res) return;
    const pts = onResult(ok, { hint }); setRes({ ok, pts }); sfx(ok ? 'ok' : 'mal'); native.touch();
    if (!ok) { setOpen(true); setLeft(wait); }
    if (quick) setTimeout(onNext, ok ? 420 : 1100);
  };
  const pick = i => { if (res) return; native.touch(); setSel(i); if (quick) finish(ex.opts[i].ok); else sfx('tap'); };
  return html`<div class="scroll"><div class="wrap pad stack">
      <h2>${ex.ask.replace(/ = /g, "\u00a0=\u00a0")}</h2>
      <div class="paper q"><${Tex} t=${ex.q}/></div>
      ${hint && !res && html`<div class="hint">${ex.hint}</div>`}
      ${ex.type === 'choice' ? html`<div style="margin-top:16px">${ex.opts.map((o, i) => html`<button key=${i} class=${'ans' + (res ? (o.ok ? ' ok' : i === sel ? ' no' : ' dim') : i === sel ? ' sel' : '')} onClick=${() => pick(i)}><span class="o">${res && o.ok ? html`<${Icon} n="check" s=${18}/>` : 'ABCD'[i]}</span><span class="grow"><${Tex} t=${o.tex} left/></span></button>`)}</div>`
        : html`<div style="margin-top:16px"><div class=${'typed' + (res ? (res.ok ? ' ok' : ' no') : '')} aria-label="Tu respuesta">${v || html`<span style="color:var(--ink-3);font-weight:500;font-size:18px;line-height:44px;display:block">Escribe el número</span>`}</div>
          ${res ? !res.ok && html`<div class="ans ok"><span class="o"><${Icon} n="check" s=${18}/></span><span class="grow"><${Tex} t=${ex.ans} left/></span></div>` : html`<${Pad} v=${v} set=${s => { native.touch(); setV(s); }} go=${() => finish(checkNum(v, ex.value))}/>`}</div>`}
      ${res && !quick && open && html`<div><h3 style="margin:20px 0 4px">Paso a paso</h3><${Steps} s=${ex.steps}/></div>`}
    </div></div>
    ${!quick && html`<div class=${'foot' + (res ? (res.ok ? ' ok' : ' no') : '')}><div class="wrap">
      ${res ? html`<div class="row between" style="margin-bottom:10px"><div><h3 style="font-size:19px">${res.ok ? ['¡Correcto!', '¡Eso es!', '¡Muy bien!', '¡Exacto!'][ex.key.charCodeAt(1) % 4] : 'Casi. Mira el procedimiento'}</h3>${res.pts ? html`<span class="small">+${res.pts} puntos</span>` : ''}</div>${res.ok && html`<button class="link" onClick=${() => setOpen(!open)}>${open ? 'Ocultar' : 'Ver pasos'}</button>`}</div>
          <${Btn} disabled=${left > 0} onClick=${onNext}>${left > 0 ? `Lee la solución (${left})` : nextLabel}<//>`
        : html`<div class="row">${!hint && html`<button class="btn soft" style="width:auto" onClick=${() => { native.touch(); setHint(true); }}><${Icon} n="bulb"/>Pista</button>`}${ex.type === 'choice' && html`<div class="grow"><${Btn} disabled=${sel < 0} onClick=${() => finish(ex.opts[sel].ok)}>Comprobar<//></div>`}</div>`}
    </div></div>`}`;
};
