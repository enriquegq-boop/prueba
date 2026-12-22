// Motor de ejercicios: elige plantilla, evita repeticiones y arma opciones con UNA sola correcta.
import { ev, same, tex, isNum, val, num, add, mul, neg, toE } from './expr.js';
import LIM from './gen-limites.js';
import DER from './gen-derivadas.js';
import INT from './gen-integrales.js';

export const TPL = [...LIM, ...DER, ...INT].map(([id, les, lvls, gen]) => ({ id, les, lvls, gen }));
export const byId = Object.fromEntries(TPL.map(t => [t.id, t]));

export const hash = s => {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};

// w ensancha los rangos: cuando un tema se agota, aparecen números nuevos en vez de repetir.
export const rng = (w = 1, rand = Math.random) => {
  const int = (a, b) => {
    const m = (w - 1) * Math.max(3, (b - a) / 2);
    const lo = a < 0 ? Math.round(a - m) : a, hi = Math.round(b + m);
    return lo + Math.floor(rand() * (hi - lo + 1));
  };
  return {
    int, idx: n => Math.floor(rand() * n), bool: () => rand() < 0.5, pick: a => a[Math.floor(rand() * a.length)],
    nz: (a, b) => { let n; do n = int(a, b); while (n === 0); return n; },
  };
};

const shuffle = (a, rand) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const finite = e => e.t === 'c' || [0.37, 0.83, 1.31, 1.9, -0.47].some(p => Number.isFinite(ev(e, { x: p, y: 1.3 })));

const build = (t, g, rand, wantTyped) => {
  const upTo = !!g.C, wrap = e => (g.pre || '') + tex(e) + (upTo ? ' + C' : '');
  const ans = toE(g.ans);
  const typed = wantTyped && isNum(ans) && !g.choice && !g.pre;
  const o = { id: t.id, les: t.les, key: hash(t.id + JSON.stringify(g.k)), ask: g.ask || 'Calcula el límite', q: g.q, hint: g.hint, steps: g.steps, ans: wrap(ans), v: g.v, e: ans, C: upTo };
  if (typed) return { ...o, type: 'num', value: val(ans) };
  const opts = [ans];
  const push = e => { e = toE(e); if (opts.length < 4 && finite(e) && !opts.some(p => same(p, e, upTo) || wrap(p) === wrap(e))) opts.push(e); };
  shuffle([...g.bad], rand).forEach(push);
  for (let i = 1; opts.length < 4 && i < 12; i++) {
    if (isNum(ans)) push(num(ans.n + (i % 2 ? i : -i) * (ans.d > 3 ? 1 : ans.d), ans.d));
    else { push(mul(i + 1, ans)); push(mul(num(1, i + 1), ans)); push(neg(ans)); }
  }
  if (opts.length < 4) return null;
  return { ...o, type: 'choice', opts: shuffle(opts.map((e, i) => ({ tex: wrap(e), ok: i === 0 })), rand) };
};

/**
 * Crea un ejercicio nuevo.
 * les: lista de lecciones permitidas · lvl: 1-3 · seen: Set de claves ya usadas · typed: 'no' | 'mix' | 'si'
 */
export const make = ({ les, lvl = 2, seen = new Set(), typed = 'mix', only = null, avoid = null, rand = Math.random }) => {
  let pool = TPL.filter(t => (only ? only.includes(t.id) : les.includes(t.les)));
  const fit = pool.filter(t => t.lvls.includes(lvl) || (lvl === 2 && t.lvls.includes(1)));
  if (fit.length) pool = fit;
  if (avoid && pool.length > 1) pool = pool.filter(t => t.id !== avoid);
  for (let i = 0; i < 600; i++) {
    const t = pool[Math.floor(rand() * pool.length)];
    const base = lvl === 1 ? 1 : lvl === 2 ? 1 : 1.15;
    const g = t.gen(rng(base + Math.floor(i / 40) * 0.35, rand));
    if (!g) continue;
    const key = hash(t.id + JSON.stringify(g.k));
    if (seen.has(key)) continue;
    const ex = build(t, g, rand, typed === 'si' || (typed === 'mix' && rand() < 0.5));
    if (ex) return ex;
  }
  return null;
};

// Acepta 3/2, 1.5, 1,5, −4…  Devuelve null si no se entiende.
export const parseNum = s => {
  s = String(s).trim().replace(/[−–]/g, '-').replace(/,/g, '.').replace(/\s/g, '');
  const m = /^(-?\d*\.?\d+|-?\d+\.)(?:\/(-?\d*\.?\d+))?$/.exec(s);
  if (!m) return null;
  const n = parseFloat(m[1]), d = m[2] === undefined ? 1 : parseFloat(m[2]);
  return d === 0 ? null : n / d;
};
export const checkNum = (s, value) => {
  const n = parseNum(s);
  if (n === null) return false;
  if (Math.abs(n - value) < 1e-9 * (1 + Math.abs(value))) return true;
  const dec = /[.,](\d+)$/.exec(String(s).trim()); // decimal redondeado: exige al menos 2 cifras
  return !!dec && dec[1].length >= 2 && Math.abs(n - value) <= 0.5 * 10 ** -dec[1].length + 1e-9;
};
