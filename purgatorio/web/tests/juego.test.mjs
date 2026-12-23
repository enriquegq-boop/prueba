import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/juego.js'; import * as D from '../src/datos.js'; import * as P from '../src/datos-panas.js';
const mesa = (n = 5, a = {}) => { const e = J.nuevo(); Object.assign(e.ajustes, a); for (let i = 0; i < n; i++) e.jugadores.push({ id: 'p' + i, nombre: 'N' + i, color: '#000', bebe: true, contacto: true, pareja: null }); J.empezar(e); return e; };
const listas = { ...Object.fromEntries(J.REINOS.flatMap(m => ['pregunta', 'reto'].map(l => [m + l, D.MAZOS[m][l]]))), nunca: D.NUNCA, quien: D.QUIEN, pacto: D.PACTOS, bomba: D.BOMBA };

test('contenido: niveles, etiquetas y sin repetidos', () => {
  const todo = [];
  for (const [k, l] of Object.entries(listas)) for (const n of [1, 2, 3, 4]) assert.ok(l.filter(c => c[0] === n).length >= 6, `${k} nivel ${n}`);
  for (const l of Object.values(listas)) for (const [n, t, g] of l) { assert.match(g || '', /^[bcrfqt]*$/); assert.ok(t.length <= 115, t); assert.ok(!/\{(?!t[1-3]\}|[jkab]\})/.test(t), t); todo.push(t.toLowerCase()); }
  assert.equal(new Set(todo).size, todo.length);
  // Todo reto que habla de besar, morder o tocar a alguien lleva su etiqueta
  for (const m of J.REINOS) for (const [, t, g] of D.MAZOS[m].reto) if (/\{j\}/.test(t) && /(un beso|beso de|besa a|bésa|besos|labios|lengua|chup|muerde|muérdele|nalgada|abraza|piernas de|encima de|al oído|el cuello de|ombligo|a solas)/i.test(t)) assert.match(g, /[bc]/, t);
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
test('los especiales siguen el nivel y no repiten texto', () => {
  const l = [D.MALDICIONES, D.MANDAMIENTOS, D.DUELOS, D.TODOS, D.MILAGROS, D.AGUA].flat(); assert.equal(new Set(l.map(c => c[1])).size, l.length);
  J.semilla(9); const e = mesa(4, { atrevido: 1 }), suaves = l.filter(c => c[0] === 1).length; assert.ok(suaves > 20);
  for (let i = 0; i < 400; i++) for (const t of ['maldicion', 'mandamiento', 'duelo', 'todos']) { const x = J.especial(e, t).texto; assert.ok(!/[{}]|undefined|orgasmo|porno|gemid|sexual/i.test(x), x); }
});
test('el infierno siempre pega fuerte', () => { J.semilla(4); for (const atrevido of [2, 3, 4]) { const e = mesa(5, { atrevido }); for (let i = 0; i < 300; i++) { const c = J.carta(e, 'infierno'); assert.ok(c.pregunta.nivel >= atrevido - 1 && c.reto.nivel >= atrevido - 1); J.siguiente(e); } } });
test('un reto de tres respeta los límites de la tercera persona', () => { J.semilla(6); const e = mesa(4, { atrevido: 4 }); e.jugadores[3].contacto = false; let n = 0; for (let i = 0; i < 4000; i++) { const yo = J.actual(e), r = J.carta(e, 'infierno').reto; if (/^Beso de tres/.test(r.texto)) { n++; assert.ok(yo.id !== 'p3' && !r.texto.includes('N3')); } J.siguiente(e); } assert.ok(n > 10); });
test('besos, contacto y coqueteo solo entre quienes combinan', () => {
  J.semilla(8); const con = (l, a = {}) => { const e = mesa(l.length, { atrevido: 4, ...a }); l.forEach((s, i) => { e.jugadores[i].sexo = s; }); return e; };
  const CALIENTE = /(bes[ao]|besar|nalgada|encima de|lengua|muerde|chup|coquet|desp[ie]rt|postre|sexy|en la cama|permiso|elevador|hasta el amanecer|lo más sucio|porno|decisión de tus manos|a solas con)[^.]*N\d|N\d[^.]*(te haga un chupetón|en la cama)/i;
  const ve = (e, vueltas = 1500) => { let n = 0; for (let i = 0; i < vueltas; i++) { const yo = J.actual(e); for (const l of [J.carta(e, J.REINOS[i % 3]).pregunta, J.carta(e, J.REINOS[i % 3]).reto, J.botella(e)]) { const otro = l.con && J.persona(e, l.con); if (/[bcqt]/.test(l.tags)) { n++; if (otro) assert.ok(J.combinan(yo, otro), l.texto); } else if (otro && !J.combinan(yo, otro)) assert.ok(!CALIENTE.test(l.texto), l.texto); } J.siguiente(e); } return n; };
  assert.equal(ve(con(['h', 'h', 'h', 'h'])), 0); assert.ok(!J.hayQuimica(con(['h', 'h']))); assert.ok(ve(con(['h', 'm', 'h', 'm', 'h'])) > 500);
  const g = con(['h', 'h', 'm']); g.jugadores[0].gusto = g.jugadores[1].gusto = 'h'; assert.ok(ve(g) > 300); assert.ok(!J.combinan(g.jugadores[0], g.jugadores[2]));
  const u = con(['h', 'h', 'm']); u.jugadores[0].gusto = 't'; assert.ok(!J.combinan(u.jugadores[0], u.jugadores[1]) && J.combinan(u.jugadores[0], u.jugadores[2]));
  const p = con(['h', 'h', 'm']); J.emparejar(p, 'p0', 'p1'); assert.ok(J.candidatos(p, p.jugadores[0], 'b').every(x => x.id === 'p1') && J.candidatos(p, p.jugadores[0], 'b').length === 1);
  const t = con(['h', 'm', 'm', 'h']); for (let i = 0; i < 3000; i++) { assert.ok(!/^Beso de tres/.test(J.carta(t, 'infierno').reto.texto)); J.siguiente(t); }
});
test('solo mis cartas: si ninguna sirve, usa las de la app', () => { const e = mesa(3, { soloPropias: true, atrevido: 1, besos: false }); e.propias.push({ id: 'a', tipo: 'carta', mazo: 'cielo', nivel: 4, pregunta: '', reto: 'x', tags: 'b' }, { id: 'b', tipo: 'nunca', nivel: 4, texto: 'z' }, { id: 'c', tipo: 'quien', nivel: 4, texto: 'z' }); assert.ok(J.carta(e, 'cielo').reto.texto.length > 5 && J.nunca(e).texto && J.quien(e).texto); });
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

test('el cronómetro entiende segundos y minutos', () => {
  for (const [t, s] of [['Aguanta 20 segundos.', 20], ['Un minuto a solas.', 60], ['Tienes dos minutos.', 120], ['Enciérrate durante 5 minutos.', 300], ['Bebe 3 tragos.', 0]]) assert.equal(J.segundos(t), s, t);
});

test('panas: textos cortos, sin repetir y sin nada atrevido', () => {
  const l = [...J.REINOS.flatMap(m => [...P.PANAS[m].pregunta, ...P.PANAS[m].reto]), ...P.PACTOS, ...P.DUELOS], ya = new Set(Object.values(listas).flat().map(c => c[1].toLowerCase()));
  assert.equal(new Set(l.map(c => c[1].toLowerCase())).size, l.length);
  for (const [n, t, g] of l) { assert.equal(n, 1); assert.match(g, /^[phm][afr]?$/, t); assert.ok(t.length <= 115, `${t.length} ${t}`); assert.ok(!ya.has(t.toLowerCase())); assert.ok(!/\{(?!t[1-3]\}|[jkab]\})/.test(t), t); assert.ok(!/\bbes(a|o|os|ar)\b|sexy|sexo|desnud|sin ropa|cama|nalga|lengua|coquet|gem[ií]|calient|orgasm|excit/i.test(t), t); if (/abra[zc]|peine|peinado|espalda con espalda/i.test(t)) assert.match(g, /a/, t); }
  for (const s of ['h', 'm']) for (const m of J.REINOS) for (const k of ['pregunta', 'reto']) assert.ok(P.PANAS[m][k].filter(c => c[2][0] === 'p' || c[2][0] === s).length >= 8);
  for (const m of J.REINOS) for (const k of ['pregunta', 'reto']) for (const c of P.PANAS[m][k]) assert.ok(c[1].includes('{j}'), c[1]);
});
test('a un hombre le salen hombres y a una mujer mujeres, solo como panas, en todos los juegos', () => {
  const con = (l, a = {}) => { const e = mesa(l.length, { atrevido: 4, ...a }); l.forEach((s, i) => { e.jugadores[i].sexo = s; }); return e; };
  J.semilla(11); const suyos = { h: new Set(P.PACTOS.concat(P.DUELOS).filter(c => c[2][0] === 'm').map(c => c[1].slice(-30))), m: new Set(P.PACTOS.concat(P.DUELOS).filter(c => c[2][0] === 'h').map(c => c[1].slice(-30))) };
  const cuenta = e => { const n = { carta: 0, total: 0, pacto: 0, duelo: 0, h: 0, m: 0 }, duelos = P.DUELOS.map(c => c[1]); for (let i = 0; i < 1500; i++) { const yo = J.actual(e), c = J.carta(e, J.REINOS[i % 3]);
    for (const l of [c.pregunta, c.reto]) { n.total++; if (!l.titulo) continue; n.carta++; n[yo.sexo]++; const j = J.persona(e, l.con); assert.ok(J.panas(yo, j), l.texto); assert.equal(/amigas/.test(l.titulo), yo.sexo === 'm'); assert.ok(!/[bcq]/.test(l.tags)); if (/a/.test(l.tags)) assert.ok(yo.contacto !== false && j.contacto !== false && e.ajustes.contacto); if (l.y) assert.ok(J.panas(yo, J.persona(e, l.y))); }
    const b = J.botella(e); if (/ de /.test(b.titulo)) { n.pacto++; assert.ok(J.panas(yo, J.persona(e, b.con))); for (const s of suyos[yo.sexo]) assert.ok(!b.texto.endsWith(s)); } const d = J.especial(e, 'duelo'); if (duelos.some(t => d.texto.endsWith(t))) { n.duelo++; assert.ok(J.panas(yo, J.persona(e, d.rival))); for (const s of suyos[yo.sexo]) assert.ok(!d.texto.endsWith(s)); } J.siguiente(e); } return n; };
  const mixta = cuenta(con(['h', 'm', 'h', 'm', 'h'])); assert.ok(mixta.carta / mixta.total > .2 && mixta.carta / mixta.total < .45 && mixta.h > 200 && mixta.m > 100 && mixta.pacto > 50 && mixta.duelo > 50, JSON.stringify(mixta));
  assert.ok(cuenta(con(['h', 'h', 'h', 'h'])).carta > 900); assert.ok(cuenta(con(['h', 'h', 'h', 'h'], { contacto: false, celular: false })).carta > 900);
  const z = con(['h', 'h', 'm', 'h']); z.jugadores[1].contacto = false; assert.ok(cuenta(z).carta > 300);
  const s = cuenta(con(['h', 'm'])); assert.equal(s.carta + s.pacto + s.duelo, 0); assert.ok(!J.hayPanas(con(['h', 'm', 'x', 'x'])) && J.hayPanas(con(['h', 'm', 'h'])));
  const p = con(['h', 'h', 'm']); J.emparejar(p, 'p0', 'p1'); assert.equal(cuenta(p).carta, 0);
});
test('entre dos hombres o dos mujeres ningún duelo sale subido de tono', () => {
  J.semilla(12); const e = mesa(3, { atrevido: 4 }), subidos = D.DUELOS.filter(c => c[0] > 1).map(c => c[1]); let otros = 0; ['h', 'h', 'm'].forEach((s, i) => { e.jugadores[i].sexo = s; });
  for (let i = 0; i < 1500; i++) { const d = J.especial(e, 'duelo'), hay = subidos.some(t => d.texto.endsWith(t)); if (J.panas(J.actual(e), J.persona(e, d.rival))) assert.ok(!hay, d.texto); else otros += hay; J.siguiente(e); } assert.ok(otros > 100);
  assert.equal(J.rellenar('{a} y {b} brindan.', 1, { a: 'Mateo', b: 'Icar' }), 'Mateo e Icar brindan.'); assert.equal(J.rellenar('{a} y {b} brindan.', 1, { a: 'Icar', b: 'Mateo' }), 'Icar y Mateo brindan.');
});
