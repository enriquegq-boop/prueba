import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/juego.js'; import * as D from '../src/datos.js';
const mesa = (n = 5, a = {}) => { const e = J.nuevo(); Object.assign(e.ajustes, a); for (let i = 0; i < n; i++) e.jugadores.push({ id: 'p' + i, nombre: 'N' + i, color: '#000', bebe: true, contacto: true, pareja: null }); J.empezar(e); return e; };
const listas = { ...Object.fromEntries(J.REINOS.flatMap(m => ['pregunta', 'reto'].map(l => [m + l, D.MAZOS[m][l]]))), nunca: D.NUNCA, quien: D.QUIEN, pacto: D.PACTOS, bomba: D.BOMBA };

test('contenido: niveles, etiquetas y sin repetidos', () => {
  const todo = [];
  for (const [k, l] of Object.entries(listas)) for (const n of [1, 2, 3, 4]) assert.ok(l.filter(c => c[0] === n).length >= 6, `${k} nivel ${n}`);
  for (const l of Object.values(listas)) for (const [n, t, g] of l) { assert.match(g || '', /^[bcrf]*$/); assert.ok(t.length <= 130, t); assert.ok(!/\{(?!t[1-3]\}|[jkab]\})/.test(t), t); todo.push(t.toLowerCase()); }
  assert.equal(new Set(todo).size, todo.length);
  // Todo reto que habla de besar, morder o tocar a alguien lleva su etiqueta
  for (const m of J.REINOS) for (const [, t, g] of D.MAZOS[m].reto) if (/\{j\}/.test(t) && /(un beso|beso de|besa a|muérdele|masaje|abraza|piernas de|al oído|susúrrale)/i.test(t)) assert.match(g, /[bc]/, t);
});
test('ninguna carta sale con marcas sin rellenar ni repite antes de agotarse', () => {
  J.semilla(7);
  for (const atrevido of [1, 2, 3, 4]) { const e = mesa(5, { atrevido, besos: true, ropa: true, fuerza: 3 });
    for (let i = 0; i < 400; i++) { const m = J.REINOS[i % 3], c = J.carta(e, m), yo = J.actual(e); for (const l of [c.pregunta, c.reto]) { assert.ok(!/[{}]|undefined|alguien\b.*\{/.test(l.texto), l.texto); assert.ok(l.nivel <= atrevido); assert.ok(l.con !== yo.id); } for (const f of ['nunca', 'quien', 'botella']) assert.ok(!/[{}]|undefined/.test(J[f](e).texto)); J.siguiente(e); } }
  const e = mesa(4, { atrevido: 1, celular: true }), vistas = new Set(), total = D.MAZOS.cielo.pregunta.filter(c => c[0] === 1).length;
  for (let i = 0; i < total; i++) { const c = J.carta(e, 'cielo').pregunta.texto.replace(/N\d/g, '#'); assert.ok(!vistas.has(c)); vistas.add(c); }
});
test('los límites se respetan siempre', () => {
  J.semilla(3); const e = mesa(6, { atrevido: 4, besos: true, ropa: true });
  e.jugadores[0].contacto = false; J.emparejar(e, 'p1', 'p2');
  for (let i = 0; i < 3000; i++) { const yo = J.actual(e), c = J.carta(e, J.REINOS[i % 3]).reto;
    if (/[bc]/.test(c.tags)) { assert.notEqual(yo.id, 'p0'); assert.notEqual(c.con, 'p0'); if (yo.id === 'p1') assert.ok(!c.con || c.con === 'p2'); else if (yo.id !== 'p2') assert.ok(!['p1', 'p2'].includes(c.con)); }
    const b = J.botella(e); if (/[bc]/.test(b.tags)) { assert.ok(yo.id !== 'p0' && b.con !== 'p0'); if (yo.id === 'p1') assert.equal(b.con, 'p2'); }
    J.siguiente(e); }
  for (const [quita, tag] of [['besos', 'b'], ['contacto', 'c'], ['ropa', 'r'], ['celular', 'f']]) { const x = mesa(4, { atrevido: 4, besos: true, ropa: true, [quita]: false }); for (let i = 0; i < 600; i++) { assert.ok(!J.carta(x, J.REINOS[i % 3]).reto.tags.includes(tag)); J.siguiente(x); } }
});
test('dos personas, una sin contacto: siempre hay carta', () => { J.semilla(1); const e = mesa(2, { atrevido: 4, besos: true, celular: false }); e.jugadores[1].contacto = false; for (let i = 0; i < 300; i++) { const c = J.carta(e, J.REINOS[i % 3]); assert.ok(c.reto.texto && !/alguien$/.test(c.reto.texto)); J.botella(e); J.siguiente(e); } });
test('tragos: tope de seis, castigo sin alcohol y aviso de agua', () => {
  for (const f of [0, 1, 2, 3]) for (const b of [1, 2, 3]) assert.ok(J.cantidad(b, f) >= 1 && J.cantidad(b, f) <= 6);
  assert.ok(J.beber(mesa(3, { fuerza: 0 }), 'p0', 3).castigo); const s = mesa(3); s.jugadores[0].bebe = false; assert.ok(J.beber(s, 'p0', 3).castigo); assert.equal(J.puntos(s, 'p0').tragos, 0);
  const e = mesa(3); let avisos = 0; for (let i = 0; i < 12; i++) if (J.beber(e, 'p1', 3).agua) avisos++; assert.ok(avisos >= 3);
  const f = mesa(4); for (let i = 0; i < J.cadaAgua(f); i++) J.siguiente(f); assert.ok(J.tocaAgua(f)); J.aplicar(f, { tipo: 'agua' }); assert.ok(!J.tocaAgua(f));
});
test('escudo, maldiciones, duelo y salir a media partida', () => {
  const e = mesa(3); J.aplicar(e, { tipo: 'milagro' }); assert.deepEqual(J.pasar(e, { mazo: 'infierno' }), { escudo: true }); assert.ok(J.pasar(e, { mazo: 'infierno' }).n > 0);
  J.aplicar(e, { tipo: 'maldicion', texto: 'x' }); for (let i = 0; i < 6; i++) { assert.equal(e.partida.maldiciones.length, 1); J.siguiente(e); } J.siguiente(e); assert.equal(e.partida.maldiciones.length, 0);
  J.semilla(2); const d = J.especial(e, 'duelo'); assert.notEqual(d.rival, J.actual(e).id); assert.ok(J.aplicar(e, d, d.rival).n);
  const x = mesa(4); x.partida.turno = 3; J.quitar(x, 'p3'); assert.equal(J.actual(x).id, 'p0'); x.partida.turno = 2; J.quitar(x, 'p0'); assert.equal(J.actual(x).id, 'p2');
});
test('cartas propias: entran, se comparten y rechazan basura', () => {
  J.semilla(5); const e = mesa(3, { atrevido: 1, soloPropias: true }); e.propias.push({ id: 'z', tipo: 'carta', mazo: 'cielo', nivel: 1, pregunta: 'Mía ñ 🔥', reto: '' }, { id: 'y', tipo: 'nunca', nivel: 1, texto: 'Yo nunca he volado.' });
  assert.equal(J.carta(e, 'cielo').pregunta.texto, 'Mía ñ 🔥'); assert.ok(J.carta(e, 'cielo').reto.texto.length > 5); assert.equal(J.nunca(e).texto, 'Yo nunca he volado.');
  const o = mesa(3), c = J.exportar(e); assert.equal(J.importar(o, 'mira ' + c + ' jaja'), 2); assert.equal(J.importar(o, c), 0); assert.equal(o.propias[0].pregunta, 'Mía ñ 🔥'); assert.equal(J.importar(o, 'hola'), -1); assert.equal(J.importar(o, 'PURGATORIO1:abcd'), -1);
});
test('juicio final', () => { const e = mesa(3); for (let i = 0; i < 9; i++) { J.cumplir(e, { mazo: ['cielo', 'tierra', 'infierno'][i % 3] }); J.siguiente(e); } const r = J.juicio(e); assert.deepEqual(r.gente.map(p => p.reino), ['cielo', 'tierra', 'infierno']); });
