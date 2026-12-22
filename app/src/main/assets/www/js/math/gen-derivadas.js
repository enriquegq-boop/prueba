import { x, y, num, add, sub, mul, div, pow, neg, sqrt, sin, cos, tan, sec, ln, exp, atan, poly, tex, E } from './expr.js';

const P = s => `\\left(${s}\\right)`;
const lin = (m, b) => poly([b, m]);
const T = tex;
const F = f => `f(x) = ${T(f)}`;
const c1 = n => (n === 1 ? '' : n === -1 ? '-' : `${n}`);
const sgn = n => (n < 0 ? `- ${-n}` : `+ ${n}`);
const D = 'Deriva la función';

export default [
  // ───────── d1 · Qué es una derivada
  ['der.def.media', 'd1', [1], r => {
    const a = r.nz(-4, 5), b = r.int(-9, 9), p = r.int(-4, 4), q = p + r.int(1, 5), f = poly([0, b, a]);
    const fp = a * p * p + b * p, fq = a * q * q + b * q, m = num(fq - fp, q - p);
    return {
      k: [a, b, p, q], ask: `Razón de cambio promedio entre x = ${p} y x = ${q}`, q: F(f), ans: m,
      bad: [num(fq - fp), num(q - p, fq - fp || 1), num(2 * a * p + b), num(2 * a * q + b), neg(m)],
      hint: 'Es la pendiente de la recta secante: cambio en y entre cambio en x.',
      steps: [['Usa la pendiente de la secante.', `\\frac{f(${q}) - f(${p})}{${q} - ${P(p)}}`], ['Evalúa.', `\\frac{${fq} - ${P(fp)}}{${q - p}} = ${T(m)}`]],
      v: { num: m, eq: k => k * (q - p) - (fq - fp) },
    };
  }],
  ['der.def.limite', 'd1', [1, 2], r => {
    const a = r.nz(-6, 7), n = r.int(2, 4), k = r.nz(-5, 5), res = k * n * a ** (n - 1);
    if (Math.abs(res) > 900) return null;
    const cof = c1(k);
    return {
      k: [a, n, k], ask: 'Este límite es una derivada disfrazada. ¿Cuánto vale?',
      q: `\\lim_{h\\to 0}\\frac{${cof}(${a} + h)^{${n}} - ${k === 1 ? '' : P(k) + '\\cdot'}${P(a)}^{${n}}}{h}`, ans: num(res),
      bad: [num(k * a ** n), num(0), num(k * n * a), num(-res), num(k * a ** (n - 1)), num(res + k)],
      hint: 'Compara con la definición: f′(a) = lím [f(a+h) − f(a)]/h.',
      steps: [['Reconoce la definición de derivada.', `f(x) = ${T(mul(k, pow(x, n)))},\\quad a = ${a}`],
        ['Deriva.', `f'(x) = ${T(mul(k * n, pow(x, n - 1)))}`], ['Evalúa en a.', `f'(${a}) = ${res}`]],
      v: { der: mul(k, pow(x, n)), at: a },
    };
  }],
  ['der.def.velocidad', 'd1', [1, 2], r => {
    const a = r.int(1, 9), b = r.int(-12, 15), c = r.int(0, 20), t = r.int(1, 7), res = 2 * a * t + b;
    return {
      k: [a, b, c, t], ask: `Un objeto se mueve según s(t). ¿Cuál es su velocidad (m/s) en t = ${t} s?`,
      q: `s(t) = ${T(poly([c, b, a])).replace(/x/g, 't')}`, ans: num(res),
      bad: [num(a * t * t + b * t + c), num(2 * a), num(a * t + b), num(2 * a * t), num(-res)],
      hint: 'La velocidad es la derivada de la posición.',
      steps: [['Velocidad = derivada de la posición.', `v(t) = s'(t) = ${T(lin(2 * a, b)).replace(/x/g, 't')}`], [`Evalúa en t = ${t}.`, `v(${t}) = ${res}`]],
      v: { der: poly([c, b, a]), at: t },
    };
  }],

  // ───────── d2 · Regla de la potencia
  ['der.pot.polinomio', 'd2', [1, 2], r => {
    const n = r.int(3, 6), a = r.nz(-7, 8), b = r.nz(-9, 9), c = r.nz(-9, 9), m = r.int(2, n - 1);
    const f = add(mul(a, pow(x, n)), mul(b, pow(x, m)), mul(c, x), r.int(1, 9));
    const d = add(mul(a * n, pow(x, n - 1)), mul(b * m, pow(x, m - 1)), c);
    return {
      k: [n, a, b, c, m], ask: D, q: F(f), ans: d,
      bad: [add(mul(a * n, pow(x, n)), mul(b * m, pow(x, m)), c), add(mul(a, pow(x, n - 1)), mul(b, pow(x, m - 1)), c), add(mul(a * n, pow(x, n - 1)), mul(b * m, pow(x, m - 1)), mul(c, x)), add(mul(a * n, pow(x, n - 1)), mul(-b * m, pow(x, m - 1)), c)],
      hint: 'Baja el exponente multiplicando y réstale uno.',
      steps: [['Regla de la potencia en cada término.', '(x^n)\' = n\\,x^{n-1}'], ['La constante desaparece y el término en x deja solo su coeficiente.', T(d)]],
      v: { der: f },
    };
  }],
  ['der.pot.negativa', 'd2', [2], r => {
    const a = r.nz(-9, 9), n = r.int(1, 6), b = r.nz(-9, 9), f = add(mul(a, pow(x, -n)), mul(b, x)), d = add(mul(-a * n, pow(x, -n - 1)), b);
    return {
      k: [a, n, b], ask: D, q: F(f), ans: d,
      bad: [add(mul(a * n, pow(x, -n - 1)), b), add(mul(-a * n, pow(x, 1 - n)), b), add(mul(-a, pow(x, -n - 1)), b), mul(-a * n, pow(x, -n - 1)), add(mul(num(a, n), pow(x, 1 - n)), b)],
      hint: 'Reescribe 1/xⁿ como x⁻ⁿ.',
      steps: [['Escribe la fracción como potencia negativa.', `${c1(a)}x^{-${n}} ${sgn(b)}x`], ['Deriva: el exponente baja uno, se hace más negativo.', `${-a * n}x^{-${n + 1}} ${sgn(b)}`], ['Regresa a fracción.', T(d)]],
      v: { der: f },
    };
  }],
  ['der.pot.raices', 'd2', [2, 3], r => {
    const a = r.nz(-9, 9), q = r.int(2, 5), p = r.int(1, 7); if (p % q === 0) return null;
    const e = num(p, q), f = mul(a, pow(x, e)), d = mul(num(a * p, q), pow(x, num(p - q, q)));
    return {
      k: [a, p, q], ask: D, q: `f(x) = ${c1(a)}\\sqrt${q > 2 ? `[${q}]` : ''}{x${p > 1 ? `^{${p}}` : ''}}`, ans: d,
      bad: [mul(num(a * p, q), pow(x, num(p + q, q))), mul(num(a * q, p), pow(x, num(p - q, q))), mul(a, pow(x, num(p - q, q))), neg(d), mul(num(a, q), pow(x, num(q - p, q)))],
      hint: 'La raíz es un exponente fraccionario.',
      steps: [['Escribe la raíz como exponente.', `${c1(a)}x^{${p}/${q}}`], ['Regla de la potencia.', `${a}\\cdot\\frac{${p}}{${q}}\\,x^{${p}/${q} - 1}`], ['Simplifica.', T(d)]],
      v: { der: f },
    };
  }],
  ['der.pot.evaluar', 'd2', [1, 2], r => {
    const a = r.nz(-5, 5), b = r.nz(-7, 7), c = r.nz(-9, 9), p = r.nz(-3, 4), f = poly([c, b, 0, a]), res = 3 * a * p * p + b;
    return {
      k: [a, b, c, p], ask: `Calcula f′(${p})`, q: F(f), ans: num(res),
      bad: [num(a * p ** 3 + b * p + c), num(3 * a * p + b), num(3 * a * p * p), num(-res), num(a * p * p + b)],
      hint: 'Primero deriva, al final sustituye.',
      steps: [['Deriva.', `f'(x) = ${T(poly([b, 0, 3 * a]))}`], ['Sustituye.', `f'(${p}) = ${3 * a}\\cdot ${p * p} ${sgn(b)} = ${res}`]],
      v: { der: f, at: p },
    };
  }],

  // ───────── d3 · Producto
  ['der.prod.polinomios', 'd3', [1, 2], r => {
    const a = r.nz(-6, 6), b = r.nz(-9, 9), c = r.nz(-5, 5), d = r.nz(-9, 9), u = lin(a, b), w = poly([d, 0, c]);
    const ans = poly([a * d, 2 * b * c, 3 * a * c]);
    return {
      k: [a, b, c, d], ask: D, q: `f(x) = ${P(T(u))}${P(T(w))}`, ans,
      bad: [mul(2 * a * c, x), poly([a * d, 2 * b * c, a * c]), poly([-a * d, 2 * b * c, 3 * a * c]), poly([a * d, 0, 3 * a * c]), poly([a * d, 2 * b * c, 2 * a * c])],
      hint: '(uv)′ = u′v + uv′. La derivada del producto NO es el producto de las derivadas.',
      steps: [['Identifica u y v, y deriva cada una.', `u' = ${a},\\quad v' = ${T(mul(2 * c, x))}`], ['Aplica u′v + uv′.', `${a}${P(T(w))} + ${P(T(u))}${P(T(mul(2 * c, x)))}`], ['Agrupa términos.', T(ans)]],
      v: { der: mul(u, w) },
    };
  }],
  ['der.prod.exp', 'd3', [1, 2], r => {
    const a = r.nz(-9, 9), n = r.int(1, 7), ans = mul(a, pow(x, n - 1), add(x, n), exp(x));
    return {
      k: [a, n], ask: D, q: F(mul(a, pow(x, n), exp(x))), ans,
      bad: [mul(a * n, pow(x, n - 1), exp(x)), mul(a, pow(x, n - 1), add(x, -n), exp(x)), mul(a, pow(x, n), add(x, n), exp(x)), mul(a, pow(x, n - 1), add(mul(n, x), 1), exp(x))],
      hint: 'eˣ se deriva en sí misma. Usa la regla del producto y factoriza.',
      steps: [['Deriva cada factor.', `u' = ${T(mul(a * n, pow(x, n - 1)))},\\quad v' = e^x`], ['u′v + uv′', `${T(mul(a * n, pow(x, n - 1), exp(x)))} + ${P(T(mul(a, pow(x, n), exp(x))))}`], ['Saca factor común.', T(ans)]],
      v: { der: mul(a, pow(x, n), exp(x)) },
    };
  }],
  ['der.prod.trig', 'd3', [2], r => {
    const a = r.nz(-9, 9), n = r.int(1, 6), s = r.bool(), g = s ? sin(x) : cos(x), dg = s ? cos(x) : neg(sin(x));
    const A = mul(a * n, pow(x, n - 1)), B = mul(a, pow(x, n)), ans = add(mul(A, g), mul(B, dg));
    return {
      k: [a, n, s], ask: D, q: F(mul(a, pow(x, n), g)), ans,
      bad: [mul(A, dg), add(mul(A, g), mul(-1, B, dg)), add(mul(A, dg), mul(B, g)), add(mul(a, pow(x, n - 1), g), mul(B, dg))],
      hint: s ? 'La derivada de seno es coseno.' : 'La derivada de coseno es MENOS seno.',
      steps: [['Deriva cada factor.', `u' = ${T(A)},\\quad v' = ${T(dg)}`], ['Arma u′v + uv′.', T(ans)]],
      v: { der: mul(a, pow(x, n), g) },
    };
  }],
  ['der.prod.log', 'd3', [2, 3], r => {
    const a = r.nz(-9, 9), n = r.int(1, 8), ans = mul(a, pow(x, n - 1), add(mul(n, ln(x)), 1));
    return {
      k: [a, n], ask: D, q: F(mul(a, pow(x, n), ln(x))), ans,
      bad: [mul(a * n, pow(x, n - 2)), mul(a, pow(x, n - 1), add(ln(x), 1)), mul(a, ln(x)), mul(a, pow(x, n - 1), add(mul(n, ln(x)), -1)), mul(a * n, pow(x, n - 1), ln(x)), mul(a, pow(x, n), add(mul(n, ln(x)), 1))],
      hint: '(ln x)′ = 1/x, y esa x se cancela con una de xⁿ.',
      steps: [['Deriva cada factor.', `u' = ${T(mul(a * n, pow(x, n - 1)))},\\quad v' = \\frac1x`], ['u′v + uv′ (la x se simplifica).', `${T(mul(a * n, pow(x, n - 1), ln(x)))} ${a < 0 ? '-' : '+'} ${T(mul(Math.abs(a), pow(x, n - 1)))}`], ['Factoriza.', T(ans)]],
      v: { der: mul(a, pow(x, n), ln(x)) },
    };
  }],

  // ───────── d4 · Cociente
  ['der.coc.lineal', 'd4', [1, 2], r => {
    const a = r.nz(-7, 7), b = r.nz(-9, 9), c = r.nz(-5, 5), d = r.nz(-9, 9), W = a * d - b * c; if (!W) return null;
    const den = pow(lin(c, d), 2);
    return {
      k: [a, b, c, d], ask: D, q: F(div(lin(a, b), lin(c, d))), ans: div(W, den),
      bad: [div(-W, den), div(a * d + b * c, den), num(a, c), div(W, lin(c, d)), div(a * c, den)],
      hint: '(u/v)′ = (u′v − uv′)/v². El orden de la resta importa.',
      steps: [['Aplica la regla del cociente.', `\\frac{${P(a)}${P(T(lin(c, d)))} - ${P(T(lin(a, b)))}${P(c)}}{${T(den)}}`], ['Los términos con x se cancelan arriba.', T(div(W, den))]],
      v: { der: div(lin(a, b), lin(c, d)) },
    };
  }],
  ['der.coc.cuadratica', 'd4', [2, 3], r => {
    const a = r.nz(-9, 9), k = r.nz(-6, 6), den = pow(add(x, a), 2), ans = div(poly([0, 2 * k * a, k]), den);
    return {
      k: [a, k], ask: D, q: F(div(mul(k, pow(x, 2)), add(x, a))), ans,
      bad: [div(poly([0, 2 * k * a, 3 * k]), den), mul(2 * k, x), div(poly([0, -2 * k * a, -k]), den), div(poly([0, 2 * k * a, k]), add(x, a)), div(poly([0, 2 * k * a, 2 * k]), den)],
      hint: 'u′v − uv′, todo sobre v².',
      steps: [['Aplica la regla.', `\\frac{${P(T(mul(2 * k, x)))}${P(T(add(x, a)))} - ${P(T(mul(k, pow(x, 2))))}(1)}{${T(den)}}`], ['Desarrolla y junta términos.', T(ans)]],
      v: { der: div(mul(k, pow(x, 2)), add(x, a)) },
    };
  }],
  ['der.coc.racional', 'd4', [3], r => {
    const a = r.nz(-6, 6), b = r.nz(-8, 8), c = r.nz(-9, 9), v0 = poly([c, 0, 1]), den = pow(v0, 2), ans = div(poly([a * c, -2 * b, -a]), den);
    return {
      k: [a, b, c], ask: D, q: F(div(lin(a, b), v0)), ans,
      bad: [div(poly([a * c, 2 * b, 3 * a]), den), div(poly([-a * c, 2 * b, a]), den), div(num(a), mul(2, x)), div(poly([a * c, -2 * b, a]), den)],
      hint: 'Cuidado al distribuir el signo menos en el segundo término.',
      steps: [['Aplica la regla.', `\\frac{${P(a)}${P(T(v0))} - ${P(T(lin(a, b)))}(2x)}{${T(den)}}`], ['Distribuye con cuidado el signo menos.', T(ans)]],
      v: { der: div(lin(a, b), v0) },
    };
  }],
  ['der.coc.trascendente', 'd4', [2, 3], r => {
    const n = r.int(1, 7), a = r.nz(-9, 9), t = r.idx(2), den = pow(x, n + 1);
    const g = t ? ln(x) : exp(x), top = t ? sub(1, mul(n, ln(x))) : mul(add(x, -n), exp(x));
    const ans = div(mul(a, top), den);
    return {
      k: [n, a, t], ask: D, q: F(div(mul(a, g), pow(x, n))), ans,
      bad: [div(mul(a, t ? add(1, mul(n, ln(x))) : mul(add(x, n), exp(x))), den), div(mul(a, t ? num(1) : exp(x)), mul(n, pow(x, t ? n : n - 1))), div(mul(-a, top), den), div(mul(a, top), pow(x, 2 * n))].filter(Boolean),
      hint: 'Después de aplicar la regla, simplifica una potencia de x.',
      steps: [['Aplica la regla del cociente.', t ? `\\frac{${c1(a)}\\frac1x\\cdot x^{${n}} - ${P(T(mul(a, ln(x))))}${P(T(mul(n, pow(x, n - 1))))}}{x^{${2 * n}}}` : `\\frac{${T(mul(a, exp(x)))}\\,x^{${n}} - ${P(T(mul(a, exp(x))))}${P(T(mul(n, pow(x, n - 1))))}}{x^{${2 * n}}}`], ['Simplifica las potencias de x.', T(ans)]],
      v: { der: div(mul(a, g), pow(x, n)) },
    };
  }],

  // ───────── d5 · Cadena
  ['der.cad.lineal', 'd5', [1], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), n = r.int(3, 9); if (Math.abs(a) === 1) return null;
    const u = lin(a, b), ans = mul(n * a, pow(u, n - 1));
    return {
      k: [a, b, n], ask: D, q: F(pow(u, n)), ans,
      bad: [mul(n, pow(u, n - 1)), mul(n * a, pow(u, n)), mul(a, pow(u, n - 1)), mul(n * a, x, pow(u, n - 1)), mul(-n * a, pow(u, n - 1))],
      hint: 'Deriva por fuera, deja igual lo de adentro, y multiplica por la derivada de adentro.',
      steps: [['Por fuera: regla de la potencia.', `${n}${P(T(u))}^{${n - 1}}`], ['Por dentro: multiplica por la derivada interna.', `\\cdot ${P(a)}`], ['Resultado.', T(ans)]],
      v: { der: pow(u, n) },
    };
  }],
  ['der.cad.cuadratica', 'd5', [1, 2], r => {
    const a = r.nz(-6, 6), b = r.nz(-9, 9), n = r.int(3, 9), u = poly([b, 0, a]), ans = mul(2 * a * n, x, pow(u, n - 1));
    return {
      k: [a, b, n], ask: D, q: F(pow(u, n)), ans,
      bad: [mul(n, pow(u, n - 1)), mul(2 * a * n, x, pow(u, n)), mul(2 * a, x, pow(u, n - 1)), mul(a * n, x, pow(u, n - 1)), pow(mul(2 * a, x), n - 1)],
      hint: 'No olvides multiplicar por la derivada de lo de adentro.',
      steps: [['Derivada de afuera.', `${n}${P(T(u))}^{${n - 1}}`], ['Derivada de adentro.', T(mul(2 * a, x))], ['Multiplica.', T(ans)]],
      v: { der: pow(u, n) },
    };
  }],
  ['der.cad.raiz', 'd5', [2], r => {
    const a = r.int(1, 12), b = r.nz(-9, 15), u = poly([b, 0, a]), ans = div(mul(a, x), sqrt(u));
    return {
      k: [a, b], ask: D, q: F(sqrt(u)), ans,
      bad: [div(1, mul(2, sqrt(u))), div(mul(2 * a, x), sqrt(u)), div(mul(a, x), mul(2, sqrt(u))), mul(a, x, sqrt(u)), sqrt(mul(2 * a, x))],
      hint: '(√u)′ = u′/(2√u).',
      steps: [['Fórmula de la raíz.', "\\left(\\sqrt u\\right)' = \\frac{u'}{2\\sqrt u}"], ['Con u′ = ' + 2 * a + 'x.', `\\frac{${2 * a}x}{2${T(sqrt(u))}}`], ['Simplifica el 2.', T(ans)]],
      v: { der: sqrt(u), dom: b < 0 ? Math.sqrt(-b / a) : null },
    };
  }],
  ['der.cad.trinomio', 'd5', [2, 3], r => {
    const a = r.nz(-4, 4), b = r.nz(-7, 7), c = r.nz(-9, 9), n = r.int(2, 8), u = poly([c, b, a]), du = lin(2 * a, b), ans = mul(n, du, pow(u, n - 1));
    if (b % 2 === 0 && n === 2) return null;
    return {
      k: [a, b, c, n], ask: D, q: F(pow(u, n)), ans,
      bad: [mul(n, pow(u, n - 1)), mul(n, du, pow(u, n)), mul(du, pow(u, n - 1)), pow(du, n - 1), mul(n, mul(2 * a, x), pow(u, n - 1))],
      hint: 'La derivada interna es un binomio: enciérralo en paréntesis.',
      steps: [['Afuera.', `${n}${P(T(u))}^{${n - 1}}`.replace('^{1}', '')], ['Adentro.', T(du)], ['Multiplica.', T(ans)]],
      v: { der: pow(u, n) },
    };
  }],
  ['der.cad.reciproco', 'd5', [3], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), n = r.int(1, 6), k = r.nz(-6, 6), u = lin(a, b), ans = mul(-k * n * a, pow(u, -n - 1));
    return {
      k: [a, b, n, k], ask: D, q: F(mul(k, pow(u, -n))), ans,
      bad: [mul(k * n * a, pow(u, -n - 1)), mul(-k * n, pow(u, -n - 1)), mul(-k * n * a, pow(u, 1 - n)), mul(-k * a, pow(u, -n - 2)), mul(num(k, 1), pow(mul(n * a, u), -1))],
      hint: 'Sube el denominador con exponente negativo.',
      steps: [['Exponente negativo.', `${c1(k)}${P(T(u))}^{-${n}}`], ['Cadena.', `${-k * n}${P(T(u))}^{-${n + 1}}\\cdot ${P(a)}`], ['Vuelve a fracción.', T(ans)]],
      v: { der: mul(k, pow(u, -n)) },
    };
  }],

  // ───────── d6 · Trigonométricas
  ['der.trig.suma', 'd6', [1, 2], r => {
    const a = r.nz(-7, 7), b = r.int(1, 7), c = r.nz(-7, 7), d = r.int(1, 7), f = add(mul(a, sin(mul(b, x))), mul(c, cos(mul(d, x))));
    const mk = (p, q) => add(mul(p, cos(mul(b, x))), mul(q, sin(mul(d, x))));
    return {
      k: [a, b, c, d], ask: D, q: F(f), ans: mk(a * b, -c * d),
      bad: [mk(a * b, c * d), mk(-a * b, -c * d), mk(a, -c), mk(-a * b, c * d), mk(a, c)],
      hint: '(sen u)′ = cos u · u′   y   (cos u)′ = −sen u · u′.',
      steps: [['Seno pasa a coseno; coseno pasa a menos seno.', "(\\operatorname{sen} u)' = u'\\cos u,\\quad (\\cos u)' = -u'\\operatorname{sen} u"], ['Multiplica por cada derivada interna.', T(mk(a * b, -c * d))]],
      v: { der: f },
    };
  }],
  ['der.trig.tan', 'd6', [1, 2], r => {
    const a = r.nz(-9, 9), b = r.int(1, 9), f = mul(a, tan(mul(b, x))), ans = mul(a * b, pow(sec(mul(b, x)), 2));
    return {
      k: [a, b], ask: D, q: F(f), ans,
      bad: [mul(a, pow(sec(mul(b, x)), 2)), mul(a * b, sec(mul(b, x)), tan(mul(b, x))), neg(ans), mul(a * b, sec(mul(b, x))), mul(a * b, pow(tan(mul(b, x)), 2))],
      hint: '(tan u)′ = sec² u · u′.',
      steps: [['Regla de la tangente.', "(\\tan u)' = u'\\sec^2 u"], [`Aquí u′ = ${b}.`, T(ans)]],
      v: { der: f },
    };
  }],
  ['der.trig.potencia', 'd6', [2, 3], r => {
    const a = r.int(1, 6), n = r.int(2, 6), s = r.bool(), u = mul(a, x), S = sin(u), C = cos(u);
    const ans = s ? mul(n * a, pow(S, n - 1), C) : mul(-n * a, pow(C, n - 1), S);
    return {
      k: [a, n, s], ask: D, q: F(pow(s ? S : C, n)), ans,
      bad: [neg(ans), s ? mul(n, pow(S, n - 1), C) : mul(-n, pow(C, n - 1), S), mul(n * a, pow(s ? C : S, n - 1)), s ? mul(n * a, pow(S, n - 1)) : mul(n * a, pow(C, n - 1)), s ? mul(n * a, pow(S, n), C) : mul(-n * a, pow(C, n), S)],
      hint: 'Son tres capas: la potencia, la función trigonométrica y lo de adentro.',
      steps: [['Capa 1: la potencia.', `${n}\\,${T(pow(s ? S : C, n - 1))}`], ['Capa 2: la función trigonométrica.', T(s ? C : neg(S))], [`Capa 3: lo de adentro da ${a}. Multiplica todo.`, T(ans)]],
      v: { der: pow(s ? S : C, n) },
    };
  }],
  ['der.trig.cuadratica', 'd6', [2], r => {
    const a = r.nz(-7, 7), b = r.nz(-9, 9), s = r.bool(), u = poly([b, 0, a]), ans = s ? mul(2 * a, x, cos(u)) : mul(-2 * a, x, sin(u));
    return {
      k: [a, b, s], ask: D, q: F(s ? sin(u) : cos(u)), ans,
      bad: [neg(ans), s ? cos(u) : neg(sin(u)), s ? cos(mul(2 * a, x)) : neg(sin(mul(2 * a, x))), mul(2 * a, x, s ? sin(u) : cos(u)), mul(a, x, s ? cos(u) : neg(sin(u)))],
      hint: 'El argumento no cambia; solo aparece multiplicando su derivada.',
      steps: [['Deriva la función de afuera sin tocar el argumento.', T(s ? cos(u) : neg(sin(u)))], ['Multiplica por la derivada de adentro.', `\\cdot ${P(T(mul(2 * a, x)))}`], ['Resultado.', T(ans)]],
      v: { der: s ? sin(u) : cos(u) },
    };
  }],
  ['der.trig.arctan', 'd6', [3], r => {
    const a = r.int(2, 12), k = r.nz(-6, 6), ans = div(k * a, add(mul(a * a, pow(x, 2)), 1));
    return {
      k: [a, k], ask: D, q: F(mul(k, atan(mul(a, x)))), ans,
      bad: [div(k, add(mul(a * a, pow(x, 2)), 1)), div(k * a, add(mul(a, pow(x, 2)), 1)), neg(ans), div(k * a, add(mul(-a * a, pow(x, 2)), 1)), mul(k * a, pow(sec(mul(a, x)), 2))],
      hint: '(arctan u)′ = u′/(1 + u²).',
      steps: [['Regla del arcotangente.', "(\\arctan u)' = \\frac{u'}{1+u^2}"], [`Con u = ${a}x; no olvides elevar el ${a} al cuadrado.`, T(ans)]],
      v: { der: mul(k, atan(mul(a, x))) },
    };
  }],

  // ───────── d7 · Exponenciales y logaritmos
  ['der.exp.lineal', 'd7', [1], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.int(-9, 9), u = lin(b, c), ans = mul(a * b, exp(u)); if (Math.abs(b) === 1) return null;
    return {
      k: [a, b, c], ask: D, q: F(mul(a, exp(u))), ans,
      bad: [mul(a, exp(u)), mul(a, u, exp(u)), mul(-a * b, exp(u)), mul(a * b, exp(num(b))), mul(a + b || 11, exp(u))],
      hint: 'eᵘ queda igual y se multiplica por u′.',
      steps: [['Regla de la exponencial.', "(e^u)' = u'\\,e^u"], [`u′ = ${b}.`, T(ans)]],
      v: { der: mul(a, exp(u)) },
    };
  }],
  ['der.exp.cuadratica', 'd7', [2], r => {
    const a = r.nz(-6, 6), b = r.int(-9, 9), k = r.pick([1, 1, 2, 3, -1, -2]), u = poly([0, b, a]), du = lin(2 * a, b), ans = mul(k, du, exp(u));
    return {
      k: [a, b, k], ask: D, q: F(mul(k, exp(u))), ans,
      bad: [mul(k, exp(u)), mul(k, exp(du)), mul(k, u, exp(u)), mul(-k, du, exp(u)), mul(k, lin(a, b), exp(u))],
      hint: 'Multiplica por la derivada del exponente completo.',
      steps: [['Deriva el exponente.', `u' = ${T(du)}`], ['Multiplica por la misma exponencial.', T(ans)]],
      v: { der: mul(k, exp(u)) },
    };
  }],
  ['der.log.cuadratica', 'd7', [1, 2], r => {
    const a = r.int(1, 9), b = r.int(1, 12), k = r.nz(-5, 5), u = poly([b, 0, a]), ans = div(mul(2 * a * k, x), u);
    return {
      k: [a, b, k], ask: D, q: F(mul(k, ln(u))), ans,
      bad: [div(k, u), div(k, mul(2 * a, x)), div(mul(a * k, x), u), mul(2 * a * k, x, ln(u)), neg(ans)],
      hint: '(ln u)′ = u′/u.',
      steps: [['Regla del logaritmo.', "(\\ln u)' = \\frac{u'}{u}"], [`u′ = ${2 * a}x.`, T(ans)]],
      v: { der: mul(k, ln(u)) },
    };
  }],
  ['der.exp.base', 'd7', [2], r => {
    const a = r.int(2, 12), k = r.nz(-7, 7), ans = mul(k, pow(num(a), x), ln(num(a)));
    const f = `${k === 1 ? '' : k === -1 ? '-' : k + '\\cdot '}${a}^{x}`;
    return {
      k: [a, k], ask: D, q: `f(x) = ${f}`, ans,
      bad: [mul(k, x, pow(num(a), add(x, -1))), mul(k, pow(num(a), x)), div(mul(k, pow(num(a), x)), ln(num(a))), mul(k, pow(num(a), x), ln(x)), neg(ans)],
      hint: 'La variable está en el exponente: NO es la regla de la potencia.',
      steps: [['Base constante, exponente variable.', "(a^x)' = a^x\\ln a"], ['Aplica.', T(ans)]],
      v: { der: mul(k, pow(num(a), x)) },
    };
  }],
  ['der.exp.seno', 'd7', [3], r => {
    const a = r.nz(-5, 5), b = r.int(1, 6), s = r.bool(), e = exp(mul(a, x)), S = sin(mul(b, x)), C = cos(mul(b, x));
    const mk = (p, q) => mul(e, add(mul(p, S), mul(q, C))), ans = s ? mk(a, b) : mk(-b, a);
    return {
      k: [a, b, s], ask: D, q: F(mul(e, s ? S : C)), ans,
      bad: [s ? mk(a, -b) : mk(b, a), s ? mk(b, a) : mk(a, b), mul(a * b, e, s ? C : S), s ? mk(1, b) : mk(-b, 1), s ? mk(-a, b) : mk(-b, -a)],
      hint: 'Producto y cadena al mismo tiempo.',
      steps: [['Regla del producto: cada factor lleva su cadena.', s ? `${T(mul(a, e))}\\cdot ${T(S)} + ${T(e)}\\cdot ${T(mul(b, C))}` : `${T(mul(a, e))}\\cdot ${T(C)} + ${T(e)}\\cdot ${P(T(mul(-b, S)))}`], ['Saca la exponencial como factor común.', T(ans)]],
      v: { der: mul(e, s ? S : C) },
    };
  }],

  // ───────── d8 · Implícita
  ['der.imp.elipse', 'd8', [1, 2], r => {
    const p = r.nz(-6, 6), q = r.nz(-6, 6), a = r.int(1, 7), b = r.int(1, 7), c = a * p * p + b * q * q, m = num(-a * p, b * q);
    return {
      k: [p, q, a, b], ask: `Halla dy/dx en el punto (${p}, ${q})`, q: `${T(mul(a, pow(x, 2)))} + ${T(mul(b, pow(y, 2)))} = ${c}`, ans: m,
      bad: [neg(m), num(-b * q, a * p), num(a * p, 1), num(-a, b), num(b * q, a * p)],
      hint: 'Al derivar y² aparece 2y·y′.',
      steps: [['Deriva ambos lados respecto a x.', `${2 * a}x + ${2 * b}y\\,y' = 0`], ['Despeja y′.', `y' = -\\frac{${c1(a)}x}{${c1(b)}y}`], ['Sustituye el punto.', T(m)]],
      v: { imp: add(mul(a, pow(x, 2)), mul(b, pow(y, 2))), p: [p, q] },
    };
  }],
  ['der.imp.mixta', 'd8', [2, 3], r => {
    const p = r.nz(-5, 5), q = r.nz(-5, 5), a = r.nz(-5, 5), b = r.nz(-4, 4), top = 2 * p + a * q, bot = a * p + 2 * b * q;
    if (!top || !bot) return null;
    const f = add(pow(x, 2), mul(a, x, y), mul(b, pow(y, 2))), c = p * p + a * p * q + b * q * q, m = num(-top, bot);
    return {
      k: [p, q, a, b], ask: `Halla dy/dx en el punto (${p}, ${q})`, q: `${T(f)} = ${c}`, ans: m,
      bad: [neg(m), num(bot, top), num(-2 * p, 2 * b * q), num(-bot, top), num(-2 * p, bot)],
      hint: 'El término xy es un producto: (xy)′ = y + x·y′.',
      steps: [['Deriva todo. El término xy lleva regla del producto.', `2x ${a < 0 ? '-' : '+'} ${c1(Math.abs(a))}(y + x y') ${b < 0 ? '-' : '+'} ${2 * Math.abs(b)}y\\,y' = 0`], ['Junta los y′ y despeja.', `y' = -\\frac{2x ${a < 0 ? '-' : '+'} ${c1(Math.abs(a))}y}{${c1(a)}x ${b < 0 ? '-' : '+'} ${2 * Math.abs(b)}y}`], ['Sustituye el punto.', `-\\frac{${top}}{${bot}} = ${T(m)}`]],
      v: { imp: f, p: [p, q] },
    };
  }],
  ['der.imp.general', 'd8', [2], r => {
    const n = r.int(2, 6), m = r.int(2, 6), a = r.nz(-6, 6), b = r.nz(-6, 6), c = r.int(1, 30);
    const ans = div(mul(-a * n, pow(x, n - 1)), mul(b * m, pow(y, m - 1)));
    return {
      k: [n, m, a, b, c], ask: 'Halla dy/dx', q: `${T(mul(a, pow(x, n)))} ${b < 0 ? '-' : '+'} ${T(mul(Math.abs(b), pow(y, m)))} = ${c}`, ans,
      bad: [neg(ans), div(mul(-b * m, pow(y, m - 1)), mul(a * n, pow(x, n - 1))), mul(-a * n, pow(x, n - 1)), div(sub(c, mul(a * n, pow(x, n - 1))), mul(b * m, pow(y, m - 1))), div(mul(-a, pow(x, n - 1)), mul(b, pow(y, m - 1)))],
      hint: 'La constante de la derecha se deriva en cero.',
      steps: [['Deriva ambos lados.', `${T(mul(a * n, pow(x, n - 1)))} ${b < 0 ? '-' : '+'} ${T(mul(Math.abs(b) * m, pow(y, m - 1)))}\\,y' = 0`], ['Despeja y′.', T(ans)]],
      v: { impx: add(mul(a, pow(x, n)), mul(b, pow(y, m))) },
    };
  }],

  // ───────── d9 · Aplicaciones
  ['der.apl.tangente', 'd9', [1, 2], r => {
    const a = r.nz(-5, 5), b = r.int(-7, 7), c = r.int(-9, 9), p = r.nz(-4, 4), m = 2 * a * p + b, yy = a * p * p + b * p + c, n = yy - m * p;
    const Y = (m2, n2) => lin(m2, n2);
    return {
      k: [a, b, c, p], ask: `Recta tangente a f en x = ${p}`, q: F(poly([c, b, a])), ans: Y(m, n), pre: 'y = ',
      bad: [Y(m, yy), Y(m, -n), Y(yy, m), Y(-m, yy + m * p), Y(2 * a, yy - 2 * a * p), Y(m, n + 1)],
      hint: 'Necesitas la pendiente f′(a) y el punto (a, f(a)).',
      steps: [['Pendiente.', `f'(x) = ${T(lin(2 * a, b))} \\Rightarrow m = ${m}`], ['Punto de tangencia.', `f(${p}) = ${yy}`], ['Ecuación punto-pendiente.', `y - ${P(yy)} = ${m}${P('x - ' + P(p))} \\Rightarrow y = ${T(Y(m, n))}`]],
      v: { tan: poly([c, b, a]), at: p },
    };
  }],
  ['der.apl.vertice', 'd9', [1], r => {
    const a = r.nz(-6, 6), b = r.nz(-15, 15), c = r.int(-9, 9), m = num(-b, 2 * a), mx = a < 0;
    return {
      k: [a, b, c], ask: `¿En qué x tiene f su ${mx ? 'máximo' : 'mínimo'}?`, q: F(poly([c, b, a])), ans: m,
      bad: [neg(m), num(-b, a), num(b, a), num(-2 * a, b), num(c)],
      hint: 'En un máximo o mínimo la pendiente es cero.',
      steps: [['Iguala la derivada a cero.', `${T(lin(2 * a, b))} = 0`], ['Despeja x.', `x = ${T(m)}`], [`f″ = ${2 * a} ${mx ? '< 0: es máximo' : '> 0: es mínimo'}.`, `f''(x) = ${2 * a}`]],
      v: { crit: poly([c, b, a]), max: mx },
    };
  }],
  ['der.apl.cubica', 'd9', [2, 3], r => {
    const a = r.pick([1, 2, 3, -1, -2, -3]), p = r.int(-6, 5), q = p + r.int(1, 7), c = r.int(-9, 9), mx = r.bool();
    // f' = 6a'(x-p)(x-q) con a' entero
    const f = poly([c, 6 * a * p * q, -3 * a * (p + q), 2 * a]), ans = (a > 0) === mx ? p : q;
    return {
      k: [a, p, q, c, mx], ask: `¿En qué x hay un ${mx ? 'máximo' : 'mínimo'} local?`, q: F(f), ans: num(ans),
      bad: [num(ans === p ? q : p), num(p + q, 2), num(-ans), num(0), num(p * q), num(-(p + q))],
      hint: 'Encuentra los puntos críticos y mira el signo de la segunda derivada.',
      steps: [['Deriva e iguala a cero.', `${T(poly([6 * a * p * q, -6 * a * (p + q), 6 * a]))} = 0`], ['Factoriza.', `${6 * a}${P('x - ' + P(p))}${P('x - ' + P(q))} = 0`], [`Segunda derivada en x = ${ans}: ${mx ? 'negativa, es máximo' : 'positiva, es mínimo'}.`, `f''(${ans}) = ${12 * a * ans - 6 * a * (p + q)}`]],
      v: { crit: f, max: mx },
    };
  }],
  ['der.apl.optimizar', 'd9', [2, 3], r => {
    const t = r.idx(4), n = r.int(3, 40);
    const [ask, q, ans, bad, steps] = [
      () => { const Q = 4 * n; return [`Tienes ${Q} m de cerca para un terreno rectangular. ¿Cuál es el área máxima (m²)?`, `2x + 2y = ${Q}`, n * n, [Q * Q, 2 * n * n, n * n - n, Q * n], [['Área en función de x.', `A(x) = x(${2 * n} - x)`], ['Deriva e iguala a cero.', `${2 * n} - 2x = 0 \\Rightarrow x = ${n}`], ['Es un cuadrado.', `A = ${n}^2 = ${n * n}`]]]; },
      () => { const Q = 4 * n; return [`Con ${Q} m de cerca haces un corral pegado a un muro (el muro no lleva cerca). ¿Área máxima (m²)?`, `2x + y = ${Q}`, 2 * n * n, [n * n, 4 * n * n, Q * n + n, n * n * 3], [['Área con la restricción.', `A(x) = x(${Q} - 2x)`], ['Deriva e iguala a cero.', `${Q} - 4x = 0 \\Rightarrow x = ${n}`], ['El lado paralelo al muro mide el doble.', `A = ${n}\\cdot ${2 * n} = ${2 * n * n}`]]]; },
      () => { const Q = 2 * n; return [`Dos números positivos suman ${Q}. ¿Cuál es el mayor producto posible?`, `x + y = ${Q}`, n * n, [Q * n, n * n - 1, 2 * Q, n * n + n], [['Producto en una variable.', `P(x) = x(${Q} - x)`], ['Deriva e iguala a cero.', `${Q} - 2x = 0 \\Rightarrow x = ${n}`], ['Los dos números son iguales.', `P = ${n * n}`]]]; },
      () => { const c = r.int(2, 30); return [`El costo de producir x piezas es C(x). ¿Con cuántas piezas es mínimo?`, `C(x) = ${T(poly([n * n * 2 + c, -2 * n, 1]))}`, n, [2 * n, n * n + c, n - 1, c, n + 2], [['Deriva el costo.', `C'(x) = 2x - ${2 * n}`], ['Iguala a cero.', `x = ${n}`], ['La segunda derivada es positiva: es mínimo.', "C''(x) = 2 > 0"]]]; },
    ][t]();
    return { k: [t, n, q], ask, q, ans: num(ans), bad: bad.map(b => num(b)), hint: 'Escribe lo que quieres optimizar con una sola variable, deriva e iguala a cero.', steps, v: { opt: [t, n, ans] } };
  }],
  ['der.apl.segunda', 'd9', [1, 2], r => {
    const a = r.nz(-5, 5), b = r.nz(-6, 6), c = r.nz(-9, 9), p = r.nz(-4, 4), f = poly([0, c, b, a]), res = 6 * a * p + 2 * b;
    return {
      k: [a, b, c, p], ask: `Calcula la segunda derivada f″(${p})`, q: F(f), ans: num(res),
      bad: [num(3 * a * p * p + 2 * b * p + c), num(6 * a * p), num(6 * a), num(-res), num(6 * a * p + b)],
      hint: 'Deriva dos veces seguidas.',
      steps: [['Primera derivada.', `f'(x) = ${T(poly([c, 2 * b, 3 * a]))}`], ['Segunda derivada.', `f''(x) = ${T(poly([2 * b, 6 * a]))}`], ['Evalúa.', `f''(${p}) = ${res}`]],
      v: { der2: f, at: p },
    };
  }],
];
