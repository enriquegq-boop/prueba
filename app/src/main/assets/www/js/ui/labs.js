// Gráficas interactivas ("dinámicas"). Cada una recibe un valor del deslizador y dibuja en SVG.
import { html, useState, useRef, useEffect } from './kit.js';

const W = 340;
const plot = ({ xr, yr, h = 216, grid = 1, axes = true, clip = 'c' + Math.random().toString(36).slice(2, 7) }, body) => {
  const sx = x => ((x - xr[0]) / (xr[1] - xr[0])) * W, sy = y => h - ((y - yr[0]) / (yr[1] - yr[0])) * h;
  const path = (f, a = xr[0], b = xr[1], n = 170) => {
    let d = '', pen = false;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n, y = f(x);
      if (!Number.isFinite(y) || y > yr[1] + (yr[1] - yr[0]) || y < yr[0] - (yr[1] - yr[0])) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`; pen = true;
    }
    return d;
  };
  const area = (f, a, b, g = () => 0, n = 90) => {
    let d = ''; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(f(x)).toFixed(1)}`; }
    for (let i = n; i >= 0; i--) { const x = a + ((b - a) * i) / n; d += `L${sx(x).toFixed(1)} ${sy(g(x)).toFixed(1)}`; } return d + 'Z';
  };
  const gl = []; for (let x = Math.ceil(xr[0] / grid) * grid; x <= xr[1]; x += grid) gl.push(html`<path d=${`M${sx(x)} 0V${h}`}/>`);
  const gy = ((yr[1] - yr[0]) / h) * (W / (xr[1] - xr[0])) * grid; let st = grid; if (gy > 2.4 || gy < 0.4) st = (yr[1] - yr[0]) / 6;
  for (let y = Math.ceil(yr[0] / st) * st; y <= yr[1]; y += st) gl.push(html`<path d=${`M0 ${sy(y)}H${W}`}/>`);
  return html`<svg viewBox=${`0 0 ${W} ${h}`} class="paper"><clipPath id=${clip}><rect width=${W} height=${h}/></clipPath><g clip-path=${`url(#${clip})`}>
    <g stroke="var(--grid)" stroke-width="1">${gl}</g>
    ${axes && html`<g stroke="var(--ink-3)" stroke-width="1.6"><path d=${`M0 ${sy(0)}H${W}`}/><path d=${`M${sx(0)} 0V${h}`}/></g>`}
    ${body({ sx, sy, path, area, h })}</g></svg>`;
};
const curve = (d, c = 'var(--pen)', w = 3.2, dash) => html`<path d=${d} fill="none" stroke=${c} stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=${dash}/>`;
const dot = (x, y, c = 'var(--red)', hollow) => html`<circle cx=${x} cy=${y} r="6.5" fill=${hollow ? 'var(--sheet)' : c} stroke=${c} stroke-width="2.6"/>`;
const txt = (x, y, t, c = 'var(--ink)', a = 'start') => html`<text x=${x} y=${y} fill=${c} text-anchor=${a} font-family="Gabarito,sans-serif" font-weight="600" font-size="14" paint-order="stroke" stroke="var(--sheet)" stroke-width="4" stroke-linejoin="round">${t}</text>`;
const f2 = (n, d = 2) => n.toFixed(d).replace('-', '−');

export const LABS = {
  hueco: { t: 'El hueco', min: 0, max: 3.6, step: 0.01, v0: 0.6, lab: 'Acerca x a 2', draw: x0 => {
    const x = Math.abs(x0 - 2) < 0.005 ? 1.999 : x0, f = t => (t * t - 4) / (t - 2);
    return [plot({ xr: [-0.6, 4.2], yr: [-0.6, 6.4] }, ({ sx, sy, path }) => html`${curve(path(t => t + 2))}<path d=${`M${sx(x)} ${sy(0)}V${sy(f(x))}H${sx(0)}`} stroke="var(--red)" stroke-width="2" stroke-dasharray="5 5" fill="none"/>${dot(sx(2), sy(4), 'var(--pen)', true)}${dot(sx(x), sy(f(x)))}${txt(sx(2) + 12, sy(4) + 16, 'hueco en (2, 4)', 'var(--ink-2)')}`), [`x = ${f2(x, 3)}`, `f(x) = ${f2(f(x), 3)}`, Math.abs(x - 2) < 0.05 ? '→ se acerca a 4' : '']];
  } },
  infinito: { t: 'Asíntota horizontal', min: 0, max: 100, step: 1, v0: 8, lab: 'Aleja x', draw: s => {
    const x = 1 + (s / 100) ** 2 * 60, f = t => (3 * t * t + 4 * t) / (t * t + 2), R = Math.max(8, x * 1.15);
    return [plot({ xr: [-R * 0.06, R], yr: [-0.6, 5.4], grid: R > 30 ? 10 : R > 14 ? 5 : 1 }, ({ sx, sy, path }) => html`<path d=${`M0 ${sy(3)}H${W}`} stroke="var(--red)" stroke-width="2" stroke-dasharray="6 5"/>${curve(path(t => (t < 0 ? NaN : f(t))))}${dot(sx(x), sy(f(x)), 'var(--pen)')}${txt(W - 10, sy(3) + 20, 'y = 3', 'var(--red)', 'end')}`), [`x = ${f2(x, 1)}`, `f(x) = ${f2(f(x), 4)}`]];
  } },
  laterales: { t: 'Límites laterales', min: -1, max: 1, step: 0.005, v0: -0.7, lab: 'Cruza de un lado a otro', draw: s => {
    const x = 2 + (Math.abs(s) < 0.01 ? (s < 0 ? -0.01 : 0.01) : s) * 1.8, L = t => 0.5 * t + 1, Rr = t => 4.4 - 0.4 * (t - 2) ** 2, f = t => (t < 2 ? L(t) : Rr(t)), l = x < 2;
    return [plot({ xr: [-0.4, 4.2], yr: [-0.5, 5.4] }, ({ sx, sy, path }) => html`${curve(path(L, -0.4, 2), l ? 'var(--pen)' : 'var(--ink-3)')}${curve(path(Rr, 2, 4.2), l ? 'var(--ink-3)' : 'var(--pen)')}${dot(sx(2), sy(2), 'var(--ink-3)', true)}${dot(sx(2), sy(4.4), 'var(--ink-3)')}${dot(sx(x), sy(f(x)))}`), [`x = ${f2(x, 3)}`, `f(x) = ${f2(f(x), 3)}`, l ? 'izquierda → 2' : 'derecha → 4.4']];
  } },
  senx: { t: 'sen(x) contra x', min: 0, max: 100, step: 1, v0: 5, lab: 'Haz zoom hacia 0', draw: s => {
    const R = 3.4 * (1 - s / 100) ** 1.5 + 0.12, x = R * 0.7;
    return [plot({ xr: [-R, R], yr: [-R * 0.66, R * 0.66], grid: R > 1.5 ? 1 : R > 0.5 ? 0.25 : 0.05 }, ({ sx, sy, path }) => html`${curve(path(t => t), 'var(--red)', 2.4, '7 6')}${curve(path(Math.sin))}${dot(sx(x), sy(Math.sin(x)), 'var(--pen)')}${txt(14, 24, 'y = sen x', 'var(--pen)')}${txt(14, 44, 'y = x', 'var(--red)')}`), [`x = ${f2(x, 3)}`, `sen(x)/x = ${f2(Math.sin(x) / x, 4)}`]];
  } },
  e: { t: 'El número e', min: 0, max: 100, step: 1, v0: 0, lab: 'Pagos por año', draw: s => {
    const n = Math.round(Math.pow(10, (s / 100) * 4)), v = (1 + 1 / n) ** n, g = u => { const m = Math.pow(10, u); return (1 + 1 / m) ** m; }, u = Math.log10(n);
    return [plot({ xr: [-0.15, 4.2], yr: [1.7, 2.95], axes: false }, ({ sx, sy, path }) => html`<path d=${`M0 ${sy(Math.E)}H${W}`} stroke="var(--red)" stroke-width="2" stroke-dasharray="6 5"/>${curve(path(g, 0, 4.2))}${dot(sx(u), sy(v), 'var(--pen)')}${txt(W - 10, sy(Math.E) - 9, 'e = 2.71828…', 'var(--red)', 'end')}`), [`n = ${n}`, `(1 + 1/n)ⁿ = ${v.toFixed(5)}`]];
  } },
  secante: { t: 'De secante a tangente', min: 0, max: 100, step: 1, v0: 0, lab: 'Haz h más pequeño', draw: s => {
    const f = t => 0.35 * t * t + 0.5, a = 1.2, h = 2.4 * (1 - s / 100) + 0.001, m = (f(a + h) - f(a)) / h, r = t => f(a) + m * (t - a);
    return [plot({ xr: [-0.6, 4.4], yr: [-0.5, 5.6] }, ({ sx, sy, path }) => html`${curve(path(f))}${curve(path(r), 'var(--red)', 2.6)}${h > 0.06 && html`<path d=${`M${sx(a)} ${sy(f(a))}H${sx(a + h)}V${sy(f(a + h))}`} fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="5 4"/>${dot(sx(a + h), sy(f(a + h)))}`}${dot(sx(a), sy(f(a)))}${h > 0.5 && txt((sx(a) + sx(a + h)) / 2, sy(f(a)) + 19, 'h', 'var(--ink-2)', 'middle')}`), [`h = ${f2(h, 3)}`, `pendiente = ${f2(m, 3)}`, h < 0.05 ? '→ f′(a) = 0.84' : '']];
  } },
  traza: { t: 'Dibuja la derivada', min: -2.4, max: 2.4, step: 0.02, v0: -1.9, lab: 'Recorre la curva', draw: x => two(x, t => (t ** 3 - 3 * t) * 0.55, t => (3 * t * t - 3) * 0.55, [-2.5, 2.5], [-2.7, 2.7], [-2.4, 6.4]) },
  trazaSen: { t: 'El seno y su pendiente', min: 0, max: 6.28, step: 0.02, v0: 0.5, lab: 'Recorre la curva', draw: x => two(x, Math.sin, Math.cos, [-0.2, 6.5], [-1.45, 1.45], [-1.45, 1.45]) },
  producto: { t: 'El rectángulo que crece', min: 0, max: 100, step: 1, v0: 70, lab: 'Encoge el cambio', draw: s => {
    const d = 0.02 + (s / 100) * 0.9, u = 2.6, v = 1.7;
    return [plot({ xr: [-0.5, 4.5], yr: [-0.35, 2.85], axes: false }, ({ sx, sy }) => { const R = (x, y, w, h, c) => html`<rect x=${sx(x)} y=${sy(y + h)} width=${sx(x + w) - sx(x)} height=${sy(y) - sy(y + h)} fill=${c} stroke="var(--sheet)" stroke-width="2"/>`; return html`${R(0, 0, u, v, 'var(--pen)')}${R(u, 0, d, v, 'var(--mark)')}${R(0, v, u, d, 'var(--mark)')}${R(u, v, d, d, 'var(--red)')}<text x=${sx(u / 2)} y=${sy(v / 2) + 5} text-anchor="middle" fill="var(--pen-ink)" font-family="Gabarito" font-weight="700" font-size="18">u · v</text>${d > 0.4 && html`<text x=${sx(u + d / 2)} y=${sy(v / 2) + 5} text-anchor="middle" fill="var(--mark-ink)" font-family="Gabarito" font-weight="700" font-size="14">u′v</text><text x=${sx(u / 2)} y=${sy(v + d / 2) + 5} text-anchor="middle" fill="var(--mark-ink)" font-family="Gabarito" font-weight="700" font-size="14">uv′</text>`}`; }), [`franjas = ${f2(d * (u + v), 3)}`, `esquina = ${f2(d * d, 3)}`, `${f2((100 * d * d) / (d * (u + v) + d * d), 1)} %`]];
  } },
  engranes: { t: 'Engranes en cadena', min: 0, max: 360, step: 1, v0: 40, lab: 'Gira el primer engrane', draw: a => {
    const G = (cx, cy, r, n, ang, c, l, ink) => { let d = ''; const N = n * 4; for (let i = 0; i <= N; i++) { const q = i % 4 < 2 ? r + 5 : r - 4, t = ((i + 0.5) / N) * 2 * Math.PI + (ang * Math.PI) / 180; d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(t)).toFixed(1)} ${(cy + q * Math.sin(t)).toFixed(1)}`; } const t = (ang * Math.PI) / 180 - Math.PI / 2; return html`<path d=${d + 'Z'} fill=${c}/><circle cx=${cx + (r - 13) * Math.cos(t)} cy=${cy + (r - 13) * Math.sin(t)} r="4.5" fill=${ink}/><text x=${cx} y=${cy + 6} text-anchor="middle" fill=${ink} font-family="Gabarito" font-weight="700" font-size="17">${l}</text>`; };
    return [html`<svg viewBox="0 0 340 190" class="paper">${G(92, 95, 66, 18, a, 'var(--pen)', 'x', 'var(--pen-ink)')}${G(194, 95, 33, 9, -2 * a + 10, 'var(--mark)', 'u', 'var(--mark-ink)')}${G(258, 95, 26, 7, 3 * 2 * a, 'var(--red)', 'y', 'var(--bg)')}</svg>`, [`x gira ${a}°`, `u gira ${2 * a}°`, `y gira ${6 * a}°`]];
  } },
  circulo: { t: 'Tangente al círculo', min: 8, max: 172, step: 1, v0: 53, lab: 'Mueve el punto', draw: a => {
    const t = (a * Math.PI) / 180, x = 5 * Math.cos(t), y = 5 * Math.sin(t), m = -x / y;
    return [plot({ xr: [-8.6, 8.6], yr: [-3.2, 8] }, ({ sx, sy, path }) => html`<circle cx=${sx(0)} cy=${sy(0)} r=${sx(5) - sx(0)} fill="none" stroke="var(--pen)" stroke-width="3.2"/><path d=${`M${sx(0)} ${sy(0)}L${sx(x)} ${sy(y)}`} stroke="var(--ink-3)" stroke-width="2"/>${curve(path(q => y + m * (q - x)), 'var(--red)', 2.6)}${dot(sx(x), sy(y))}`), [`(${f2(x, 1)}, ${f2(y, 1)})`, `y′ = −x/y = ${f2(m)}`]];
  } },
  optimiza: { t: 'El mejor rectángulo', min: 0.5, max: 9.5, step: 0.1, v0: 2, lab: 'Base del terreno (m)', draw: b => {
    const A = t => t * (10 - t), k = 11;
    return [html`<svg viewBox="0 0 340 216" class="paper"><rect x=${70 - (b * k) / 2} y=${108 - ((10 - b) * k) / 2} width=${b * k} height=${(10 - b) * k} fill="var(--mark)" stroke="var(--ink)" stroke-width="3"/><text x="70" y="113" text-anchor="middle" fill="var(--mark-ink)" font-family="Gabarito" font-weight="700" font-size="16">${f2(A(b), 1)}</text><path d=${Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${150 + (i / 60) * 178} ${196 - A(i / 6) * 6.6}`).join('')} fill="none" stroke="var(--pen)" stroke-width="3.2"/><path d="M150 196H330" stroke="var(--ink-3)" stroke-width="1.6"/><path d=${`M${150 + (b / 10) * 178 - 34} ${196 - A(b) * 6.6 + ((10 - 2 * b) * 6.6 * 34) / 17.8}L${150 + (b / 10) * 178 + 34} ${196 - A(b) * 6.6 - ((10 - 2 * b) * 6.6 * 34) / 17.8}`} stroke="var(--red)" stroke-width="2.6"/><circle cx=${150 + (b / 10) * 178} cy=${196 - A(b) * 6.6} r="6.5" fill="var(--red)"/></svg>`, [`${f2(b, 1)} × ${f2(10 - b, 1)}`, `área = ${f2(A(b), 1)} m²`, `A′ = ${f2(10 - 2 * b, 1)}`]];
  } },
  constante: { t: 'La familia + C', min: -3, max: 3, step: 0.1, v0: 1, lab: 'Cambia C', draw: c => {
    const f = t => 0.4 * t * t - 1, a = 1.3;
    return [plot({ xr: [-4, 4], yr: [-4.4, 5.6] }, ({ sx, sy, path }) => html`${[-3, -2, -1, 0, 1, 2, 3].map(k => curve(path(t => f(t) + k), 'var(--line)', 2))}${curve(path(t => f(t) + c))}${curve(path(t => f(a) + c + 0.8 * a * (t - a), a - 1.3, a + 1.3), 'var(--red)', 2.8)}${dot(sx(a), sy(f(a) + c))}`), [`C = ${f2(c, 1)}`, 'pendiente en x = 1.3: siempre 1.04']];
  } },
  riemann: { t: 'Suma de Riemann', min: 1, max: 60, step: 1, v0: 4, lab: 'Número de rectángulos', draw: n => {
    const f = t => 0.25 * t * t + 0.6, a = 0, b = 4, w = (b - a) / n, ex = 0.25 * 64 / 3 + 2.4; let s = 0; const R = [];
    for (let i = 0; i < n; i++) { const x = a + i * w, y = f(x); s += y * w; R.push([x, y]); }
    return [plot({ xr: [-0.4, 4.6], yr: [-0.5, 5.4] }, ({ sx, sy, path }) => html`${R.map(([x, y]) => html`<rect x=${sx(x)} y=${sy(y)} width=${sx(x + w) - sx(x)} height=${sy(0) - sy(y)} fill="var(--mark)" stroke="var(--ink)" stroke-width=${n > 30 ? 0.4 : 1.2}/>`)}${curve(path(f))}`), [`n = ${n}`, `suma = ${f2(s, 3)}`, `área real = ${f2(ex, 3)}`]];
  } },
  acumula: { t: 'Área acumulada', min: 0, max: 6, step: 0.03, v0: 2, lab: 'Mueve el borde', draw: x => {
    const f = t => Math.sin(t) + 0.4, F = t => 1 - Math.cos(t) + 0.4 * t;
    return [html`${plot({ xr: [-0.2, 6.3], yr: [-0.9, 1.7], h: 124 }, ({ sx, sy, path, area }) => html`<path d=${area(f, 0, x)} fill="var(--mark)"/>${curve(path(f))}${dot(sx(x), sy(f(x)))}${txt(W - 10, 20, 'f', 'var(--pen)', 'end')}`)}<div style="height:8px"/>${plot({ xr: [-0.2, 6.3], yr: [-0.5, 3.8], h: 124 }, ({ sx, sy, path }) => html`${curve(path(F, 0, 6.3), 'var(--line)', 2.4)}${curve(path(F, 0, x), 'var(--ink)')}${dot(sx(x), sy(F(x)))}${txt(14, 20, 'F: área acumulada')}`)}`, [`altura f = ${f2(f(x))}`, `área F = ${f2(F(x))}`]];
  } },
  entre: { t: 'Área entre curvas', min: 0.5, max: 4, step: 0.05, v0: 2, lab: 'Sube la recta', draw: k => {
    const f = t => t * t - 1, g = t => 0.5 * t + k, D = Math.sqrt(0.25 + 4 * (k + 1)), p = (0.5 - D) / 2, q = (0.5 + D) / 2;
    return [plot({ xr: [-3.4, 3.6], yr: [-1.8, 6.4] }, ({ sx, sy, path, area }) => html`<path d=${area(g, p, q, f)} fill="var(--mark)"/>${curve(path(f))}${curve(path(g), 'var(--red)', 2.8)}${dot(sx(p), sy(f(p)))}${dot(sx(q), sy(f(q)))}`), [`de ${f2(p)} a ${f2(q)}`, `área = ${f2((q - p) ** 3 / 6)}`]];
  } },
};
function two(x, f, df, xr, y1, y2) {
  const m = df(x);
  return [html`${plot({ xr, yr: y1, h: 132 }, ({ sx, sy, path }) => html`${curve(path(f))}${curve(path(t => f(x) + m * (t - x), x - 0.9, x + 0.9), 'var(--red)', 2.8)}${dot(sx(x), sy(f(x)))}${txt(14, 20, 'f', 'var(--pen)')}`)}<div style="height:8px"/>${plot({ xr, yr: y2, h: 124 }, ({ sx, sy, path }) => html`${curve(path(df), 'var(--line)', 2.4)}${curve(path(df, xr[0], x), 'var(--ink)')}${dot(sx(x), sy(m))}${txt(14, 20, 'f′ (la pendiente)')}`)}`, [`x = ${f2(x)}`, `pendiente = ${f2(m)}`]];
}

export const Lab = ({ id }) => {
  const L = LABS[id], [v, set] = useState(L.v0), touched = useRef(false);
  // Una pequeña animación inicial enseña que se puede mover.
  useEffect(() => {
    let r, t0; const go = t => { if (touched.current) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / 1100), e = Math.sin(k * Math.PI); set(L.v0 + (L.max - L.min) * 0.16 * e * (L.v0 > (L.max + L.min) / 2 ? -1 : 1)); if (k < 1) r = requestAnimationFrame(go); else set(L.v0); };
    const w = setTimeout(() => (r = requestAnimationFrame(go)), 500); return () => { clearTimeout(w); cancelAnimationFrame(r); };
  }, [id]);
  const val = L.step >= 1 ? Math.round(v) : v, [g, info] = L.draw(val);
  return html`<div class="lab">${g}<div class="read">${info.filter(Boolean).map(s => html`<span>${s}</span>`)}</div><label class="small muted" for=${'r' + id}>${L.lab}</label><input id=${'r' + id} type="range" min=${L.min} max=${L.max} step=${L.step} value=${val} onInput=${e => { touched.current = true; set(+e.target.value); }}/></div>`;
};
