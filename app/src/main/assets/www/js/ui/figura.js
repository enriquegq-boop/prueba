// Figura animada: interpola poses y resuelve codos y rodillas con cinemática inversa.
import { html, useState, useEffect } from './kit.js';

const rad = d => (d * Math.PI) / 180, mix = (a, b, k) => a + (b - a) * k, mp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const ik = (A, B, l1, l2, s) => {
  let dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 0.01; const m = l1 + l2 - 0.05;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [[A[0] + (dx * a) / d + (s * h * dy) / d, A[1] + (dy * a) / d - (s * h * dx) / d], [A[0] + dx, A[1] + dy]];
};
export const Figura = ({ ex, still, play = true }) => {
  const [t, setT] = useState(still === undefined ? 0 : still);
  useEffect(() => {
    if (still !== undefined || !play) return; let r, t0;
    const f = n => { t0 = t0 || n; setT(((n - t0) / ex.ms) % 1); r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r);
  }, [ex, play]);
  const n = ex.p.length, u = t * n, i = Math.floor(u) % n, q = u - Math.floor(u), k = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) ** 2, A = ex.p[i], B = ex.p[(i + 1) % n];
  const h = mp(A.h, B.h, k), an = mix(A.t, B.t, k), sh = [h[0] + 38 * Math.sin(rad(an)), h[1] - 38 * Math.cos(rad(an))], ha = an + mix(A.hd, B.hd, k), hd = [sh[0] + 15 * Math.sin(rad(ha)), sh[1] - 15 * Math.cos(rad(ha))];
  const s = key => (A[key] === B[key] ? A[key] : mix(A[key], B[key], k));
  const arm = (a, e) => ik(sh, mp(A[a], B[a], k), 18, 18.5, s(e)), leg = (f, kn) => ik(h, mp(A[f], B[f], k), 24, 24.5, s(kn));
  const [e1, h1] = arm('a', 'e'), [e2, h2] = arm('a2', 'e2'), [k1, f1] = leg('f', 'k'), [k2, f2] = leg('f2', 'k2');
  const L = (pts, c, w) => html`<path d=${'M' + pts.map(p => p.map(z => z.toFixed(1)).join(' ')).join('L')} stroke=${c} stroke-width=${w} fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const far = 'var(--ink-3)', near = 'var(--ink)', pr = ex.prop;
  return html`<svg class="fig paper" viewBox="20 0 170 140" role="img" aria-label=${ex.t}><path d="M20 133H190" stroke="var(--ink)" stroke-width="2.5"/>
    ${pr === 'silla' && html`<g stroke="var(--pen)" stroke-width="4" stroke-linecap="round"><path d="M44 95H76M47 95V131M73 95V131M46 95V60" fill="none"/></g>`}
    ${pr === 'pared' && html`<path d="M131 8V132" stroke="var(--pen)" stroke-width="5"/>`}${pr === 'paredI' && html`<path d="M65 8V132" stroke="var(--pen)" stroke-width="5"/>`}
    ${L([sh, e2, h2], far, 6)}${L([h, k2, f2, [f2[0] + 7, f2[1] + 1]], far, 7)}
    ${L([h, sh], 'var(--pen)', 11)}<circle cx=${hd[0]} cy=${hd[1]} r="9.5" fill=${near}/>
    ${L([h, k1, f1, [f1[0] + 7, f1[1] + 1]], near, 7)}
    ${pr === 'mochila' && html`<rect x=${h1[0] - 9} y=${h1[1] - 1} width="18" height="20" rx="5" fill="var(--mark)" stroke="var(--ink)" stroke-width="2"/>`}
    ${L([sh, e1, h1], near, 6)}</svg>`;
};
