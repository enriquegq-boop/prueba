import { x, num, val, add, sub, mul, div, pow, neg, sqrt, sin, cos, tan, ln, exp, abs, poly, tex, ev, E, INF, NINF, DNE } from './expr.js';

// Cada plantilla: [id, lección, niveles, generador(r)]
// El generador devuelve { k: parámetros, ask, q, ans, bad, steps, hint, v: verificación }
export const L = (to, body, side = '') => `\\lim_{x\\to ${to}${side && `^{${side}}`}} ${body}`;
const P = s => `\\left(${s}\\right)`;
const lin = (m, b) => poly([b, m]);
const xm = a => poly([-a, 1]); // (x - a)
const T = s => tex(s);
const sg = n => (n < 0 ? `(${n})` : `${n}`);

export default [
  // ───────── l1 · Sustitución directa
  ['lim.sust.poli', 'l1', [1, 2], r => {
    const a = r.nz(-3, 4), b = r.nz(-4, 5), c = r.int(-6, 6), d = r.int(-9, 9);
    const f = poly([d, c, b]), res = b * a * a + c * a + d;
    return {
      k: [a, b, c, d], q: L(a, P(T(f))), ans: num(res),
      bad: [num(b * a * a - c * a + d), num(b * a + c * a + d), num(2 * b * a + c), num(-res), num(res + b)],
      hint: 'Un polinomio es continuo: basta con reemplazar x.',
      steps: [['Es un polinomio, así que es continuo en todas partes. Reemplaza x directamente.', `${b}${P(a)}^2 ${c < 0 ? '-' : '+'} ${Math.abs(c)}${P(a)} ${d < 0 ? '-' : '+'} ${Math.abs(d)}`],
        ['Calcula.', `${b * a * a} ${c * a < 0 ? '-' : '+'} ${Math.abs(c * a)} ${d < 0 ? '-' : '+'} ${Math.abs(d)} = ${res}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.sust.racional', 'l1', [1, 2, 3], r => {
    const a = r.nz(-4, 5), b = r.nz(-5, 6), c = r.int(-7, 7), d = r.nz(-4, 4), e = r.int(-7, 7);
    const den = d * a + e, top = b * a + c;
    if (!den || !top || d * c === b * e) return null;
    const f = div(lin(b, c), lin(d, e));
    return {
      k: [a, b, c, d, e], q: L(a, T(f)), ans: num(top, den),
      bad: [num(den, top), num(b, d), num(-top, den), num(top + 1, den), num(top, den + (den === -1 ? 3 : 1))],
      hint: 'Revisa primero que el denominador no se haga cero.',
      steps: [['El denominador no se anula en ese punto, así que puedes sustituir.', `${T(lin(d, e))}\\;\\Big|_{x=${a}} = ${den} \\neq 0`],
        ['Sustituye arriba y abajo.', `\\frac{${b}${P(a)} ${c < 0 ? '-' : '+'} ${Math.abs(c)}}{${den}} = ${T(num(top, den))}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.sust.raiz', 'l1', [1, 2], r => {
    const a = r.nz(-4, 6), b = r.nz(-5, 6), k = r.int(2, 9), m = r.nz(-4, 4);
    const c = k * k - b * a, f = mul(m, sqrt(lin(b, c)));
    return {
      k: [a, b, k, m], q: L(a, T(f)), ans: num(m * k),
      bad: [num(m * k * k), num(-m * k), num(k), num(m * (k + 1)), num(m * k + a)],
      hint: 'Sustituye dentro de la raíz primero.',
      steps: [['Sustituye dentro de la raíz.', `${b}${P(a)} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${k * k}`],
        ['La raíz es exacta.', `${m === 1 ? '' : m === -1 ? '-' : m}\\sqrt{${k * k}} = ${m * k}`]],
      v: { lim: f, a },
    };
  }],

  // ───────── l2 · Factorización
  ['lim.fact.trinomio', 'l2', [1, 2], r => {
    const a = r.nz(-6, 7), b = r.nz(-8, 8); if (a === b) return null;
    const f = div(poly([a * b, -a - b, 1]), xm(a));
    return {
      k: [a, b], q: L(a, T(f)), ans: num(a - b),
      bad: [num(a + b), num(b - a), num(0), DNE, num(a * b)],
      hint: 'Da 0/0. Busca dos números que multiplicados den el término independiente y sumados el del medio.',
      steps: [['Al sustituir queda 0/0: hay un factor escondido que se cancela.', '\\frac{0}{0}'],
        ['Factoriza el numerador.', `\\frac{${P(T(xm(a)))}${P(T(xm(b)))}}{${T(xm(a))}}`],
        ['Cancela y sustituye.', `${L(a, P(T(xm(b))))} = ${a - b}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.fact.cuadrados', 'l2', [1, 2], r => {
    const a = r.nz(-12, 12), k = r.nz(-6, 6), f = div(poly([-k * a * a, 0, k]), xm(a));
    return {
      k: [a, k], q: L(a, T(f)), ans: num(2 * k * a),
      bad: [num(k * a), num(0), DNE, num(-2 * k * a), num(k * a * a)],
      hint: 'Diferencia de cuadrados: a² − b² = (a − b)(a + b).',
      steps: [['Sustituir da 0/0. Arriba hay una diferencia de cuadrados.', `${T(poly([-k * a * a, 0, k]))} = ${k === 1 ? '' : k === -1 ? '-' : k}${P('x - ' + sg(Math.abs(a)))}${P('x + ' + Math.abs(a))}`],
        ['Cancela el factor común.', L(a, T(mul(k, add(x, a))))],
        ['Sustituye.', `${k === 1 ? '' : k + '\\cdot'}${P(2 * a)} = ${2 * k * a}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.fact.dosTrinomios', 'l2', [2, 3], r => {
    const a = r.nz(-6, 6), b = r.nz(-7, 7), c = r.nz(-7, 7);
    if (a === b || a === c || b === c) return null;
    const f = div(poly([a * b, -a - b, 1]), poly([a * c, -a - c, 1]));
    return {
      k: [a, b, c], q: L(a, T(f)), ans: num(a - b, a - c),
      bad: [num(a - c, a - b), num(b, c), num(1), num(b - a, a - c), DNE, num(0)],
      hint: 'Si ambos se anulan en x = ' + a + ', los dos tienen ese factor.',
      steps: [['Los dos polinomios se anulan en ese punto, así que comparten un factor.', `\\frac{${P(T(xm(a)))}${P(T(xm(b)))}}{${P(T(xm(a)))}${P(T(xm(c)))}}`],
        ['Cancela el factor repetido.', L(a, `\\frac{${T(xm(b))}}{${T(xm(c))}}`)],
        ['Sustituye.', `\\frac{${a - b}}{${a - c}} = ${T(num(a - b, a - c))}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.fact.cubo', 'l2', [2, 3], r => {
    const a = r.nz(-6, 6), k = r.nz(-4, 4), f = div(poly([-k * a ** 3, 0, 0, k]), xm(a));
    return {
      k: [a, k], q: L(a, T(f)), ans: num(3 * k * a * a),
      bad: [num(k * a * a), num(2 * k * a * a), num(0), DNE, num(3 * k * a), num(-3 * k * a * a)],
      hint: 'x³ − a³ = (x − a)(x² + ax + a²).',
      steps: [['Usa la diferencia de cubos.', 'x^3 - a^3 = (x-a)(x^2 + ax + a^2)'],
        ['Cancela el factor que se anula.', L(a, T(mul(k, poly([a * a, a, 1]))))],
        ['Sustituye: quedan tres veces lo mismo.', `${k === 1 ? '' : k + '\\cdot '}3\\cdot ${a * a} = ${3 * k * a * a}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.fact.principal', 'l2', [3], r => {
    const a = r.nz(-5, 5), p = r.int(2, 5), q = r.nz(-7, 7), m = r.int(1, 4), s = r.nz(-7, 7);
    if (p * a + q === 0 || m * a + s === 0 || p * s === m * q) return null;
    const f = div(poly([-a * q, q - a * p, p]), poly([-a * s, s - a * m, m])), ans = num(p * a + q, m * a + s);
    return {
      k: [a, p, q, m, s], q: L(a, T(f)), ans,
      bad: [num(p, m), num(m * a + s, p * a + q), num(-p * a - q, m * a + s), num(q, s), DNE],
      hint: `Divide ambos polinomios entre ${T(xm(a))}.`,
      steps: [['0/0 otra vez. Saca el factor que se anula en ambos.', `\\frac{${P(T(xm(a)))}${P(T(lin(p, q)))}}{${P(T(xm(a)))}${P(T(lin(m, s)))}}`],
        ['Cancela.', L(a, `\\frac{${T(lin(p, q))}}{${T(lin(m, s))}}`)],
        ['Sustituye.', `\\frac{${p * a + q}}{${m * a + s}} = ${T(ans)}`]],
      v: { lim: f, a },
    };
  }],

  // ───────── l3 · Racionalización
  ['lim.rac.basico', 'l3', [1, 2], r => {
    const c = r.int(1, 9), m = r.int(1, 6), a = r.nz(-6, 9), b = c * c - m * a;
    const f = div(sub(sqrt(lin(m, b)), c), xm(a));
    return {
      k: [c, m, a], q: L(a, T(f)), ans: num(m, 2 * c),
      bad: [num(m, c), num(2 * c, m), num(0), num(-m, 2 * c), num(m, 2 * c * c), DNE],
      hint: 'Multiplica arriba y abajo por el conjugado del numerador.',
      steps: [['Queda 0/0 y hay una raíz: multiplica por el conjugado.', `\\cdot\\frac{${T(sqrt(lin(m, b)))} + ${c}}{${T(sqrt(lin(m, b)))} + ${c}}`],
        ['Arriba queda una diferencia de cuadrados.', `\\frac{${T(lin(m, b - c * c))}}{${P(T(xm(a)))}${P(`${T(sqrt(lin(m, b)))} + ${c}`)}}`],
        ['Cancela y sustituye.', `\\frac{${m}}{\\sqrt{${c * c}} + ${c}} = ${T(num(m, 2 * c))}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.rac.inverso', 'l3', [2, 3], r => {
    const c = r.int(1, 9), m = r.int(1, 5), a = r.nz(-6, 9), b = c * c - m * a;
    const f = div(xm(a), sub(sqrt(lin(m, b)), c));
    return {
      k: [c, m, a], q: L(a, T(f)), ans: num(2 * c, m),
      bad: [num(m, 2 * c), num(c, m), num(0), num(-2 * c, m), num(2 * c * c, m), DNE],
      hint: 'El conjugado va en el denominador esta vez.',
      steps: [['Multiplica por el conjugado del denominador.', `\\frac{${P(T(xm(a)))}${P(`${T(sqrt(lin(m, b)))} + ${c}`)}}{${T(lin(m, b - c * c))}}`],
        ['Cancela el factor común.', L(a, `\\frac{${T(sqrt(lin(m, b)))} + ${c}}{${m}}`)],
        ['Sustituye.', `\\frac{${c}+${c}}{${m}} = ${T(num(2 * c, m))}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.rac.cero', 'l3', [1, 2, 3], r => {
    const c = r.int(1, 9), m = r.nz(-7, 7), k = r.nz(-5, 5);
    const f = div(sub(sqrt(lin(m, c * c)), c), mul(k, x));
    return {
      k: [c, m, k], q: L(0, T(f)), ans: num(m, 2 * c * k),
      bad: [num(m, c * k), num(2 * c * k, m), num(0), num(m, 2 * c), num(-m, 2 * c * k), DNE],
      hint: 'Conjugado del numerador y luego cancela la x.',
      steps: [['Multiplica por el conjugado.', `\\frac{(${T(lin(m, c * c))}) - ${c * c}}{${T(mul(k, x))}${P(`${T(sqrt(lin(m, c * c)))} + ${c}`)}}`],
        ['Cancela x.', L(0, `\\frac{${m}}{${k === 1 ? '' : k}${P(`${T(sqrt(lin(m, c * c)))} + ${c}`)}}`)],
        ['Sustituye.', `\\frac{${m}}{${k}\\cdot ${2 * c}} = ${T(num(m, 2 * c * k))}`]],
      v: { lim: f, a: 0 },
    };
  }],

  // ───────── l4 · Al infinito
  ['lim.inf.mismoGrado', 'l4', [1, 2], r => {
    const n = r.int(1, 4), a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.nz(-7, 7), d = r.nz(-9, 9), s = r.pick([1, -1]);
    const f = div(add(mul(a, pow(x, n)), c), add(mul(b, pow(x, n)), n > 1 ? mul(d, x) : d));
    return {
      k: [n, a, b, c, d, s], q: L(s > 0 ? '\\infty' : '-\\infty', T(f)), ans: num(a, b),
      bad: [num(c, d), num(b, a), num(0), INF, num(-a, b), num(a + c, b + d || 1)],
      hint: 'Mismo grado arriba y abajo: mira los coeficientes principales.',
      steps: [['Divide todo entre la mayor potencia de x.', `\\frac{${a} + \\frac{${c}}{x^{${n}}}}{${b} + \\cdots}`.replace('x^{1}', 'x').replace(/\+ \\frac\{-/g, '- \\frac{')],
        ['Los términos con x en el denominador se van a cero.', '\\frac{c}{x^n}\\to 0'],
        ['Quedan los coeficientes principales.', `\\frac{${a}}{${b}} = ${T(num(a, b))}`.replace(/^(\\frac\{(.+?)\}\{(.+?)\}) = \1$/, '$1')]],
      v: { lim: f, a: s * Infinity },
    };
  }],
  ['lim.inf.distintoGrado', 'l4', [1, 2], r => {
    const n = r.int(1, 4), m = r.int(1, 4), a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.nz(-9, 9), d = r.nz(-9, 9);
    if (n === m) return null;
    const f = div(add(mul(a, pow(x, n)), c), add(mul(b, pow(x, m)), d));
    const ans = n < m ? num(0) : a * b > 0 ? INF : NINF;
    return {
      k: [n, m, a, b, c, d], q: L('\\infty', T(f)), ans, choice: true,
      bad: [num(a, b), num(0), INF, NINF, num(c, d)],
      hint: 'Compara los grados: ¿quién crece más rápido?',
      steps: [['Compara los grados.', `\\text{arriba: } ${n}\\qquad \\text{abajo: } ${m}`],
        n < m ? ['El denominador crece más rápido, la fracción se aplasta.', '\\to 0']
          : ['El numerador gana y crece sin límite. El signo lo dan los coeficientes principales.', `\\frac{${a}}{${b}}x^{${n - m}} \\to ${T(ans)}`.replace('x^{1}', 'x')]],
      v: { lim: f, a: Infinity },
    };
  }],
  ['lim.inf.raiz', 'l4', [2, 3], r => {
    const a = r.int(1, 9), b = r.nz(-9, 9), c = r.nz(-7, 7), d = r.nz(-9, 9), s = r.pick([1, -1]);
    const f = div(sqrt(poly([b, 0, a * a])), lin(c, d));
    return {
      k: [a, b, c, d, s], q: L(s > 0 ? '\\infty' : '-\\infty', T(f)), ans: num(s * a, c),
      bad: [num(-s * a, c), num(a * a, c), num(0), INF, num(c, a), num(b, d)],
      hint: 'Para x negativa, √(x²) = −x. ¡Cuidado con el signo!',
      steps: [['Saca x² de la raíz.', `\\sqrt{${T(poly([b, 0, a * a]))}} \\approx ${a === 1 ? '' : a}|x|`],
        [s > 0 ? 'Cuando x es positiva, |x| = x.' : 'Cuando x es negativa, |x| = −x. Aquí se pierden muchos puntos.', `\\frac{${s < 0 ? '-' : ''}${a === 1 ? '' : a}x}{${c === 1 ? '' : c === -1 ? '-' : c}x}`],
        ['Simplifica.', T(num(s * a, c))]],
      v: { lim: f, a: s * Infinity },
    };
  }],
  ['lim.inf.resta', 'l4', [3], r => {
    const a = r.int(1, 6), b = r.nz(-12, 12), c = r.int(-9, 9);
    const f = sub(sqrt(poly([c, b, a * a])), mul(a, x));
    return {
      k: [a, b, c], q: L('\\infty', P(T(f))), ans: num(b, 2 * a),
      bad: [num(0), INF, num(b, a), num(-b, 2 * a), num(b, a * a * 2 + 1), num(c, 2 * a)],
      hint: 'Es ∞ − ∞. El conjugado te salva.',
      steps: [['Es ∞ − ∞, que no significa cero. Multiplica por el conjugado.', `\\frac{${T(poly([c, b]))}}{${T(sqrt(poly([c, b, a * a])))} + ${T(mul(a, x))}}`],
        ['Divide entre x arriba y abajo.', `\\frac{${b}}{${a} + ${a}}`],
        ['Simplifica.', T(num(b, 2 * a))]],
      v: { lim: f, a: Infinity },
    };
  }],

  // ───────── l5 · Laterales y continuidad
  ['lim.lat.trozos', 'l5', [1, 2], r => {
    const c = r.nz(-4, 5), a = r.nz(-5, 5), b = r.int(-8, 8), d = r.nz(-4, 4), e = r.int(-8, 8), izq = r.bool();
    const f1 = lin(a, b), f2 = poly([e, 0, d]), li = a * c + b, ld = d * c * c + e;
    if (li === ld) return null;
    return {
      k: [c, a, b, d, e, izq], ask: `Calcula el límite por la ${izq ? 'izquierda' : 'derecha'}`,
      q: `f(x)=\\begin{cases}${T(f1)} & x<${c}\\\\ ${T(f2)} & x\\ge ${c}\\end{cases}\\\\[8pt] \\lim_{x\\to ${c}^{${izq ? '-' : '+'}}} f(x)`,
      ans: num(izq ? li : ld), bad: [num(izq ? ld : li), DNE, num((li + ld), 2), num(-(izq ? li : ld)), num(li + ld)],
      hint: `Con el signo ${izq ? '−' : '+'} te acercas con valores ${izq ? 'menores' : 'mayores'} que ${c}.`,
      steps: [[`Te acercas por la ${izq ? 'izquierda: usa el trozo x < ' + c : 'derecha: usa el trozo x ≥ ' + c}.`, T(izq ? f1 : f2)],
        ['Sustituye en ese trozo.', `${izq ? li : ld}`]],
      v: { lim: izq ? f1 : f2, a: c },
    };
  }],
  ['lim.lat.continuidad', 'l5', [2, 3], r => {
    const c = r.nz(-5, 5), a = r.int(-8, 8), b = r.nz(-4, 4), d = r.int(-8, 8);
    const R = b * c * c + d, k = num(R - a, c);
    return {
      k: [c, a, b, d], ask: '¿Qué valor de k hace continua a f?',
      q: `f(x)=\\begin{cases}kx ${a < 0 ? '-' : '+'} ${Math.abs(a)} & x<${c}\\\\ ${T(poly([d, 0, b]))} & x\\ge ${c}\\end{cases}`,
      ans: k, bad: [num(R, c), num(a - R, c), num(R - a), num(R + a, c), num(0)],
      hint: 'Para que no haya salto, los dos trozos deben valer lo mismo en el punto de unión.',
      steps: [['Los límites laterales deben coincidir.', `k${P(c)} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${b}${P(c)}^2 ${d < 0 ? '-' : '+'} ${Math.abs(d)}`],
        ['Calcula el lado derecho.', `${c}k ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${R}`],
        ['Despeja k.', `k = \\frac{${R - a}}{${c}} = ${T(k)}`]],
      v: { num: k, eq: kk => kk * c + a - (b * c * c + d) },
    };
  }],
  ['lim.lat.absoluto', 'l5', [2], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), s = r.pick(['-', '+', '']);
    const f = div(mul(b, abs(xm(a))), xm(a));
    const ans = s === '+' ? num(b) : s === '-' ? num(-b) : DNE;
    return {
      k: [a, b, s], q: L(a, T(f), s), ans, choice: true, bad: [num(b), num(-b), num(0), DNE, num(a)],
      hint: '|u|/u vale 1 si u es positivo y −1 si es negativo.',
      steps: [['Mira el signo de lo que está dentro del valor absoluto.', `\\frac{|x-a|}{x-a} = \\begin{cases}1 & x>a\\\\-1 & x<a\\end{cases}`],
        s ? [`Por la ${s === '+' ? 'derecha es positivo' : 'izquierda es negativo'}.`, T(ans)] : ['Los límites laterales son distintos, así que el límite no existe.', `${-b} \\neq ${b}`]],
      v: { lim: f, a, side: s },
    };
  }],
  ['lim.lat.asintota', 'l5', [1, 2], r => {
    const a = r.nz(-9, 9), k = r.nz(-9, 9), n = r.int(1, 4), s = r.pick(['-', '+']);
    const f = div(k, pow(xm(a), n)), pos = (s === '+' || n % 2 === 0) === (k > 0);
    return {
      k: [a, k, n, s], q: L(a, T(f), s), ans: pos ? INF : NINF, choice: true, bad: [INF, NINF, num(0), num(k), DNE],
      hint: 'El denominador se va a cero. Solo importa con qué signo.',
      steps: [['El denominador tiende a cero, así que la fracción crece sin límite.', `${P(T(xm(a)))}${n > 1 ? `^{${n}}` : ''} \\to 0^{${s === '+' || n % 2 === 0 ? '+' : '-'}}`],
        ['El signo del cociente decide.', `\\frac{${k}}{0^{${s === '+' || n % 2 === 0 ? '+' : '-'}}} \\to ${pos ? '+' : '-'}\\infty`]],
      v: { lim: f, a, side: s },
    };
  }],

  // ───────── l6 · Trigonométricos
  ['lim.trig.seno', 'l6', [1, 2], r => {
    const a = r.int(2, 15), b = r.int(1, 15), g = r.pick([sin, tan]); if (a === b) return null;
    const f = div(g(mul(a, x)), mul(b, x));
    return {
      k: [a, b, g === sin], q: L(0, T(f)), ans: num(a, b), bad: [num(b, a), num(1), num(0), DNE, num(a), num(1, b)],
      hint: 'El límite estrella: sen(u)/u → 1 cuando u → 0.',
      steps: [[`Haz aparecer el mismo argumento abajo: multiplica y divide por ${a}.`, `\\frac{${T(g(mul(a, x)))}}{${a}x}\\cdot\\frac{${a}}{${b}}`],
        ['El primer factor tiende a 1.', `1\\cdot\\frac{${a}}{${b}} = ${T(num(a, b))}`]],
      v: { lim: f, a: 0 },
    };
  }],
  ['lim.trig.cociente', 'l6', [2], r => {
    const a = r.int(2, 15), b = r.int(2, 15), g = r.pick([sin, tan]), h = r.pick([sin, tan]); if (a === b) return null;
    const f = div(g(mul(a, x)), h(mul(b, x)));
    return {
      k: [a, b, g === sin, h === sin], q: L(0, `\\frac{${T(g(mul(a, x)))}}{${T(h(mul(b, x)))}}`), ans: num(a, b), bad: [num(b, a), num(1), num(0), DNE, num(a - b)],
      hint: 'Divide arriba y abajo entre x.',
      steps: [['Divide numerador y denominador entre x.', `\\frac{${T(g(mul(a, x)))}/x}{${T(h(mul(b, x)))}/x}`],
        ['Cada parte tiende a su coeficiente.', `\\frac{${a}}{${b}} = ${T(num(a, b))}`]],
      v: { lim: f, a: 0 },
    };
  }],
  ['lim.trig.coseno', 'l6', [2, 3], r => {
    const a = r.int(1, 10), b = r.int(1, 10), f = div(sub(1, cos(mul(a, x))), mul(b, pow(x, 2)));
    return {
      k: [a, b], q: L(0, `\\frac{1-${T(cos(mul(a, x)))}}{${T(mul(b, pow(x, 2)))}}`), ans: num(a * a, 2 * b),
      bad: [num(a * a, b), num(0), num(a, 2 * b), num(a, b), DNE, num(2 * b, a * a)],
      hint: 'Recuerda: (1 − cos u)/u² → 1/2.',
      steps: [['Usa el límite notable.', '\\lim_{u\\to 0}\\frac{1-\\cos u}{u^2} = \\frac12'],
        [`Con u = ${a === 1 ? '' : a}x, ajusta el denominador.`, `\\frac{1-${T(cos(mul(a, x)))}}{(${a === 1 ? '' : a}x)^2}\\cdot\\frac{${a * a}}{${b}}`],
        ['Multiplica.', `\\frac12\\cdot\\frac{${a * a}}{${b}} = ${T(num(a * a, 2 * b))}`]],
      v: { lim: f, a: 0 },
    };
  }],
  ['lim.trig.cuadrado', 'l6', [2, 3], r => {
    const a = r.int(2, 12), b = r.int(1, 12), f = div(pow(sin(mul(a, x)), 2), mul(b, pow(x, 2)));
    return {
      k: [a, b], q: L(0, T(f)), ans: num(a * a, b), bad: [num(a, b), num(a * a, b * b), num(1), num(0), num(2 * a, b), DNE],
      hint: 'Es el producto de dos veces sen(ax)/x.',
      steps: [['Separa el cuadrado.', `\\frac{1}{${b}}\\left(\\frac{${T(sin(mul(a, x)))}}{x}\\right)^2`],
        [`Lo de adentro tiende a ${a}.`, `\\frac{${a}^2}{${b}} = ${T(num(a * a, b))}`]],
      v: { lim: f, a: 0 },
    };
  }],

  // ───────── l7 · El número e
  ['lim.e.clasico', 'l7', [1, 2], r => {
    const a = r.nz(-7, 7), b = r.int(1, 7), base = add(1, div(a, x)); if (Math.abs(a * b) > 40) return null;
    return {
      k: [a, b], q: L('\\infty', `\\left(1 ${a < 0 ? '-' : '+'} \\frac{${Math.abs(a)}}{x}\\right)^{${b === 1 ? '' : b}x}`), ans: exp(num(a * b)), choice: true,
      bad: [num(1), INF, exp(num(a + b)), exp(num(a, b)), exp(num(-a * b)), E],
      hint: '1^∞ es indeterminado. Piensa en (1 + a/x)^x → eᵃ.',
      steps: [['Forma 1^∞. Usa el límite que define a e.', '\\lim_{x\\to\\infty}\\left(1+\\frac{a}{x}\\right)^{bx} = e^{ab}'],
        ['Identifica a y b.', `a=${a},\\; b=${b} \\;\\Rightarrow\\; ${T(exp(num(a * b)))}`]],
      v: { lim: pow(base, mul(b, x)), a: Infinity },
    };
  }],
  ['lim.e.cero', 'l7', [2, 3], r => {
    const a = r.nz(-8, 8), b = r.int(1, 8); if (Math.abs(a * b) > 40) return null;
    return {
      k: [a, b], q: L(0, `\\left(${T(add(1, mul(a, x)))}\\right)^{${b}/x}`), ans: exp(num(a * b)), choice: true,
      bad: [num(1), INF, exp(num(a + b)), exp(num(a, b)), exp(num(-a * b)), num(0)],
      hint: 'Es el mismo límite de e, visto desde cero.',
      steps: [['Con u = 1/x se vuelve el límite clásico.', '\\lim_{x\\to 0}(1+ax)^{b/x} = e^{ab}'],
        ['Reemplaza.', `e^{(${a})(${b})} = ${T(exp(num(a * b)))}`]],
      v: { lim: pow(add(1, mul(a, x)), div(b, x)), a: 0 },
    };
  }],
  ['lim.e.cociente', 'l7', [3], r => {
    const a = r.nz(-7, 7), b = r.nz(-7, 7), c = r.int(1, 5); if (a === b || Math.abs(c * (a - b)) > 40) return null;
    return {
      k: [a, b, c], q: L('\\infty', `\\left(\\frac{${T(add(x, a))}}{${T(add(x, b))}}\\right)^{${c === 1 ? '' : c}x}`), ans: exp(num(c * (a - b))), choice: true,
      bad: [num(1), exp(num(c * (a + b))), exp(num(c * (b - a))), exp(num(a, b)), INF, exp(num(a - b + c))],
      hint: 'Divide arriba y abajo entre x: cada parte es un límite de e.',
      steps: [['Divide entre x arriba y abajo.', `\\left(\\frac{1 + \\frac{${a}}{x}}{1 + \\frac{${b}}{x}}\\right)^{${c === 1 ? '' : c}x}`],
        ['Numerador y denominador tienden a potencias de e.', `\\frac{e^{${a * c}}}{e^{${b * c}}} = ${T(exp(num(c * (a - b))))}`]],
      v: { lim: pow(div(add(x, a), add(x, b)), mul(c, x)), a: Infinity },
    };
  }],
  ['lim.e.notables', 'l7', [2], r => {
    const a = r.nz(-12, 12), b = r.nz(-12, 12), log = r.bool(); if (Math.abs(a) === Math.abs(b)) return null;
    const topE = log ? ln(add(1, mul(a, x))) : sub(exp(mul(a, x)), 1), f = div(topE, mul(b, x));
    return {
      k: [a, b, log], q: L(0, T(f)), ans: num(a, b), bad: [num(b, a), num(0), num(1), num(1, b), INF, num(-a, b)],
      hint: log ? 'ln(1 + u)/u → 1 cuando u → 0.' : '(eᵘ − 1)/u → 1 cuando u → 0.',
      steps: [['Usa el límite notable.', log ? '\\lim_{u\\to 0}\\frac{\\ln(1+u)}{u}=1' : '\\lim_{u\\to 0}\\frac{e^u-1}{u}=1'],
        [`Con u = ${a}x, compensa el coeficiente.`, `1\\cdot\\frac{${a}}{${b}} = ${T(num(a, b))}`]],
      v: { lim: f, a: 0 },
    };
  }],

  // ───────── l8 · L'Hôpital
  ['lim.lh.expTaylor', 'l8', [2, 3], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), f = div(add(exp(mul(a, x)), mul(-a, x), -1), mul(b, pow(x, 2)));
    return {
      k: [a, b], q: L(0, T(f)), ans: num(a * a, 2 * b), bad: [num(a * a, b), num(a, 2 * b), num(0), num(1), num(a, b), num(-a * a, 2 * b)],
      hint: 'Sigue siendo 0/0 después de derivar una vez: deriva otra.',
      steps: [['0/0: deriva arriba y abajo por separado.', `\\frac{${T(add(mul(a, exp(mul(a, x))), -a))}}{${T(mul(2 * b, x))}}`],
        ['Aún es 0/0. Deriva otra vez.', `\\frac{${T(mul(a * a, exp(mul(a, x))))}}{${2 * b}}`],
        ['Ahora sí, sustituye x = 0.', T(num(a * a, 2 * b))]],
      v: { lim: f, a: 0 },
    };
  }],
  ['lim.lh.log', 'l8', [1, 2], r => {
    const n = r.int(2, 9), a = r.nz(-9, 9), f = div(mul(a, ln(x)), sub(pow(x, n), 1));
    return {
      k: [n, a], q: L(1, T(f)), ans: num(a, n), bad: [num(n, a), num(0), num(a), num(a, n - 1), DNE, INF],
      hint: 'ln(1) = 0 y 1ⁿ − 1 = 0: puedes usar L’Hôpital.',
      steps: [['Es 0/0. Deriva arriba y abajo.', `\\frac{${a}/x}{${T(mul(n, pow(x, n - 1)))}}`],
        ['Sustituye x = 1.', `\\frac{${a}}{${n}} = ${T(num(a, n))}`]],
      v: { lim: f, a: 1 },
    };
  }],
  ['lim.lh.exps', 'l8', [1, 2], r => {
    const a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.int(1, 9); if (a === b) return null;
    const f = div(sub(exp(mul(a, x)), exp(mul(b, x))), mul(c, x));
    return {
      k: [a, b, c], q: L(0, T(f)), ans: num(a - b, c), bad: [num(0), num(a + b, c), num(b - a, c), num(1, c), DNE, num(a - b)],
      hint: 'La derivada de eᵃˣ es a·eᵃˣ.',
      steps: [['Es 0/0. Deriva arriba y abajo.', `\\frac{${T(sub(mul(a, exp(mul(a, x))), mul(b, exp(mul(b, x)))))}}{${c}}`],
        ['Sustituye x = 0 (cada exponencial vale 1).', `\\frac{${a} - ${sg(b)}}{${c}} = ${T(num(a - b, c))}`]],
      v: { lim: f, a: 0 },
    };
  }],
  ['lim.lh.potencias', 'l8', [1, 2], r => {
    const a = r.pick([1, 2, 3, -1, -2]), m = r.int(2, 7), n = r.int(2, 6); if (m === n || (Math.abs(a) > 2 && m > 5)) return null;
    const f = div(sub(pow(x, m), num(a ** m)), sub(pow(x, n), num(a ** n))), ans = mul(num(m, n), pow(num(a), m - n));
    return {
      k: [a, m, n], q: L(a, T(f)), ans, bad: [num(m, n), num(1), num(0), mul(num(n, m), pow(num(a), m - n)), neg(ans), pow(num(a), m - n), DNE],
      hint: 'Puedes factorizar… o derivar arriba y abajo en un paso.',
      steps: [['Es 0/0. Deriva arriba y abajo.', `\\frac{${T(mul(m, pow(x, m - 1)))}}{${T(mul(n, pow(x, n - 1)))}}`],
        [`Sustituye x = ${a}.`, `\\frac{${m * a ** (m - 1)}}{${n * a ** (n - 1)}} = ${T(ans)}`]],
      v: { lim: f, a },
    };
  }],
  ['lim.lh.infinito', 'l8', [2, 3], r => {
    const n = r.int(1, 5), a = r.nz(-9, 9), b = r.int(1, 6), log = r.bool(), inv = r.bool();
    const slow = log ? ln(x) : pow(x, n), fast = log ? pow(x, n) : exp(mul(b, x));
    const f = inv ? div(mul(a, fast), slow) : div(mul(a, slow), fast), ans = inv ? (a > 0 ? INF : NINF) : num(0);
    return {
      k: [n, a, log ? 0 : b, log, inv], q: L('\\infty', inv || log ? T(f) : `\\frac{${T(mul(a, slow))}}{${T(fast)}}`), ans, choice: true,
      bad: [num(0), INF, NINF, num(a), num(1), num(a, n)],
      hint: 'En la carrera al infinito: logaritmo < potencia < exponencial.',
      steps: [['Es ∞/∞. Puedes derivar arriba y abajo hasta que se resuelva.', '\\ln x \\;\\ll\\; x^n \\;\\ll\\; e^{x}'],
        [inv ? 'Arriba está la función que crece más rápido.' : 'Abajo está la función que crece más rápido.', `\\to ${T(ans)}`]],
      v: { orden: ans },
    };
  }],
];
