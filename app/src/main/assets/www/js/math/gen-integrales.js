import { x, num, add, sub, mul, div, pow, neg, sqrt, sin, cos, tan, sec, ln, lnabs, exp, atan, asin, poly, tex, ev, val, PI, E } from './expr.js';

const P = s => `\\left(${s}\\right)`;
const lin = (m, b) => poly([b, m]);
const T = tex;
const c1 = n => (n === 1 ? '' : n === -1 ? '-' : `${n}`);
const sgn = n => (n < 0 ? `- ${-n}` : `+ ${n}`);
const I = (f, a, b) => `\\int${a !== undefined ? `_{${a}}^{${b}}` : ''} ${f.t === '+' ? P(T(f)) : T(f)}\\,dx`;
const It = (s, a, b) => `\\int${a !== undefined ? `_{${a}}^{${b}}` : ''} ${s}\\,dx`;
const A = 'Resuelve la integral';
// integral indefinida: se compara "salvo constante" y se muestra + C
const ind = o => ({ ask: A, C: true, ...o });
const Pol = (cs, t) => cs.reduce((s, c, i) => s + (c * t ** (i + 1)) / (i + 1), 0); // ∫₀ᵗ

export default [
  // ───────── i1 · Potencias
  ['int.pot.polinomio', 'i1', [1, 2], r => {
    const n = r.int(2, 6), a = r.nz(-6, 6), b = r.nz(-7, 7), c = r.nz(-9, 9);
    const f = add(mul(a * (n + 1), pow(x, n)), mul(2 * b, x), c), F = add(mul(a, pow(x, n + 1)), mul(b, pow(x, 2)), mul(c, x));
    return ind({
      k: [n, a, b, c], q: I(f), ans: F,
      bad: [add(mul(a * (n + 1) * n, pow(x, n - 1)), 2 * b), add(mul(a * (n + 1), pow(x, n + 1)), mul(2 * b, pow(x, 2)), mul(c, x)), add(mul(a, pow(x, n + 1)), mul(b, pow(x, 2)), c), add(mul(a, pow(x, n + 1)), mul(-b, pow(x, 2)), mul(c, x)), add(mul(a, pow(x, n)), mul(b, x), mul(c, x))],
      hint: 'Sube el exponente uno y divide entre el nuevo exponente.',
      steps: [['Regla de la potencia.', '\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C'], ['Término a término.', `\\frac{${a * (n + 1)}x^{${n + 1}}}{${n + 1}} ${b < 0 ? '-' : '+'} \\frac{${2 * Math.abs(b)}x^2}{2} ${sgn(c)}x`], ['Simplifica y agrega la constante.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.pot.fraccion', 'i1', [1, 2], r => {
    const n = r.int(1, 8), a = r.nz(-9, 9), b = r.nz(-9, 9); if (a % (n + 1) === 0 && n > 1) return null;
    const f = add(mul(a, pow(x, n)), b), F = add(mul(num(a, n + 1), pow(x, n + 1)), mul(b, x));
    return ind({
      k: [n, a, b], q: I(f), ans: F,
      bad: [mul(a * n, pow(x, n - 1)), add(mul(a, pow(x, n + 1)), mul(b, x)), add(mul(num(a, n), pow(x, n)), mul(b, x)), add(mul(a * (n + 1), pow(x, n + 1)), mul(b, x)), add(mul(num(-a, n + 1), pow(x, n + 1)), mul(b, x))],
      hint: 'La constante b se integra como b·x.',
      steps: [['Sube el exponente y divide.', `\\frac{${a}x^{${n + 1}}}{${n + 1}}`], ['La constante gana una x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.pot.negativa', 'i1', [2, 3], r => {
    const n = r.int(2, 8), a = r.nz(-9, 9), f = mul(a, pow(x, -n)), F = mul(num(-a, n - 1), pow(x, 1 - n));
    return ind({
      k: [n, a], q: I(f), ans: F,
      bad: [neg(F), mul(num(-a, n + 1), pow(x, -n - 1)), mul(-a * n, pow(x, -n - 1)), mul(-a, pow(x, 1 - n)), mul(a, lnabs(pow(x, n)))],
      hint: 'Escribe 1/xⁿ como x⁻ⁿ. Sumar uno a −n lo acerca a cero.',
      steps: [['Exponente negativo.', It(`${c1(a)}x^{-${n}}`)], ['Suma uno al exponente y divide.', `\\frac{${a}x^{-${n - 1}}}{-${n - 1}}`], ['Ordena.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.pot.raiz', 'i1', [2, 3], r => {
    const q = r.int(2, 4), p = r.int(1, 7), a = r.nz(-9, 9); if (p % q === 0) return null;
    const f = mul(a, pow(x, num(p, q))), F = mul(num(a * q, p + q), pow(x, num(p + q, q)));
    return ind({
      k: [q, p, a], q: It(`${c1(a)}\\sqrt${q > 2 ? `[${q}]` : ''}{x${p > 1 ? `^{${p}}` : ''}}`), ans: F,
      bad: [mul(num(a * (p + q), q), pow(x, num(p + q, q))), mul(num(a * p, q), pow(x, num(p - q, q))), mul(a, pow(x, num(p + q, q))), neg(F), mul(num(a * q, p), pow(x, num(p + q, q)))],
      hint: 'Dividir entre una fracción es multiplicar por su recíproco.',
      steps: [['Escribe la raíz como exponente.', It(`${c1(a)}x^{${p}/${q}}`)], ['Suma uno: ' + `${p}/${q} + 1 = ${p + q}/${q}.`, `${a}\\cdot\\frac{${q}}{${p + q}}x^{${p + q}/${q}}`], ['Resultado.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.pot.condicion', 'i1', [2, 3], r => {
    const a = r.nz(-4, 4), b = r.nz(-6, 6), k = r.int(-9, 9), p = r.nz(-3, 4), f = lin(2 * a, b), res = a * p * p + b * p + k;
    return {
      k: [a, b, k, p], ask: `Si F(0) = ${k}, calcula F(${p})`, q: `F'(x) = ${T(f)}`, ans: num(res),
      bad: [num(res - k), num(2 * a * p + b), num(2 * a * p + b + k), num(res + k), num(-res)],
      hint: 'Integra y usa F(0) para encontrar la constante C.',
      steps: [['Integra.', `F(x) = ${T(poly([0, b, a]))} + C`], [`Usa F(0) = ${k}.`, `C = ${k}`], ['Evalúa.', `F(${p}) = ${a * p * p} ${sgn(b * p)} ${sgn(k)} = ${res}`]],
      v: { fval: f, k, p },
    };
  }],

  // ───────── i2 · Inmediatas
  ['int.inm.trig', 'i2', [1, 2], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), f = add(mul(a, sin(x)), mul(b, cos(x))), F = add(mul(-a, cos(x)), mul(b, sin(x)));
    return ind({
      k: [a, b], q: I(f), ans: F,
      bad: [add(mul(a, cos(x)), mul(b, sin(x))), add(mul(a, cos(x)), mul(-b, sin(x))), add(mul(-a, cos(x)), mul(-b, sin(x))), add(mul(-a, sin(x)), mul(b, cos(x)))],
      hint: 'Al integrar, es el seno el que trae el signo menos.',
      steps: [['Integrales básicas.', '\\int\\operatorname{sen}x\\,dx = -\\cos x,\\quad \\int\\cos x\\,dx = \\operatorname{sen}x'], ['Aplica a cada término.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.inm.expln', 'i2', [1, 2], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), f = add(mul(a, exp(x)), div(b, x)), F = add(mul(a, exp(x)), mul(b, lnabs(x)));
    return ind({
      k: [a, b], q: I(f), ans: F,
      bad: [add(mul(a, exp(x)), mul(-b, pow(x, -2))), add(mul(a, x, exp(x)), mul(b, lnabs(x))), add(mul(a, exp(x)), mul(-b, lnabs(x))), add(mul(a, exp(x)), b), add(mul(-a, exp(x)), mul(b, lnabs(x)))],
      hint: '1/x es la única potencia que no sigue la regla: su integral es ln|x|.',
      steps: [['Integrales básicas.', '\\int e^x\\,dx = e^x,\\quad \\int\\frac1x\\,dx = \\ln|x|'], ['Aplica.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.inm.escala', 'i2', [1, 2], r => {
    const a = r.nz(-9, 9), k = r.int(2, 12), t = r.idx(3), u = mul(k, x), g = [exp, sin, cos][t], G = [exp(u), neg(cos(u)), sin(u)][t];
    const f = mul(a, g(u)), F = mul(num(a, k), G);
    return ind({
      k: [a, k, t], q: I(f), ans: F,
      bad: [mul(a * k, G), mul(a, G), neg(F), mul(num(-a * k), G), mul(num(a, k + 1), G)],
      hint: 'Al derivar aparecía el coeficiente multiplicando; al integrar aparece dividiendo.',
      steps: [['Integra como siempre, sin tocar el argumento.', T(G)], [`Divide entre ${k} para compensar la cadena.`, `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.inm.especiales', 'i2', [2, 3], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), t = r.idx(3);
    const g = [pow(sec(x), 2), pow(add(pow(x, 2), 1), -1), pow(sub(1, pow(x, 2)), num(-1, 2))][t], G = [tan(x), atan(x), asin(x)][t];
    const f = add(mul(a, g), mul(b, x)), F = add(mul(a, G), mul(num(b, 2), pow(x, 2)));
    const alt = [atan(x), lnabs(add(pow(x, 2), 1)), atan(x)][t];
    return ind({
      k: [a, b, t], q: It(`\\left(${T(f)}\\right)`), ans: F,
      bad: [add(mul(-a, G), mul(num(b, 2), pow(x, 2))), add(mul(a, alt), mul(num(b, 2), pow(x, 2))), add(mul(a, G), b), add(mul(a, G), mul(b, pow(x, 2))), add(mul(a, [sec(x), tan(x), sin(x)][t]), mul(num(b, 2), pow(x, 2)))],
      hint: ['¿Qué función tiene por derivada sec²x?', '¿Qué función tiene por derivada 1/(1+x²)?', '¿Qué función tiene por derivada 1/√(1−x²)?'][t],
      steps: [['Reconoce la derivada conocida.', ["(\\tan x)' = \\sec^2 x", "(\\arctan x)' = \\frac{1}{1+x^2}", "(\\operatorname{arcsen} x)' = \\frac{1}{\\sqrt{1-x^2}}"][t]], ['Integra término a término.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],

  // ───────── i3 · Sustitución
  ['int.sus.lineal', 'i3', [1, 2], r => {
    const a = r.nz(-7, 7), b = r.nz(-9, 9), n = r.int(2, 9); if (Math.abs(a) === 1) return null;
    const u = lin(a, b), F = mul(num(1, a * (n + 1)), pow(u, n + 1));
    return ind({
      k: [a, b, n], q: It(`${P(T(u))}^{${n}}`), ans: F,
      bad: [mul(num(1, n + 1), pow(u, n + 1)), mul(num(a, n + 1), pow(u, n + 1)), mul(n * a, pow(u, n - 1)), mul(num(1, a), pow(u, n + 1)), neg(F)],
      hint: `u = ${T(u)}, entonces du = ${a} dx.`,
      steps: [['Cambio de variable.', `u = ${T(u)},\\quad dx = \\frac{du}{${a}}`], ['Integra en u.', `\\frac{1}{${a}}\\int u^{${n}}\\,du = \\frac{1}{${a}}\\cdot\\frac{u^{${n + 1}}}{${n + 1}}`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: pow(u, n) },
    });
  }],
  ['int.sus.cuadratica', 'i3', [1, 2], r => {
    const a = r.nz(-5, 5), b = r.nz(-9, 9), n = r.int(2, 8), k = r.pick([1, 2, 3, 4, 5, 6]), u = poly([b, 0, a]), f = mul(k, x, pow(u, n)), F = mul(num(k, 2 * a * (n + 1)), pow(u, n + 1));
    return ind({
      k: [a, b, n, k], q: I(f), ans: F,
      bad: [mul(num(k, n + 1), pow(u, n + 1)), mul(num(k, 2 * (n + 1)), pow(x, 2), pow(u, n + 1)), mul(num(k, 2 * a), pow(u, n + 1)), neg(F), mul(num(2 * a * k, n + 1), pow(u, n + 1))],
      hint: 'Afuera hay una x: es (casi) la derivada de lo que está en el paréntesis.',
      steps: [['Elige u = lo de adentro.', `u = ${T(u)},\\quad du = ${2 * a}x\\,dx`], ['Cambia todo a u.', `${T(num(k, 2 * a))}\\int u^{${n}}\\,du`], ['Integra y regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.sus.log', 'i3', [2], r => {
    const a = r.int(1, 7), b = r.int(1, 12), k = r.nz(-9, 9), u = poly([b, 0, a]), f = div(mul(k, x), u), F = mul(num(k, 2 * a), ln(u));
    return ind({
      k: [a, b, k], q: I(f), ans: F,
      bad: [mul(k, ln(u)), mul(num(k, 2), pow(x, 2), ln(u)), mul(num(-k, 2 * a), pow(u, -2)), neg(F), mul(2 * a * k, ln(u)), mul(num(k, 2 * a), atan(x))],
      hint: 'Si arriba está la derivada de abajo, el resultado es un logaritmo.',
      steps: [['El numerador es casi la derivada del denominador.', `u = ${T(u)},\\quad du = ${2 * a}x\\,dx`], ['Queda 1/u.', `${T(num(k, 2 * a))}\\int\\frac{du}{u}`], ['Integra (el argumento siempre es positivo).', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.sus.exp', 'i3', [1, 2], r => {
    const a = r.nz(-6, 6), n = r.int(2, 4), k = r.nz(-9, 9), u = mul(a, pow(x, n)), f = mul(k, pow(x, n - 1), exp(u)), F = mul(num(k, a * n), exp(u));
    return ind({
      k: [a, n, k], q: I(f), ans: F,
      bad: [mul(k, exp(u)), mul(k * a * n, exp(u)), mul(num(k, n), pow(x, n), exp(u)), neg(F), mul(num(k, a), exp(u))],
      hint: 'Toma u = el exponente.',
      steps: [['u es el exponente.', `u = ${T(u)},\\quad du = ${T(mul(a * n, pow(x, n - 1)))}\\,dx`], ['Sustituye.', `${T(num(k, a * n))}\\int e^u\\,du`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.sus.trig', 'i3', [2, 3], r => {
    const n = r.int(2, 9), k = r.nz(-9, 9), s = r.bool(), S = sin(x), C = cos(x), f = mul(k, pow(s ? S : C, n), s ? C : S), F = mul(num(s ? k : -k, n + 1), pow(s ? S : C, n + 1));
    return ind({
      k: [n, k, s], q: I(f), ans: F,
      bad: [neg(F), mul(num(k, n + 1), pow(s ? C : S, n + 1)), mul(k * n, pow(s ? S : C, n - 1)), mul(num(k, n), pow(s ? S : C, n)), mul(num(k, 2), pow(s ? S : C, n + 1), pow(s ? C : S, 2))],
      hint: s ? 'u = sen x, du = cos x dx.' : 'u = cos x, du = −sen x dx.',
      steps: [['Elige u.', s ? 'u = \\operatorname{sen}x,\\quad du = \\cos x\\,dx' : 'u = \\cos x,\\quad du = -\\operatorname{sen}x\\,dx'], ['Integra la potencia.', `${s ? k : -k}\\int u^{${n}}\\,du = ${T(num(s ? k : -k, n + 1))}u^{${n + 1}}`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.sus.lnpot', 'i3', [2, 3], r => {
    const n = r.int(1, 9), k = r.nz(-9, 9), f = div(mul(k, pow(ln(x), n)), x), F = mul(num(k, n + 1), pow(ln(x), n + 1));
    return ind({
      k: [n, k], q: I(f), ans: F,
      bad: [mul(k, pow(ln(x), n + 1)), mul(num(k, n + 1), div(pow(ln(x), n + 1), x)), neg(F), mul(num(k, n + 1), pow(ln(x), n + 1), ln(x)), mul(k * n, pow(ln(x), n - 1 || 2))],
      hint: 'La derivada de ln x es 1/x, ¡y está ahí!',
      steps: [['Elige u.', 'u = \\ln x,\\quad du = \\frac{1}{x}\\,dx'], ['Integra.', `${c1(k)}\\int u^{${n}}\\,du`.replace('^{1}', '')], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.sus.raiz', 'i3', [2, 3], r => {
    const a = r.int(1, 6), b = r.int(1, 15), k = r.nz(-9, 9), u = poly([b, 0, a]), f = div(mul(k, x), sqrt(u)), F = mul(num(k, a), sqrt(u));
    return ind({
      k: [a, b, k], q: I(f), ans: F,
      bad: [mul(num(k, 2 * a), sqrt(u)), mul(num(2 * k, a), sqrt(u)), neg(F), mul(num(k, a), ln(u)), mul(num(k, 3 * a), pow(u, num(3, 2)))],
      hint: '1/√u es u^(−1/2): al integrarla queda 2√u.',
      steps: [['Elige u.', `u = ${T(u)},\\quad du = ${2 * a}x\\,dx`], ['Integra la potencia −1/2.', `${T(num(k, 2 * a))}\\int u^{-1/2}\\,du = ${T(num(k, 2 * a))}\\cdot 2\\sqrt u`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],

  // ───────── i4 · Por partes
  ['int.par.exp', 'i4', [1, 2], r => {
    const a = r.nz(-6, 6), k = r.nz(-9, 9), e = exp(mul(a, x)), f = mul(k, x, e), F = mul(num(k, a * a), e, lin(a, -1));
    return ind({
      k: [a, k], q: I(f), ans: F,
      bad: [mul(num(k, a * a), e, lin(a, 1)), mul(num(k, 2), pow(x, 2), e), mul(num(k, a), x, e), mul(k, e, lin(a, -1)), neg(F)],
      hint: 'u = x (se simplifica al derivar), dv = la exponencial.',
      steps: [['Elige u y dv.', `u = x,\\quad dv = ${T(e)}\\,dx`], ['Fórmula: uv − ∫v du.', `${T(num(1, a))}x\\,${T(e)} - \\int ${T(mul(num(1, a), e))}\\,dx`], ['Integra lo que falta y factoriza.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.par.trig', 'i4', [2], r => {
    const a = r.int(1, 7), k = r.nz(-9, 9), s = r.bool(), u = mul(a, x), S = sin(u), C = cos(u), f = mul(k, x, s ? S : C);
    const F = s ? add(mul(num(-k, a), x, C), mul(num(k, a * a), S)) : add(mul(num(k, a), x, S), mul(num(k, a * a), C));
    return ind({
      k: [a, k, s], q: I(f), ans: F,
      bad: [s ? add(mul(num(-k, a), x, C), mul(num(-k, a * a), S)) : add(mul(num(k, a), x, S), mul(num(-k, a * a), C)), neg(F), mul(num(s ? -k : k, 2 * a), pow(x, 2), s ? C : S), s ? add(mul(num(k, a), x, C), mul(num(k, a * a), S)) : add(mul(num(-k, a), x, S), mul(num(k, a * a), C)), mul(num(s ? -k : k, a), x, s ? C : S)],
      hint: 'u = x, dv = la función trigonométrica.',
      steps: [['Elige u y dv.', `u = ${T(mul(k, x))},\\quad dv = ${T(s ? S : C)}\\,dx`], ['Encuentra v.', `v = ${T(s ? mul(num(-1, a), C) : mul(num(1, a), S))}`], ['uv − ∫v du.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.par.log', 'i4', [2], r => {
    const n = r.int(0, 8), k = r.nz(-7, 7), f = mul(k, pow(x, n), ln(x)), F = add(mul(num(k, n + 1), pow(x, n + 1), ln(x)), mul(num(-k, (n + 1) ** 2), pow(x, n + 1)));
    return ind({
      k: [n, k], q: I(f), ans: F,
      bad: [add(mul(num(k, n + 1), pow(x, n + 1), ln(x)), mul(num(k, (n + 1) ** 2), pow(x, n + 1))), mul(num(k, n + 1), pow(x, n + 1), ln(x)), mul(num(k, n + 1), pow(x, n)), add(mul(num(k, n + 1), pow(x, n + 1), ln(x)), mul(num(-k, n + 2), pow(x, n + 2))), neg(F)],
      hint: 'ILATE: el logaritmo siempre va como u.',
      steps: [['El logaritmo es u.', `u = \\ln x,\\quad dv = ${T(mul(k, pow(x, n)))}\\,dx`], ['v y du.', `v = ${T(mul(num(k, n + 1), pow(x, n + 1)))},\\quad du = \\frac{dx}{x}`], ['uv − ∫v du.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.par.doble', 'i4', [3], r => {
    const a = r.pick([1, 2, 3, -1, -2]), k = r.nz(-6, 6), e = exp(mul(a, x)), f = mul(k * a * a * a, pow(x, 2), e), F = mul(k, e, poly([2, -2 * a, a * a]));
    return ind({
      k: [a, k], q: I(f), ans: F,
      bad: [mul(k, e, poly([-2, 2 * a, a * a])), mul(k, e, poly([2, 2 * a, a * a])), mul(num(k * a * a * a, 3), pow(x, 3), e), mul(k, e, poly([0, -2 * a, a * a])), neg(F)],
      hint: 'Aplica por partes dos veces: x² → 2x → 2.',
      steps: [['Método tabular: deriva x² hasta cero.', 'x^2 \\to 2x \\to 2 \\to 0'], ['Integra la exponencial cada vez y alterna signos + − +.', `\\frac{x^2}{${a}} - \\frac{2x}{${a * a}} + \\frac{2}{${a ** 3}}`], ['Multiplica y ordena.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.par.binomio', 'i4', [2, 3], r => {
    const m = r.nz(-6, 6), b = r.nz(-9, 9), s = r.bool(), f = mul(lin(m, b), s ? exp(x) : cos(x));
    const F = s ? mul(lin(m, b - m), exp(x)) : add(mul(lin(m, b), sin(x)), mul(m, cos(x)));
    return ind({
      k: [m, b, s], q: I(f), ans: F,
      bad: s ? [mul(lin(m, b + m), exp(x)), mul(lin(m, b), exp(x)), mul(add(mul(num(m, 2), pow(x, 2)), mul(b, x)), exp(x)), mul(lin(-m, b - m), exp(x))] : [add(mul(lin(m, b), sin(x)), mul(-m, cos(x))), mul(lin(m, b), sin(x)), add(mul(-1, lin(m, b), sin(x)), mul(m, cos(x))), add(mul(lin(m, b), sin(x)), mul(m, sin(x)))],
      hint: `u = ${T(lin(m, b))}, así du es solo una constante.`,
      steps: [['Elige u y dv.', `u = ${T(lin(m, b))},\\quad dv = ${s ? 'e^x' : '\\cos x'}\\,dx`], ['uv − ∫v du.', s ? `${P(T(lin(m, b)))}e^x - \\int ${m}e^x\\,dx` : `${P(T(lin(m, b)))}\\operatorname{sen}x - \\int ${m}\\operatorname{sen}x\\,dx`], ['Resultado.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],

  // ───────── i5 · Definida
  ['int.def.polinomio', 'i5', [1, 2], r => {
    const a = r.nz(-4, 5), b = r.nz(-5, 5), c = r.int(-6, 6), p = r.int(-3, 2), q = p + r.int(1, 4), cs = [c, 2 * b, 3 * a], res = Math.round(Pol(cs, q) - Pol(cs, p)), Fq = Math.round(Pol(cs, q)), Fp = Math.round(Pol(cs, p));
    return {
      k: [a, b, c, p, q], ask: 'Calcula la integral definida', q: I(poly(cs), p, q), ans: num(res),
      bad: [num(Fq + Fp), num(-res), num(Fq), num(ev(poly(cs), q) - ev(poly(cs), p)), num(res + c + 1)],
      hint: 'Encuentra F y calcula F(b) − F(a).',
      steps: [['Encuentra una antiderivada.', `F(x) = ${T(poly([0, c, b, a]))}`], ['Evalúa en los extremos.', `F(${q}) = ${Fq},\\quad F(${p}) = ${Fp}`], ['Resta: arriba menos abajo.', `${Fq} - ${P(Fp)} = ${res}`]],
      v: { def: poly(cs), a: p, b: q },
    };
  }],
  ['int.def.trig', 'i5', [2], r => {
    const a = r.int(1, 12), k = r.nz(-12, 12), s = r.bool(), top = s ? (a === 1 ? '\\pi' : `\\pi/${a}`) : `\\pi/${2 * a}`, res = num(s ? 2 * k : k, a);
    const f = mul(k, s ? sin(mul(a, x)) : cos(mul(a, x)));
    return {
      k: [a, k, s], ask: 'Calcula la integral definida', q: I(f, 0, top), ans: res,
      bad: [num(0), num(k * a), neg(res), num(s ? k : 2 * k, a), num(2 * k), num(s ? 2 * k * a : k * a)],
      hint: s ? 'cos(π) = −1 y cos(0) = 1.' : 'sen(π/2) = 1 y sen(0) = 0.',
      steps: [['Antiderivada.', `F(x) = ${T(s ? mul(num(-k, a), cos(mul(a, x))) : mul(num(k, a), sin(mul(a, x))))}`], ['Evalúa en los extremos.', s ? `${T(num(-k, a))}\\left(\\cos\\pi - \\cos 0\\right) = ${T(num(-k, a))}(-2)` : `${T(num(k, a))}\\left(\\operatorname{sen}\\tfrac{\\pi}{2} - 0\\right)`], ['Resultado.', T(res)]],
      v: { def: f, a: 0, b: s ? Math.PI / a : Math.PI / (2 * a) },
    };
  }],
  ['int.def.log', 'i5', [2], r => {
    const k = r.nz(-9, 9), n = r.int(1, 6), t = r.bool(), m = r.int(2, 12);
    const f = t ? div(k, x) : mul(k, exp(x)), res = t ? k * n : k * (m - 1);
    return {
      k: [k, t ? n : m, t], ask: 'Calcula la integral definida', q: t ? I(f, 1, n === 1 ? 'e' : `e^{${n}}`) : I(f, 0, `\\ln ${m}`), ans: num(res),
      bad: t ? [num(k), num(k * n * n + 1), num(-res), num(k * (n - 1)), num(k * (n + 1))] : [num(k * m), num(k * (m + 1)), num(-res), num(k), num(m)],
      hint: t ? 'ln(eⁿ) = n y ln(1) = 0.' : 'e elevado a ln m es m, y e⁰ = 1.',
      steps: [['Antiderivada.', t ? `${c1(k)}\\ln|x|` : `${c1(k)}e^x`], ['Evalúa.', t ? `${k}\\left(${n} - 0\\right)` : `${k}\\left(${m} - 1\\right)`], ['Resultado.', `${res}`]],
      v: { def: f, a: t ? 1 : 0, b: t ? Math.exp(n) : Math.log(m) },
    };
  }],
  ['int.def.propiedades', 'i5', [1, 2], r => {
    const a = r.int(-3, 3), b = a + r.int(1, 5), c = b + r.int(1, 5), m = r.nz(-12, 12), n = r.nz(-12, 12), k = r.nz(-5, 5), res = k * (m + n);
    return {
      k: [a, b, c, m, n, k], ask: `Calcula ∫ de ${a} a ${c}, con el factor ${k}`,
      q: `\\int_{${a}}^{${b}}\\! f = ${m},\\quad \\int_{${b}}^{${c}}\\! f = ${n}\\\\[8pt] \\int_{${a}}^{${c}} ${k === 1 ? '' : k === -1 ? '-' : k}f(x)\\,dx = \\;?`, ans: num(res),
      bad: [num(m + n), num(k * (m - n)), num(m * n), num(k * m), num(-res), num(m + n + k)],
      hint: 'Las áreas de intervalos vecinos se suman y las constantes salen.',
      steps: [['Une los intervalos.', `\\int_{${a}}^{${c}} f = ${m} ${sgn(n)} = ${m + n}`], ['La constante sale de la integral.', `${k}\\cdot ${P(m + n)} = ${res}`]],
      v: { num: num(res), eq: v => v - k * (m + n) },
    };
  }],
  ['int.def.tfc', 'i5', [3], r => {
    const n = r.int(2, 6), a = r.int(0, 9), t = r.idx(3), k = r.int(1, 5), g = [cos, sin, exp][t], u = pow(x, n), ans = mul(n * k, pow(x, n - 1), g(u));
    const body = T(mul(k, g(x))).replace(/x/g, 't').replace(/e\^\{t\}/, 'e^{t}');
    return {
      k: [n, a, t, k], ask: 'Usa el teorema fundamental del cálculo', q: `\\frac{d}{dx}\\int_{${a}}^{x^{${n}}} ${body}\\,dt`, ans,
      bad: [mul(k, g(u)), mul(k, g(x)), neg(ans), mul(n * k, pow(x, n - 1), g(x)), mul(k, pow(x, n), g(u)), mul(k, sub(g(u), g(num(a))))],
      hint: 'Sustituye el límite superior y multiplica por su derivada.',
      steps: [['Teorema fundamental con cadena.', '\\frac{d}{dx}\\int_a^{u(x)} f(t)\\,dt = f(u)\\cdot u\''], ['Aquí u es el límite superior.', `u = x^{${n}},\\quad u' = ${T(mul(n, pow(x, n - 1)))}`], ['Resultado.', T(ans)]],
      v: { tfc: [mul(k, g(x)), u] },
    };
  }],

  // ───────── i6 · Áreas
  ['int.area.parabolaRecta', 'i6', [2, 3], r => {
    const p = r.int(-5, 3), q = p + r.int(1, 6), a = r.pick([1, 1, 2, 3, -1, -2]), m = r.int(-5, 5), n = r.int(-6, 6), d = q - p;
    const g = poly([n + a * p * q, m - a * (p + q), a]), res = num(Math.abs(a) * d ** 3, 6);
    return {
      k: [p, q, a, m, n], ask: 'Área encerrada entre las dos curvas', q: `y = ${T(g)}\\\\[4pt] y = ${T(lin(m, n))}`, ans: res,
      bad: [num(Math.abs(a) * d ** 3, 3), num(Math.abs(a) * d * d, 2), neg(res), num(d ** 3), num(Math.abs(a) * d ** 3, 12)],
      hint: 'Primero encuentra dónde se cruzan; esos son los límites.',
      steps: [['Iguala las curvas para hallar los cortes.', `x = ${p},\\quad x = ${q}`], ['Integra la de arriba menos la de abajo.', `\\int_{${p}}^{${q}} ${P(T(a > 0 ? sub(lin(m, n), g) : sub(g, lin(m, n))).length < 60 ? T(poly(a > 0 ? [-a * p * q, a * (p + q), -a] : [a * p * q, -a * (p + q), a])) : '\\cdots')}\\,dx`], ['Resultado (truco: |a|·d³/6 con d la distancia entre cortes).', T(res)]],
      v: { def: poly([-a * p * q, a * (p + q), -a]), a: p, b: q, absv: true },
    };
  }],
  ['int.area.bajoParabola', 'i6', [1, 2], r => {
    const p = r.int(-6, 4), q = p + r.int(1, 7), a = r.int(1, 5), d = q - p, f = poly([-a * p * q, a * (p + q), -a]), res = num(a * d ** 3, 6);
    return {
      k: [p, q, a], ask: 'Área entre la parábola y el eje x', q: `y = ${T(f)}`, ans: res,
      bad: [num(a * d ** 3, 3), num(a * d ** 2, 2), neg(res), num(a * d ** 3), num(a * d ** 3, 2)],
      hint: 'Los límites son los ceros de la función.',
      steps: [['Busca los ceros.', `${-a}${P('x - ' + P(p))}${P('x - ' + P(q))} = 0`], ['Integra entre ellos.', `\\int_{${p}}^{${q}} ${P(T(f))}\\,dx`], ['Resultado.', T(res)]],
      v: { def: f, a: p, b: q },
    };
  }],
  ['int.area.potencias', 'i6', [2], r => {
    const m = r.int(1, 5), n = m + r.int(1, 5), k = r.int(1, 12), res = num(k * (n - m), (m + 1) * (n + 1));
    return {
      k: [m, n, k], ask: 'Área encerrada para x entre 0 y 1', q: `y = ${T(mul(k, pow(x, m)))}\\\\[4pt] y = ${T(mul(k, pow(x, n)))}`, ans: res,
      bad: [num(k * (n + m + 2), (m + 1) * (n + 1)), neg(res), num(k, n - m + 1), num(k * (n - m)), num(k * (n - m), m * n), num(k, (m + 1) * (n + 1))],
      hint: 'Entre 0 y 1, la potencia más pequeña queda arriba.',
      steps: [['Entre 0 y 1 la potencia menor va arriba.', `x^{${m}} \\ge x^{${n}}`], ['Integra la diferencia.', `${k === 1 ? '' : k}\\left(\\frac{1}{${m + 1}} - \\frac{1}{${n + 1}}\\right)`], ['Resultado.', T(res)]],
      v: { def: sub(mul(k, pow(x, m)), mul(k, pow(x, n))), a: 0, b: 1 },
    };
  }],
  ['int.area.promedio', 'i6', [2, 3], r => {
    const a = r.nz(-4, 4), b = r.nz(-6, 6), c = r.int(-6, 6), p = r.int(-3, 2), q = p + r.int(1, 5), cs = [c, 2 * b, 3 * a], tot = Math.round(Pol(cs, q) - Pol(cs, p)), res = num(tot, q - p);
    return {
      k: [a, b, c, p, q], ask: `Valor promedio de f en [${p}, ${q}]`, q: `f(x) = ${T(poly(cs))}`, ans: res,
      bad: [num(tot), num(ev(poly(cs), p) + ev(poly(cs), q), 2), neg(res), num(tot, 2), num(tot, q + p || 3)],
      hint: 'Promedio = integral dividida entre el largo del intervalo.',
      steps: [['Fórmula del valor medio.', `\\bar f = \\frac{1}{${q} - ${P(p)}}\\int_{${p}}^{${q}} f(x)\\,dx`], ['Calcula la integral.', `${tot}`], [`Divide entre ${q - p}.`, T(res)]],
      v: { def: poly(cs), a: p, b: q, por: 1 / (q - p) },
    };
  }],

  // ───────── i7 · Trigonométricas
  ['int.tri.cuadrados', 'i7', [1, 2], r => {
    const a = r.int(1, 9), k = r.int(1, 6), s = r.bool(), u = mul(a, x), f = mul(4 * a * k, pow(s ? sin(u) : cos(u), 2)), mk = (p, q) => add(mul(p, x), mul(q, sin(mul(2 * a, x)))), sg = s ? -1 : 1;
    return ind({
      k: [a, k, s], q: I(f), ans: mk(2 * a * k, sg * k),
      bad: [mk(2 * a * k, -sg * k), mul(num(4 * k, 3), pow(s ? sin(u) : cos(u), 3)), mk(4 * a * k, sg * k), mk(2 * a * k, sg * 2 * a * k), mk(2 * a * k, sg * 2 * k)],
      hint: s ? 'sen²u = (1 − cos 2u)/2' : 'cos²u = (1 + cos 2u)/2',
      steps: [['Reduce el cuadrado con el ángulo doble.', s ? '\\operatorname{sen}^2 u = \\frac{1-\\cos 2u}{2}' : '\\cos^2 u = \\frac{1+\\cos 2u}{2}'], ['Sustituye.', It(`${2 * a * k}\\left(1 ${s ? '-' : '+'} \\cos(${2 * a}x)\\right)`)], ['Integra.', `${T(mk(2 * a * k, sg * k))} + C`]],
      v: { int: f },
    });
  }],
  ['int.tri.cubos', 'i7', [2, 3], r => {
    const n = r.int(0, 8), k = r.nz(-5, 5), s = r.bool(), U = s ? sin(x) : cos(x), V = s ? cos(x) : sin(x), g = s ? k : -k;
    const f = mul(k, pow(U, n), pow(V, 3)), F = add(mul(num(g, n + 1), pow(U, n + 1)), mul(num(-g, n + 3), pow(U, n + 3)));
    return ind({
      k: [n, k, s], q: I(f), ans: F,
      bad: [add(mul(num(g, n + 1), pow(U, n + 1)), mul(num(g, n + 3), pow(U, n + 3))), mul(num(g, 4 * (n + 1)), pow(U, n + 1), pow(V, 4)), neg(F), mul(num(k, 4), pow(V, 4)), mul(num(g, n + 1), pow(U, n + 1))],
      hint: 'Separa un factor del cubo y convierte el resto con sen² + cos² = 1.',
      steps: [['Separa un factor y usa la identidad pitagórica.', s ? '\\cos^3 x = (1-\\operatorname{sen}^2x)\\cos x' : '\\operatorname{sen}^3 x = (1-\\cos^2x)\\operatorname{sen}x'], ['Sustitución.', s ? 'u = \\operatorname{sen}x,\\; du = \\cos x\\,dx' : 'u = \\cos x,\\; du = -\\operatorname{sen}x\\,dx'], ['Integra y regresa.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.tri.tangente', 'i7', [1, 2], r => {
    const a = r.int(1, 9), k = r.nz(-9, 9), t = r.idx(3), u = mul(a, x);
    const f = mul(k, [tan(u), pow(tan(u), 2), mul(sec(u), tan(u))][t]);
    const F = [mul(num(-k, a), lnabs(cos(u))), add(mul(num(k, a), tan(u)), mul(-k, x)), mul(num(k, a), sec(u))][t];
    return ind({
      k: [a, k, t], q: I(f), ans: F,
      bad: [neg(F), mul(num(k, a), pow(sec(u), 2)), [mul(num(k, a), lnabs(sin(u))), mul(num(k, 3 * a), pow(tan(u), 3)), mul(num(k, a), tan(u))][t], [mul(-k, lnabs(cos(u))), add(mul(num(k, a), tan(u)), mul(k, x)), mul(k * a, sec(u))][t], mul(num(k, 2 * a), pow(tan(u), 2))],
      hint: ['tan u = sen u / cos u: arriba está casi la derivada de abajo.', 'tan²u = sec²u − 1', '¿Qué función tiene por derivada sec u · tan u?'][t],
      steps: [['Reescribe.', ['\\tan u = \\frac{\\operatorname{sen}u}{\\cos u}', '\\tan^2 u = \\sec^2 u - 1', "(\\sec u)' = u'\\sec u\\tan u"][t]], [`Integra y divide entre ${a}.`, `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.tri.producto', 'i7', [2], r => {
    const a = r.int(1, 9), k = r.nz(-9, 9), u = mul(a, x), f = mul(k, sin(u), cos(u)), F = mul(num(k, 2 * a), pow(sin(u), 2));
    return ind({
      k: [a, k], q: I(f), ans: F,
      bad: [neg(F), mul(num(k, a), pow(sin(u), 2)), mul(num(-k, a), sin(u), cos(u)), mul(num(k, 2 * a), pow(sin(u), 2), pow(cos(u), 2)), mul(num(k, 2), pow(sin(u), 2))],
      hint: 'u = sen(…): su derivada está ahí mismo.',
      steps: [['Cambio de variable.', `u = ${T(sin(u))},\\quad du = ${T(mul(a, cos(u)))}\\,dx`], ['Integra.', `${T(num(k, a))}\\cdot\\frac{u^2}{2}`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],

  // ───────── i8 · Fracciones parciales
  ['int.fp.distintas', 'i8', [2, 3], r => {
    const a = r.nz(-6, 6), b = r.nz(-6, 6), p = r.nz(-5, 5), q = r.nz(-5, 5); if (a === b) return null;
    const f = div(poly([-p * b - q * a, p + q]), poly([a * b, -a - b, 1])), la = lnabs(add(x, -a)), lb = lnabs(add(x, -b)), mk = (m, n) => add(mul(m, la), mul(n, lb));
    return ind({
      k: [a, b, p, q], q: I(f), ans: mk(p, q),
      bad: [mk(q, p), mk(-p, -q), mk(p, -q), lnabs(poly([a * b, -a - b, 1])), mk(-p, q)],
      hint: 'Factoriza el denominador y separa en A/(x−a) + B/(x−b).',
      steps: [['Factoriza y separa.', `\\frac{A}{${T(add(x, -a))}} + \\frac{B}{${T(add(x, -b))}}`], ['Tapa cada factor y evalúa en su raíz.', `A = ${p},\\quad B = ${q}`], ['Integra cada fracción.', `${T(mk(p, q))} + C`]],
      v: { int: f },
    });
  }],
  ['int.fp.coeficiente', 'i8', [1, 2], r => {
    const a = r.nz(-6, 6), b = r.nz(-6, 6), p = r.nz(-9, 9), q = r.nz(-9, 9); if (a === b || p === q) return null;
    const top = poly([-p * b - q * a, p + q]);
    return {
      k: [a, b, p, q], ask: 'Encuentra el valor de A', q: `\\frac{${T(top)}}{${P(T(add(x, -a)))}${P(T(add(x, -b)))}} = \\frac{A}{${T(add(x, -a))}} + \\frac{B}{${T(add(x, -b))}}`, ans: num(p),
      bad: [num(q), num(-p), num(p + q), num(-q), num(p * (a - b)), num(p + 1)],
      hint: `Tapa el factor de A y evalúa lo demás en x = ${a}.`,
      steps: [['Multiplica por el denominador.', `${T(top)} = A${P(T(add(x, -b)))} + B${P(T(add(x, -a)))}`], [`Evalúa en x = ${a}: el término de B desaparece.`, `${(p + q) * a - p * b - q * a} = A\\cdot ${P(a - b)}`], ['Despeja.', `A = ${p}`]],
      v: { num: num(p), eq: A0 => (p + q) * a - p * b - q * a - A0 * (a - b) },
    };
  }],
  ['int.fp.repetida', 'i8', [3], r => {
    const a = r.nz(-7, 7), p = r.nz(-6, 6), q = r.nz(-8, 8), f = div(poly([q - p * a, p]), pow(add(x, -a), 2)), l = lnabs(add(x, -a)), inv = pow(add(x, -a), -1), mk = (m, n) => add(mul(m, l), mul(n, inv));
    return ind({
      k: [a, p, q], q: I(f), ans: mk(p, -q),
      bad: [mk(p, q), mk(q, -p), mul(p, lnabs(pow(add(x, -a), 2))), mk(-p, -q), add(mul(p, l), mul(q, l))],
      hint: 'Con raíz doble necesitas A/(x−a) + B/(x−a)².',
      steps: [['Separa con raíz repetida.', `\\frac{${p}}{${T(add(x, -a))}} ${q < 0 ? '-' : '+'} \\frac{${Math.abs(q)}}{${T(pow(add(x, -a), 2))}}`], ['La primera da logaritmo; la segunda es una potencia.', '\\int\\frac{du}{u^2} = -\\frac1u'], ['Resultado.', `${T(mk(p, -q))} + C`]],
      v: { int: f },
    });
  }],

  // ───────── i9 · Arcotangente y sustitución trigonométrica
  ['int.st.arctan', 'i9', [1, 2], r => {
    const a = r.int(2, 12), k = r.nz(-12, 12), f = div(k, poly([a * a, 0, 1])), F = mul(num(k, a), atan(div(x, a)));
    return ind({
      k: [a, k], q: I(f), ans: F,
      bad: [mul(k, atan(div(x, a))), mul(num(k, a * a), atan(div(x, a * a))), mul(k, ln(poly([a * a, 0, 1]))), neg(F), mul(num(k, a), atan(mul(a, x)))],
      hint: '∫ dx/(x² + a²) = (1/a)·arctan(x/a).',
      steps: [['Reconoce la forma.', `x^2 + ${a * a} = x^2 + ${a}^2`], ['Fórmula del arcotangente.', '\\int\\frac{dx}{x^2+a^2} = \\frac1a\\arctan\\frac xa'], ['Resultado.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.st.arcsen', 'i9', [1, 2], r => {
    const a = r.int(2, 14), k = r.nz(-12, 12), D = add(num(a * a), neg(pow(x, 2))), f = mul(k, pow(D, num(-1, 2))), F = mul(k, asin(div(x, a)));
    return ind({
      k: [a, k], q: It(`\\frac{${k}}{\\sqrt{${a * a} - x^2}}`), ans: F,
      bad: [mul(num(k, a), asin(div(x, a))), mul(k, atan(div(x, a))), neg(F), mul(-k, pow(D, num(1, 2))), mul(k, asin(div(x, a * a)))],
      hint: '¿a² − x² dentro de una raíz? Piensa en arcoseno.',
      steps: [['Sustitución trigonométrica.', `x = ${a}\\operatorname{sen}\\theta,\\quad \\sqrt{${a * a} - x^2} = ${a}\\cos\\theta`], ['Todo se cancela.', `\\int ${k}\\,d\\theta = ${k}\\theta`], ['Regresa a x.', `${T(F)} + C`]],
      v: { int: f, dom: [-a, a] },
    });
  }],
  ['int.st.completar', 'i9', [2, 3], r => {
    const h = r.nz(-9, 9), a = r.int(1, 9), k = r.nz(-6, 6), f = div(k, poly([h * h + a * a, 2 * h, 1])), u = add(x, h), F = mul(num(k, a), atan(div(u, a)));
    return ind({
      k: [h, a, k], q: I(f), ans: F,
      bad: [mul(k, ln(poly([h * h + a * a, 2 * h, 1]))), neg(F), mul(num(k, a), atan(div(x, a))), a > 1 ? mul(k, atan(u)) : mul(2 * k, atan(u)), mul(num(k, a), atan(div(add(x, -h), a)))],
      hint: 'El denominador no tiene raíces reales: completa el cuadrado.',
      steps: [['Completa el cuadrado.', `${T(poly([h * h + a * a, 2 * h, 1]))} = ${P(T(u))}^2 + ${a * a}`], ['Queda la forma del arcotangente.', `u = ${T(u)},\\quad a = ${a}`], ['Resultado.', `${T(F)} + C`]],
      v: { int: f },
    });
  }],
  ['int.st.circulo', 'i9', [2, 3], r => {
    const a = r.int(2, 14), k = r.int(1, 8), full = r.bool(), D = sqrt(add(num(a * a), neg(pow(x, 2)))), f = mul(k, D), res = mul(num(k * a * a, full ? 2 : 4), PI);
    return {
      k: [a, k, full], ask: 'Calcula la integral (piensa en geometría)', q: It(`${k === 1 ? '' : k}\\sqrt{${a * a} - x^2}`, full ? -a : 0, a), ans: res,
      bad: [mul(k * a * a, PI), mul(num(k * a * a, full ? 4 : 2), PI), mul(num(k * a, full ? 2 : 4), PI), num(k * a * a, 2), mul(2 * k * a, PI)],
      hint: 'y = √(a² − x²) es la mitad superior de una circunferencia.',
      steps: [['Es una circunferencia de radio ' + a + '.', `x^2 + y^2 = ${a * a}`], [full ? 'La integral es el área de medio círculo.' : 'La integral es el área de un cuarto de círculo.', full ? '\\frac{\\pi r^2}{2}' : '\\frac{\\pi r^2}{4}'], ['Resultado.', T(res)]],
      v: { def: f, a: full ? -a : 0, b: a },
    };
  }],
];
