// Mini álgebra simbólica: construye expresiones, las evalúa y las escribe en LaTeX.
// Todo ejercicio se arma con esto, así la respuesta que se muestra es la misma que se comprueba.

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

export const num = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { t: 'n', n: n / g, d: d / g };
};
export const isNum = e => e && e.t === 'n';
export const val = e => e.n / e.d;
export const toE = e => (typeof e === 'number' ? num(e) : e);

export const v = name => ({ t: 'v', v: name });
export const x = v('x');
export const y = v('y');
export const E = { t: 'c', v: 'e' };
export const PI = { t: 'c', v: 'pi' };
export const INF = { t: 'c', v: 'inf' };
export const NINF = { t: 'c', v: 'ninf' };
export const DNE = { t: 'c', v: 'dne' };

export const add = (...args) => {
  const out = []; let n = 0, d = 1;
  const push = e => {
    e = toE(e);
    if (e.t === '+') e.a.forEach(push);
    else if (isNum(e)) { n = n * e.d + e.n * d; d *= e.d; const g = gcd(n, d); n /= g; d /= g; }
    else out.push(e);
  };
  args.forEach(push);
  if (n !== 0) out.push(num(n, d));
  if (!out.length) return num(0);
  return out.length === 1 ? out[0] : { t: '+', a: out };
};

export const mul = (...args) => {
  const out = []; let n = 1, d = 1;
  const push = e => {
    e = toE(e);
    if (e.t === '*') e.a.forEach(push);
    else if (isNum(e)) { n *= e.n; d *= e.d; const g = gcd(n, d); n /= g; d /= g; }
    else out.push(e);
  };
  args.forEach(push);
  if (n === 0) return num(0);
  if (!out.length) return num(n, d);
  if (n === 1 && d === 1) return out.length === 1 ? out[0] : { t: '*', a: out };
  return { t: '*', a: [num(n, d), ...out] };
};

export const pow = (b, e) => {
  b = toE(b); e = toE(e);
  if (isNum(e)) {
    if (e.n === 0) return num(1);
    if (e.n === 1 && e.d === 1) return b;
    if (isNum(b) && e.d === 1 && Math.abs(e.n) < 12) {
      const k = Math.abs(e.n);
      return e.n > 0 ? num(b.n ** k, b.d ** k) : num(b.d ** k, b.n ** k);
    }
  }
  return { t: '^', b, e };
};
export const neg = e => mul(-1, e);
export const sub = (a, b) => add(a, neg(b));
export const div = (a, b) => { b = toE(b); return isNum(b) ? mul(a, num(b.d, b.n)) : mul(a, pow(b, -1)); };
export const sqrt = e => pow(e, num(1, 2));
export const fn = (f, a) => ({ t: 'f', f, a: toE(a) });
export const sin = a => fn('sin', a), cos = a => fn('cos', a), tan = a => fn('tan', a), sec = a => fn('sec', a),
  ln = a => fn('ln', a), lnabs = a => fn('lnabs', a), exp = a => fn('exp', a),
  atan = a => fn('atan', a), asin = a => fn('asin', a), abs = a => fn('abs', a);

// poly([c, b, a]) = a x² + b x + c   (coeficientes de menor a mayor grado)
export const poly = (cs, u = x) => add(...cs.map((c, i) => (i ? mul(c, pow(u, i)) : toE(c))).reverse());

const F = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: a => 1 / Math.cos(a), ln: Math.log,
  lnabs: a => Math.log(Math.abs(a)), exp: Math.exp, atan: Math.atan, asin: Math.asin, abs: Math.abs,
};
// Raíz de índice impar de un número negativo (Math.pow devolvería NaN).
const oddRoot = (b, e) => (e.n % 2 ? -1 : 1) * Math.pow(-b, e.n / e.d);

export const ev = (e, env) => {
  if (typeof env === 'number') env = { x: env };
  switch (e.t) {
    case 'n': return e.n / e.d;
    case 'v': return env[e.v];
    case 'c': return { e: Math.E, pi: Math.PI, inf: Infinity, ninf: -Infinity, dne: NaN }[e.v];
    case '+': return e.a.reduce((s, k) => s + ev(k, env), 0);
    case '*': return e.a.reduce((s, k) => s * ev(k, env), 1);
    case '^': {
      const b = ev(e.b, env);
      if (b < 0 && isNum(e.e) && e.e.d % 2 === 1 && e.e.d > 1) return oddRoot(b, e.e);
      return Math.pow(b, ev(e.e, env));
    }
    case 'f': return F[e.f](ev(e.a, env));
  }
  throw new Error('nodo desconocido ' + e.t);
};

// ---------- LaTeX ----------
const NAMES = { sin: '\\operatorname{sen}', cos: '\\cos', tan: '\\tan', sec: '\\sec', ln: '\\ln', atan: '\\arctan', asin: '\\operatorname{arcsen}' };
const CONST = { e: 'e', pi: '\\pi', inf: '\\infty', ninf: '-\\infty', dne: '\\text{No existe}' };
const paren = s => `\\left(${s}\\right)`;
const rank = e => {
  if (e.t === 'c') return 1;
  if (e.t === 'v') return 2;
  if (e.t === '^') return e.b.t === 'v' ? 2 : e.b.t === 'f' ? rank(e.b) + 0.1 : isNum(e.b) || e.b.t === 'c' ? 4.5 : 3;
  if (e.t === '+') return 3.5;
  if (e.t === 'f') return e.f === 'exp' ? 4 : e.f.startsWith('ln') ? 5 : 6;
  return 7;
};
const nTex = (n, d) => (d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`);

const prodTex = fs => {
  if (!fs.length) return '1';
  const s = [...fs].sort((a, b) => rank(a) - rank(b));
  if (s.length === 1) return tex(s[0]);
  return s.map(f => (f.t === '+' ? paren(tex(f)) : tex(f))).join('\\,');
};
const simple = fs => fs.every(f => f.t === 'v' || f.t === 'c' || (f.t === '^' && f.b.t === 'v' && isNum(f.e)));

export const tex = e => {
  e = toE(e);
  switch (e.t) {
    case 'n': return nTex(e.n, e.d);
    case 'v': return e.v;
    case 'c': return CONST[e.v];
    case '+': return e.a.map((k, i) => {
      const s = tex(k);
      return i === 0 ? s : s[0] === '-' ? ` - ${s.slice(1).trim()}` : ` + ${s}`;
    }).join('');
    case '*': {
      let n = 1, d = 1; const up = [], dn = [];
      for (const k of e.a) {
        if (isNum(k)) { n *= k.n; d *= k.d; }
        else if (k.t === '^' && isNum(k.e) && k.e.n < 0) dn.push(pow(k.b, num(-k.e.n, k.e.d)));
        else up.push(k);
      }
      const sg = n < 0 ? '-' : ''; n = Math.abs(n);
      const nPre = n === 1 ? '' : `${n}`;
      const dig = s => /^[0-9]/.test(s);
      const join = (p, s) => (p && dig(s) ? `${p}\\cdot ${s}` : p + s);
      const wrap = fs => (fs.length === 1 && fs[0].t === '+' ? paren(tex(fs[0])) : prodTex(fs));
      if (dn.length) {
        const top = up.length ? (n === 1 ? prodTex(up) : join(nPre, wrap(up))) : `${n}`;
        const bot = d === 1 ? prodTex(dn) : join(`${d}`, wrap(dn));
        return `${sg}\\frac{${top}}{${bot}}`;
      }
      if (d === 1) return sg + (n === 1 && !(sg && up.length === 1) ? prodTex(up) : join(nPre, wrap(up)));
      if (simple(up)) return `${sg}\\frac{${join(nPre, prodTex(up))}}{${d}}`;
      return `${sg}\\frac{${n}}{${d}}${wrap(up)}`;
    }
    case '^': {
      const { b, e: p } = e;
      if (isNum(p)) {
        if (p.n < 0) return `\\frac{1}{${tex(pow(b, num(-p.n, p.d)))}}`;
        if (p.d > 1 && p.n === 1) return p.d === 2 ? `\\sqrt{${tex(b)}}` : `\\sqrt[${p.d}]{${tex(b)}}`;
        const ps = p.d === 1 ? `${p.n}` : `${p.n}/${p.d}`;
        if (b.t === 'f' && NAMES[b.f]) return `${NAMES[b.f]}^{${ps}}${paren(tex(b.a))}`;
        if (b.t === 'v' || b.t === 'c') return `${tex(b)}^{${ps}}`;
        return `${paren(tex(b))}^{${ps}}`;
      }
      const bs = b.t === 'v' || b.t === 'c' || (isNum(b) && b.d === 1 && b.n > 0) ? tex(b) : paren(tex(b));
      return `${bs}^{${tex(p)}}`;
    }
    case 'f':
      if (e.f === 'exp') return `e^{${tex(e.a)}}`;
      if (e.f === 'abs') return `\\left|${tex(e.a)}\\right|`;
      if (e.f === 'lnabs') return `\\ln\\left|${tex(e.a)}\\right|`;
      return `${NAMES[e.f]}${paren(tex(e.a))}`;
  }
  return '?';
};

// ---------- Comparación numérica ----------
const PTS = [0.37, 0.83, 1.31, 1.9, 2.63, -0.47, -1.21, 3.7, 5.3].map((p, i) => ({ x: p, y: [1.3, 0.6, 2.2, 0.9, 1.7, 1.1, 0.7, 2.6, 1.9][i] }));
const near = (a, b) => Math.abs(a - b) <= 1e-7 * (1 + Math.abs(a) + Math.abs(b));

// ¿Son la misma expresión? Con upTo = true, "la misma salvo una constante" (integrales indefinidas).
export const same = (a, b, upTo = false) => {
  a = toE(a); b = toE(b);
  if (a.t === 'c' || b.t === 'c') {
    if (a.t === 'c' && b.t === 'c') return a.v === b.v;
  }
  let n = 0, base = null;
  for (const p of PTS) {
    const A = ev(a, p), B = ev(b, p);
    const fa = Number.isFinite(A), fb = Number.isFinite(B);
    if (!fa && !fb) continue;
    if (fa !== fb) return false;
    if (upTo) {
      if (base === null) { base = A - B; n++; continue; }
      if (!near(A - B, base) && !near(A, B + base)) return false;
    } else if (!near(A, B)) return false;
    n++;
  }
  return n > 1 || (n === 1 && !upTo);
};
