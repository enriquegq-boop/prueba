// Generadores de los juegos: "Empareja" y "Caza el error".
import { x, num, add, mul, div, pow, neg, sin, cos, tan, sec, ln, exp, atan, poly, tex, same, sqrt } from './expr.js';
import { rng, hash } from './engine.js';

const T = tex, P = s => `\\left(${s}\\right)`, lin = (m, b) => poly([b, m]);
const plus = s => (s[0] === '-' ? `- ${s.slice(1)}` : `+ ${s}`);
const c1 = n => (n === 1 ? '' : n === -1 ? '-' : `${n}`);

// Cada par: f y su derivada. En modo integral se pregunta al revés.
const PAIRS = [
  r => { const a = r.nz(-6, 6), n = r.int(2, 7); return [mul(a, pow(x, n)), mul(a * n, pow(x, n - 1))]; },
  r => { const a = r.int(2, 9); return [sin(mul(a, x)), mul(a, cos(mul(a, x)))]; },
  r => { const a = r.int(2, 9); return [cos(mul(a, x)), mul(-a, sin(mul(a, x)))]; },
  r => { const a = r.nz(-9, 9); return [exp(mul(a, x)), mul(a, exp(mul(a, x)))]; },
  r => { const a = r.nz(-9, 9); return [mul(a, ln(x)), div(a, x)]; },
  r => { const a = r.int(1, 9); return [tan(mul(a, x)), mul(a, pow(sec(mul(a, x)), 2))]; },
  r => { const a = r.nz(-9, 9); return [mul(2 * a, sqrt(x)), div(a, sqrt(x))]; },
  r => { const a = r.nz(-9, 9), n = r.int(1, 5); return [mul(a, pow(x, -n)), mul(-a * n, pow(x, -n - 1))]; },
  r => { const a = r.int(1, 8); return [atan(mul(a, x)), div(a, add(mul(a * a, pow(x, 2)), 1))]; },
  () => [mul(x, exp(x)), mul(add(x, 1), exp(x))],
  () => [mul(x, ln(x)), add(ln(x), 1)],
  r => { const a = r.nz(-9, 9); return [pow(add(x, a), 2), lin(2, 2 * a)]; },
];

export const pairs = (unit, n = 5, rand = Math.random) => {
  const r = rng(1, rand), out = [];
  while (out.length < n) {
    const [F, f] = PAIRS[r.idx(PAIRS.length)](r);
    if (out.some(o => same(o.fF, F) || same(o.fa, f) || same(o.fF, f) || same(o.fa, F))) continue;
    out.push({ fF: F, fa: f, a: unit === 'der' ? T(F) : `\\int ${f.t === '+' ? P(T(f)) : T(f)}\\,dx`, b: unit === 'der' ? T(f) : `${T(F)} + C` });
  }
  return out;
};

// Cada cacería: un desarrollo línea por línea con UN paso falso. Lo que sigue al error es coherente con él.
const HUNT = {
  lim: [
    r => {
      const a = r.nz(-9, 9), w = r.idx(2);
      return { k: ['fac', a, w], q: `\\lim_{x\\to ${a}}\\frac{x^2 - ${a * a}}{${T(add(x, -a))}}`, bad: w ? 1 : 0,
        lines: w ? [['Al sustituir queda una forma indeterminada', '\\frac{0}{0}'], ['Como el numerador es cero, el límite es', '\\frac00 = 0'], ['Respuesta', '0']]
          : [['Factorizo el numerador', `x^2 - ${a * a} = ${P(T(add(x, -a)))}^2`], ['Cancelo un factor', `\\lim_{x\\to ${a}}${P(T(add(x, -a)))}`], ['Sustituyo', '0']],
        why: w ? '0/0 no vale cero: es una indeterminación. Hay que factorizar primero.' : 'La diferencia de cuadrados es (x − a)(x + a), no un binomio al cuadrado.', fix: `\\lim_{x\\to ${a}}${P(T(add(x, a)))} = ${2 * a}` };
    },
    r => {
      const b = r.nz(-12, 12), w = r.idx(2);
      return { k: ['conj', b, w], q: `\\lim_{x\\to\\infty}\\left(\\sqrt{${T(poly([0, b, 1]))}} - x\\right)`, bad: w ? 2 : 0,
        lines: w ? [['Multiplico por el conjugado', `\\frac{${T(mul(b, x))}}{\\sqrt{${T(poly([0, b, 1]))}} + x}`], ['Divido arriba y abajo entre x', `\\frac{${b}}{\\sqrt{1 ${b < 0 ? '-' : '+'} \\frac{${Math.abs(b)}}{x}} + 1}`], ['Paso al límite', `\\frac{${b}}{0 + 1} = ${b}`]]
          : [['Los dos términos se van a infinito', '\\infty - \\infty = 0'], ['No queda nada más que calcular', '0'], ['Respuesta', '0']],
        why: w ? 'La raíz tiende a 1, no a 0: en el denominador queda 1 + 1.' : '∞ − ∞ es una indeterminación; puede dar cualquier cosa.', fix: `\\frac{${b}}{1+1} = ${T(num(b, 2))}` };
    },
    r => {
      const a = r.int(2, 12), b = r.int(2, 12), w = r.idx(2); if (a === b) return null;
      return { k: ['sen', a, b, w], q: `\\lim_{x\\to 0}\\frac{\\operatorname{sen}(${a}x)}{${b}x}`, bad: w ? 1 : 0,
        lines: w ? [['Ajusto el argumento', `\\frac{\\operatorname{sen}(${a}x)}{${a}x}\\cdot\\frac{${a}}{${b}}`], ['El primer factor tiende a', `\\frac{\\operatorname{sen}(${a}x)}{${a}x} \\to 0`], ['Multiplico', `0\\cdot\\frac{${a}}{${b}} = 0`]]
          : [['Saco el coeficiente del seno', `\\operatorname{sen}(${a}x) = \\operatorname{sen}(x)`], ['Uso el límite notable', `\\frac{1}{${b}}\\cdot\\frac{\\operatorname{sen}(x)}{x} \\to \\frac{1}{${b}}\\cdot 1`], ['Respuesta', `\\frac{1}{${b}}`]],
        why: w ? 'El límite notable sen(u)/u tiende a 1, no a 0.' : 'El argumento del seno no se puede quitar: sen(ax) no es sen(x).', fix: `1\\cdot\\frac{${a}}{${b}} = ${T(num(a, b))}` };
    },
    r => {
      const a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.nz(-9, 9), n = r.int(2, 4), w = r.idx(2);
      return { k: ['inf', a, b, c, n, w], q: `\\lim_{x\\to\\infty}\\frac{${T(add(mul(a, pow(x, n)), c))}}{${T(add(mul(b, pow(x, n + 1)), 1))}}`, bad: w ? 2 : 1,
        lines: w ? [['Mayor potencia del denominador', `x^{${n + 1}}`], ['Divido todo entre ella', `\\frac{\\frac{${a}}{x} + \\cdots}{${b} + \\cdots}`], ['Los términos con x abajo crecen', '\\to \\infty']]
          : [['Mayor potencia del denominador', `x^{${n + 1}}`], ['Tomo los coeficientes principales', `\\frac{${a}}{${b}}`], ['Respuesta', T(num(a, b))]],
        why: w ? 'Un número entre x tiende a cero cuando x crece: el límite es 0.' : 'Los coeficientes principales solo sirven si los grados son iguales. Aquí gana el denominador.', fix: `\\frac{0}{${b}} = 0` };
    },
  ],
  der: [
    r => {
      const n = r.int(2, 9), w = r.idx(3), A = mul(n, pow(x, n - 1), sin(x)), B = mul(pow(x, n), cos(x));
      return { k: ['prod', n, w], q: `f(x) = ${T(mul(pow(x, n), sin(x)))}`, bad: [1, 2, 3][w],
        lines: [['Identifico los factores', `u = x^{${n}},\\quad v = \\operatorname{sen}x`], ['Derivo cada uno', `u' = ${T(mul(n, pow(x, n - 1)))},\\quad v' = ${w === 0 ? '-' : ''}\\cos x`], ['Regla del producto', w === 1 ? "f' = u'\\cdot v'" : "f' = u'v + uv'"], ['Resultado', w === 0 ? T(add(A, neg(B))) : w === 1 ? T(mul(n, pow(x, n - 1), cos(x))) : T(add(mul(n, pow(x, n), sin(x)), B))]],
        why: ['La derivada de sen x es cos x, sin signo menos.', 'La derivada de un producto no es el producto de las derivadas.', 'Al armar u′v se copió mal la potencia: u′ tiene exponente n − 1.'][w], fix: `f'(x) = ${T(add(A, B))}` };
    },
    r => {
      const a = r.nz(-6, 6), b = r.nz(-9, 9), c = r.nz(-5, 5), d = r.nz(-9, 9), w = r.idx(2), W = a * d - b * c, bad2 = a * d + b * c; if (!W || !bad2 || !b) return null;
      const den = pow(lin(c, d), 2);
      return { k: ['coc', a, b, c, d, w], q: `f(x) = ${T(div(lin(a, b), lin(c, d)))}`, bad: w ? 2 : 1,
        lines: [['Derivo arriba y abajo', `u' = ${a},\\quad v' = ${c}`], ['Regla del cociente', w ? "f' = \\frac{u'v - uv'}{v^2}" : "f' = \\frac{uv' - u'v}{v^2}"], ['Sustituyo y simplifico', `f'(x) = ${T(div(w ? bad2 : -W, den))}`]],
        why: w ? 'Al distribuir el signo menos, el término independiente quedó con signo contrario.' : 'El orden importa: primero u′v y después se resta uv′.', fix: `f'(x) = ${T(div(W, den))}` };
    },
    r => {
      const a = r.nz(-7, 7), b = r.nz(-9, 9), n = r.int(3, 9), w = r.idx(2), u = poly([b, 0, a]);
      return { k: ['cad', a, b, n, w], q: `f(x) = ${T(pow(u, n))}`, bad: w ? 1 : 2,
        lines: [['Función interna', `u = ${T(u)}`], ['Derivada de adentro', `u' = ${w ? T(mul(a, x)) : T(mul(2 * a, x))}`], ['Regla de la cadena', w ? "f' = n\\,u^{n-1}\\cdot u'" : "f' = n\\,u^{n-1}"], ['Resultado', `f'(x) = ${T(w ? mul(a * n, x, pow(u, n - 1)) : mul(n, pow(u, n - 1)))}`]],
        why: w ? `La derivada de x² es 2x: faltó el 2 en u′.` : 'Faltó multiplicar por la derivada de adentro, u′.', fix: `f'(x) = ${T(mul(2 * a * n, x, pow(u, n - 1)))}` };
    },
    r => {
      const a = r.int(1, 9), c = r.int(5, 60), w = r.idx(2);
      return { k: ['imp', a, c, w], q: `${T(mul(a, pow(x, 2)))} + y^2 = ${c}`, bad: w ? 1 : 0,
        lines: w ? [['Derivo ambos lados', `${2 * a}x + 2y\\,y' = 0`], ['Despejo', `y' = \\frac{${2 * a}x}{2y}`], ['Simplifico', `y' = ${T(div(mul(a, x), { t: 'v', v: 'y' }))}`]]
          : [['Derivo ambos lados', `${2 * a}x + 2y\\,y' = ${c}`], ['Paso términos', `2y\\,y' = ${c} - ${2 * a}x`], ['Despejo', `y' = \\frac{${c} - ${2 * a}x}{2y}`]],
        why: w ? 'Al pasar el término en x al otro lado cambia de signo.' : `La derivada de la constante ${c} es 0.`, fix: `y' = -\\frac{${c1(a)}x}{y}` };
    },
    r => {
      const a = r.nz(-7, 7), b = r.nz(-15, 15), c = r.int(-9, 9), w = r.idx(2);
      return { k: ['vert', a, b, c, w], q: `f(x) = ${T(poly([c, b, a]))}\\quad\\text{(punto crítico)}`, bad: w ? 2 : 0,
        lines: [['Derivo', `f'(x) = ${T(w ? lin(2 * a, b) : lin(a, b))}`], ['Igualo a cero', `${T(w ? lin(2 * a, b) : lin(a, b))} = 0`], ['Despejo', `x = ${T(w ? num(b, 2 * a) : num(-b, a))}`]],
        why: w ? 'Al despejar, el término independiente pasa con signo contrario.' : 'La derivada de ax² es 2ax: faltó multiplicar por 2.', fix: `x = ${T(num(-b, 2 * a))}` };
    },
  ],
  int: [
    r => {
      const n = r.int(2, 7), a = r.nz(-9, 9), b = r.nz(-9, 9), w = r.idx(2), good = add(mul(num(a, n + 1), pow(x, n + 1)), mul(b, x));
      return { k: ['pot', n, a, b, w], q: `\\int ${P(T(add(mul(a, pow(x, n)), b)))}\\,dx`, bad: w ? 1 : 0,
        lines: [['Integro la potencia', `\\int ${T(mul(a, pow(x, n)))}\\,dx = ${T(mul(num(a, w ? n + 1 : n), pow(x, n + 1)))}`], ['Integro la constante', `\\int ${b}\\,dx = ${w ? b : T(mul(b, x))}`], ['Sumo y agrego C', `${T(w ? add(mul(num(a, n + 1), pow(x, n + 1)), b) : add(mul(num(a, n), pow(x, n + 1)), mul(b, x)))} + C`]],
        why: w ? 'La integral de una constante b es b·x.' : 'Se divide entre el exponente NUEVO, n + 1.', fix: `${T(good)} + C` };
    },
    r => {
      const a = r.int(2, 7), b = r.nz(-9, 9), n = r.int(2, 7), w = r.idx(2), u = poly([b, 0, a]);
      return { k: ['sus', a, b, n, w], q: `\\int ${T(mul(x, pow(u, n)))}\\,dx`, bad: w ? 1 : 2,
        lines: [['Elijo u', `u = ${T(u)}`], ['Calculo du', `du = ${w ? T(mul(a, x)) : T(mul(2 * a, x))}\\,dx`], ['Cambio de variable', w ? `\\frac{1}{${a}}\\int u^{${n}}\\,du` : `${2 * a}\\int u^{${n}}\\,du`], ['Integro y regreso', `${T(mul(w ? num(1, a * (n + 1)) : num(2 * a, n + 1), pow(u, n + 1)))} + C`]],
        why: w ? 'La derivada de x² es 2x, así que en du falta un 2.' : `Como x dx = du/${2 * a}, el factor queda dividiendo, no multiplicando.`, fix: `${T(mul(num(1, 2 * a * (n + 1)), pow(u, n + 1)))} + C` };
    },
    r => {
      const a = r.int(2, 9), w = r.idx(2), e = exp(mul(a, x)), good = add(mul(num(1, a), x, e), mul(num(-1, a * a), e));
      return { k: ['par', a, w], q: `\\int x\\,${T(e)}\\,dx`, bad: w ? 1 : 2,
        lines: [['Elijo u y dv', `u = x,\\quad dv = ${T(e)}\\,dx`], ['Encuentro du y v', `du = dx,\\quad v = ${T(w ? mul(a, e) : mul(num(1, a), e))}`], ['Fórmula por partes', w ? 'uv - \\int v\\,du' : 'uv + \\int v\\,du'], ['Resultado', `${T(w ? add(mul(a, x, e), neg(e)) : add(mul(num(1, a), x, e), mul(num(1, a * a), e)))} + C`]],
        why: w ? 'v se obtiene integrando dv: el coeficiente divide, no multiplica.' : 'La fórmula lleva signo menos: uv − ∫v du.', fix: `${T(good)} + C` };
    },
    r => {
      const a = r.nz(-5, 5), b = r.nz(-6, 6), p = r.int(-4, 2), q = p + r.int(1, 5), w = r.idx(2), F = t => a * t * t + b * t, good = F(q) - F(p);
      if (F(p) === 0 || good === 0) return null;
      return { k: ['def', a, b, p, q, w], q: `\\int_{${p}}^{${q}} ${P(T(lin(2 * a, b)))}\\,dx`, bad: 2,
        lines: [['Antiderivada', `F(x) = ${T(poly([0, b, a]))}`], ['Evalúo en los extremos', `F(${q}) = ${F(q)},\\quad F(${p}) = ${F(p)}`], ['Combino los valores', w ? `F(${p}) - F(${q}) = ${-good}` : `F(${q}) + F(${p}) = ${F(q) + F(p)}`]],
        why: w ? 'Es el extremo de arriba menos el de abajo: F(b) − F(a).' : 'Los valores se restan: F(b) − F(a).', fix: `F(${q}) - F(${p}) = ${good}` };
    },
    r => {
      const a = r.nz(-9, 9), b = r.nz(-9, 9), w = r.idx(2);
      return { k: ['trig', a, b, w], q: `\\int ${P(T(add(mul(a, sin(x)), div(b, x))))}\\,dx`, bad: w ? 0 : 1,
        lines: [['Integro el seno', `\\int ${T(mul(a, sin(x)))}\\,dx = ${T(mul(w ? a : -a, cos(x)))}`], ['Integro 1/x', w ? `\\int ${T(div(b, x))}\\,dx = ${c1(b)}\\ln|x|` : `\\int ${T(div(b, x))}\\,dx = ${T(mul(-b, pow(x, -2)))}`], ['Sumo y agrego C', `${T(mul(w ? a : -a, cos(x)))} ${plus(w ? `${c1(b)}\\ln|x|` : T(mul(-b, pow(x, -2))))} + C`]],
        why: w ? 'La integral de sen x es −cos x.' : 'Eso es la derivada de 1/x. Su integral es ln|x|.', fix: `${T(mul(-a, cos(x)))} ${plus(`${c1(b)}\\ln|x|`)} + C` };
    },
  ],
};

export const hunt = ({ unit, seen = new Set(), rand = Math.random }) => {
  for (let i = 0; i < 300; i++) {
    const g = HUNT[unit][Math.floor(rand() * HUNT[unit].length)](rng(1 + Math.floor(i / 30) * 0.4, rand));
    if (!g) continue;
    const key = hash('caza' + unit + JSON.stringify(g.k));
    if (!seen.has(key) || i > 280) return { ...g, key, unit };
  }
};
