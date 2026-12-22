// Comprueba con cálculo numérico que cada ejercicio generado tiene la respuesta correcta.
// Uso: node tests/math.test.mjs [ejercicios por plantilla] [parte/total]
import { createRequire } from 'module';
import { TPL, make, checkNum, parseNum, rng } from '../app/src/main/assets/www/js/math/engine.js';
import { ev, same, val, isNum, INF, NINF, DNE } from '../app/src/main/assets/www/js/math/expr.js';
import { pairs, hunt } from '../app/src/main/assets/www/js/math/modes.js';
const katex = createRequire(import.meta.url)('../app/src/main/assets/www/vendor/katex.min.js');

const N = +process.argv[2] || 200, [part, parts] = (process.argv[3] || '0/1').split('/').map(Number), MIN = 200;
let seed = 12345; const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const close = (a, b, t = 1e-4) => Math.abs(a - b) <= t * (1 + Math.abs(a) + Math.abs(b));
const d1 = (f, x, h = 1e-4) => (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);
const PX = [0.31, 0.74, 1.13, 1.62, 2.2, -0.43, -0.9, 3.1, 4.3, 6.7];
const simpson = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
const derOk = (f, F) => { let n = 0; for (const p of PX) { const a = d1(t => ev(F, { x: t }), p), b = ev(f, { x: p }); if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) > 1e13) continue; if (!close(a, b, 1e-3)) return false; n++; } return n >= 2; };

const limOk = (v, ans) => {
  // Si la respuesta es e^k se compara el exponente: converge mucho más rápido.
  if (ans.t === 'f' && ans.f === 'exp' && !v.log) return limOk({ ...v, log: true }, ans.a);
  const f = t => (v.log ? Math.log(ev(v.lim, { x: t })) : ev(v.lim, { x: t })), inf = Math.abs(v.a) === Infinity;
  const seq = side => (inf ? [1e3, 1e4, 1e5].map(t => f(Math.sign(v.a) * t)) : [1e-2, 1e-3, 1e-4].map(h => f(v.a + side * h)));
  const one = side => {
    const s = seq(side);
    if (Math.abs(s[2]) > 3 * Math.abs(s[1]) && Math.abs(s[2]) > 50) return s[2] > 0 ? 'inf' : 'ninf';
    const R = s[2] + (s[2] - s[1]) / 9; // Richardson con paso ×10
    return R;
  };
  const cmp = L => (typeof L === 'string' ? ans.t === 'c' && ans.v === L : ans.t !== 'c' || ans.v === 'e' ? close(L, ev(ans, 0), 5e-3) : false);
  if (inf) return cmp(one(1));
  if (v.side === '+') return cmp(one(1));
  if (v.side === '-') return cmp(one(-1));
  const l = one(-1), r = one(1);
  if (typeof l === 'number' && typeof r === 'number' && !close(l, r, 1e-2)) return ans === DNE;
  if (Number.isNaN(l)) return cmp(r);
  if (Number.isNaN(r)) return cmp(l);
  return cmp(l) && cmp(r);
};

const verify = ex => {
  const v = ex.v, a = ex.e;
  if (v.lim) return limOk(v, a);
  if (v.orden) return same(v.orden, a);
  if (v.num) return Math.abs(v.eq(val(a))) < 1e-9;
  if (v.der) return v.at !== undefined ? close(d1(t => ev(v.der, { x: t }), v.at), val(a)) : derOk(a, v.der);
  if (v.der2) return close((ev(v.der2, { x: v.at + 1e-2 }) - 2 * ev(v.der2, { x: v.at }) + ev(v.der2, { x: v.at - 1e-2 })) / 1e-4, val(a), 1e-3);
  if (v.imp) { const [p, q] = v.p, F = (X, Y) => ev(v.imp, { x: X, y: Y }); return close(-d1(t => F(t, q), p) / d1(t => F(p, t), q), val(a)); }
  if (v.impx) return [[1.3, 0.8], [0.7, 1.9]].every(([p, q]) => { const F = (X, Y) => ev(v.impx, { x: X, y: Y }); return close(-d1(t => F(t, q), p) / d1(t => F(p, t), q), ev(a, { x: p, y: q })); });
  if (v.tan) return close(ev(a, { x: v.at }), ev(v.tan, { x: v.at })) && close(d1(t => ev(a, { x: t }), 0), d1(t => ev(v.tan, { x: t }), v.at));
  if (v.crit) { const c = val(a), f = t => ev(v.crit, { x: t }), h = 1e-2; return Math.abs(d1(f, c)) < 1e-4 && (v.max ? f(c) > f(c + h) && f(c) > f(c - h) : f(c) < f(c + h) && f(c) < f(c - h)); }
  if (v.opt) { const [t, n, r] = v.opt; let best = 0; for (let i = 0; i <= 4000; i++) { const X = (i / 4000) * (t === 1 ? 2 * n : 2 * n); best = Math.max(best, t === 1 ? X * (4 * n - 2 * X) : X * (2 * n - X)); } return t === 3 ? r === n : close(best, r); }
  if (v.int) return derOk(v.int, a);
  if (v.fval) return close(v.k + simpson(t => ev(v.fval, { x: t }), 0, v.p), val(a));
  if (v.def) { let s = simpson(t => { const w = ev(v.def, { x: t }); return Number.isFinite(w) ? w : 0; }, v.a, v.b, 20000); if (v.absv) s = Math.abs(s); return close(s * (v.por || 1), ev(a, 0), 1e-3); }
  if (v.tfc) return PX.filter(p => p > 0 && p < 1.7).every(p => close(ev(a, { x: p }), ev(v.tfc[0], { x: ev(v.tfc[1], { x: p }) }) * d1(t => ev(v.tfc[1], { x: t }), p)));
  throw new Error('sin verificación');
};

let bad = 0, total = 0, typed = 0; const fail = (id, why, ex) => { if (bad++ < 25) console.log('✗', id, why, ex && JSON.stringify({ q: ex.q, ans: ex.ans, opts: ex.opts && ex.opts.map(o => o.tex) })); };
for (const t of TPL.filter((_, i) => i % parts === part)) {
  const seen = new Set(), before = bad;
  for (let i = 0; i < N; i++) {
    const ex = make({ only: [t.id], les: [t.les], lvl: t.lvls[i % t.lvls.length], seen, typed: i % 2 ? 'si' : 'no', rand });
    if (!ex) { if (i < MIN) fail(t.id, `se agotó con solo ${i} ejercicios`); else console.log(`· ${t.id}: ${i} ejercicios distintos antes de agotarse`); break; }
    if (seen.has(ex.key)) fail(t.id, 'repetido', ex);
    seen.add(ex.key); total++;
    let ok = false; try { ok = verify(ex); } catch (e) { fail(t.id, 'error ' + e.message, ex); continue; }
    if (!ok) { fail(t.id, 'RESPUESTA INCORRECTA', ex); if (bad - before > 2) break; }
    if (ex.type === 'choice') {
      if (ex.opts.length !== 4 || ex.opts.filter(o => o.ok).length !== 1 || new Set(ex.opts.map(o => o.tex)).size !== 4) fail(t.id, 'opciones', ex);
    } else { typed++; if (!checkNum(ex.ans.replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2'), ex.value)) fail(t.id, 'no acepta su propia respuesta', ex); }
    for (const s of [ex.q, ex.ans, ...(ex.opts || []).map(o => o.tex), ...ex.steps.map(s => s[1])]) {
      if (/undefined|NaN|\[object|null/.test(s)) fail(t.id, 'texto roto: ' + s, ex);
      try { katex.renderToString(s, { throwOnError: true, displayMode: true, strict: 'error' }); } catch (e) { fail(t.id, 'LaTeX: ' + e.message + ' en ' + s); }
    }
    if (/undefined|NaN|\[object/.test(ex.ask + ex.hint)) fail(t.id, 'texto', ex);
  }
}
for (const [s, r] of [['3/2', 1.5], ['-4', -4], ['1,5', 1.5], ['−2', -2], ['.5', 0.5], ['', null], ['a', null], ['1/0', null], ['-3/4', -0.75]]) if (parseNum(s) !== r) fail('parseNum', `${s} → ${parseNum(s)}`);
if (!checkNum('0.33', 1 / 3) || checkNum('0.3', 1 / 3) || checkNum('0.34', 1 / 3)) fail('checkNum', 'redondeo');
if (part === 0) for (let i = 0; i < 1500; i++) {
  const p = pairs(i % 2 ? 'der' : 'int', 5, rand);
  if (new Set(p.map(o => o.a)).size !== 5 || new Set(p.map(o => o.b)).size !== 5) fail('pares', 'repetidos', { q: JSON.stringify(p) });
  for (const o of p) if (!derOk(o.fa, o.fF)) fail('pares', 'incorrecto', { q: o.a, ans: o.b });
  const c = hunt({ unit: ['lim', 'der', 'int'][i % 3], rand });
  if (c.lines.length < 3 || !(c.bad >= 0 && c.bad < c.lines.length)) fail('caza', 'línea', { q: JSON.stringify(c) });
  for (const s of [c.q, ...c.lines.map(l => l[1]), ...p.map(o => o.a), ...p.map(o => o.b), c.fix]) {
    if (/undefined|NaN|\[object|null/.test(s)) fail('modos', 'texto roto: ' + s);
    try { katex.renderToString(s, { throwOnError: true, displayMode: true, strict: 'error' }); } catch (e) { fail('modos', e.message + ' en ' + s); }
  }
}
console.log(`${TPL.length} plantillas · ${total} ejercicios (${typed} de escribir) · ${bad} fallos`);
process.exit(bad ? 1 : 0);
