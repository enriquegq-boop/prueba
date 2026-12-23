import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/juego.js'; import * as Q from '../src/parques.js'; import * as D from '../src/datos.js'; import { FIGURAS } from '../src/casillas.js';
const mesa = (n = 4, a = {}) => { const e = J.nuevo(); Object.assign(e.ajustes, { modo: 'parques' }, a); for (let i = 0; i < n; i++) e.jugadores.push({ id: 'p' + i, nombre: 'N' + i, color: J.COLORES[i % 12], sexo: 'hm'[i % 2], bebe: true, contacto: true, pareja: null }); J.empezar(e); Q.montar(e); return e; };
const T = e => e.partida.tab, hace = (e, a, quien = '*') => Q.actuar(e, quien, a), uno = l => l[Math.floor(J.suerte() * l.length)];
/** Una jugada válida cualquiera para el momento en que está la mesa. */
function jugada(e) {
  const t = T(e), ev = t.ev, ids = e.jugadores.map(p => p.id); if (t.fase === 'fin') return null; if (t.fase === 'tirar') return { k: 'tirar' }; if (t.fase === 'mover') return { k: 'mover', o: Math.floor(J.suerte() * t.ops.length) };
  switch (ev.t) {
    case 'carta': return { k: uno(['cumplir', 'cumplir', 'cumplir', 'pasar', 'voltear', 'otra']) }; case 'pacto': return { k: uno(['sellar', 'pagar', 'otra']) }; case 'especial': case 'propia': return { k: 'listo' }; case 'ruleta': case 'botella': return { k: 'girar' };
    case 'comida': return { k: 'castigo', v: uno(['bebe', 'carta']) }; case 'bebe': return { k: 'seguir' }; case 'reparte': return { k: 'repartir', v: { [uno(ids.filter(i => i !== ev.id))]: ev.n } };
    case 'nunca': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, J.suerte() < .4 ? 1 : 0])) }; case 'quien': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, uno([...ids, null])])) }; case 'duelo': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, uno(ev.ids)])) };
    case 'bomba': return ev.paso === 'lista' ? { k: 'encender' } : ev.paso === 'explotada' ? { k: 'tenia', id: uno(ids) } : ev.red && J.suerte() < .7 ? { k: 'soltar' } : { k: 'explotar' }; case 'victoria': return ev.deseo ? { k: 'podio' } : { k: 'deseo', v: 2 };
  } throw Error('momento desconocido: ' + ev.t);
}
function sano(e) {
  const t = T(e), m = Q.medida(t.N); if (t.fase !== 'fin') { assert.equal(t.casas.length, t.N, 'sobran o faltan brazos'); assert.equal(t.casillas.length, m.T); assert.deepEqual(t.casas.map(c => c.k), t.casas.map((_, k) => k)); assert.equal(new Set(t.casas.map(c => c.color)).size, t.N); } assert.equal(e.jugadores[e.partida.turno].id, Q.idTurno(t)); assert.ok(e.jugadores.length === t.casas.flatMap(c => c.ids).length);
  for (const f of t.fichas) { assert.ok(Number.isInteger(f.p) && f.p >= -1 && f.p <= m.meta, 'ficha fuera del tablero'); assert.ok(Q.casa(t, f.k)); }
  assert.equal(new Set(t.fichas.map(f => f.i)).size, t.fichas.length); if (t.fase === 'evento') assert.ok(t.ev); if (t.fase === 'tirar' || t.fase === 'mover') assert.ok(!t.ev && !t.podio.includes(t.turno)); if (t.fase === 'mover') assert.ok(t.ops.length > 0 && t.ops.length <= 12);
  if (t.fase !== 'fin') { const r = Q.responden(t); assert.ok(r.every(i => J.persona(e, i)), 'responde alguien que no está: ' + JSON.stringify([r, t.ev])); }
}

test('el tablero está completo y es justo en todos los tamaños', () => {
  J.semilla(1); for (let n = 2; n <= 16; n++) for (let i = 0; i < 30; i++) {
    const e = mesa(n, { fichas: [1, 2, 4][i % 3] }), t = T(e), m = Q.medida(t.N); assert.equal(t.casillas.length, m.T); assert.ok(t.casillas.every(x => D.CASILLAS[x])); assert.equal(t.casas.length, n, 'un brazo por persona'); assert.equal(t.N, n); assert.deepEqual(t.casas.map(c => c.k), t.casas.map((_, k) => k));
    for (let k = 0; k < t.N; k++) { assert.equal(Q.queHay(t, m, k, 0), 'salida'); assert.equal(Q.lugar(m, k, m.T - 1), k * m.A + m.L); assert.equal(new Set(Array.from({ length: m.T }, (_, p) => Q.lugar(m, k, p))).size, m.T); assert.equal(Q.queHay(t, m, k, m.T), 'subida'); assert.equal(Q.queHay(t, m, k, m.meta), 'meta'); }
    assert.equal(t.casillas.filter(x => x === 'salida').length, t.N); assert.equal(t.casillas.filter(x => x === 'seguro').length, t.N); if (n >= 3) for (const k of ['infierno', 'tierra', 'cielo', 'nunca', 'quien', 'ruleta', 'botella', 'bomba', 'duelo', 'todos', 'milagro', 'maldicion', 'mandamiento', 'reparte', 'escalera', 'foso', 'boca']) assert.ok(t.casillas.includes(k), `${k} con ${n}`);
    assert.ok(t.casillas.every((x, j) => x !== t.casillas[(j + 1) % m.T])); assert.equal(new Set(t.casas.map(c => c.color)).size, t.casas.length); assert.equal(new Set(t.casas.map(c => c.figura)).size, t.casas.length); }
  const e = mesa(2); assert.ok(!T(e).casillas.some(x => x === 'botella' || x === 'quien')); const q = mesa(4, { sin: ['bomba', 'trampas'], sorpresas: false }); assert.ok(!T(q).casillas.some(x => ['bomba', 'escalera', 'foso', 'boca', 'duelo', 'maldicion'].includes(x)));
});

test('partidas enteras al azar: siempre terminan y nunca se rompen', () => {
  const largo = {}; for (let s = 1; s <= 240; s++) {
    J.semilla(s); const n = 2 + s % 11, F = [1, 2, 4][s % 3], e = mesa(n, { fichas: F, atrevido: 1 + s % 4, fuerza: s % 4, cara: s % 2 ? 'destino' : 'libre', duplas: s % 5 === 0 }); if (s % 3 === 0) e.jugadores[1].bebe = false; if (s % 4 === 0) e.jugadores[0].contacto = false; if (s % 2) hace(e, { k: 'cel', ids: e.jugadores.slice(1).map(p => p.id) });
    let i = 0, premio = false; for (; i < 60000; i++) { const a = jugada(e); if (!a) break; const antes = T(e).s, fx = hace(e, { ...a, s: antes }); if (fx === null) assert.ok(a.k === 'otra' || (a.k === 'voltear' && T(e).ev.c.volteada), 'acción válida rechazada: ' + JSON.stringify([a, T(e).ev])); else assert.ok(Array.isArray(fx)); if (T(e).ev?.t === 'victoria') premio = true; sano(e); const v = JSON.stringify(Q.vista(e, 'p1')); assert.ok(!/undefined|NaN|\{[jkabt]\d?\}/.test(v)); }
    assert.equal(T(e).fase, 'fin', `semilla ${s} no termina`); assert.ok(premio && T(e).podio.length >= 1); (largo[`${n <= 8 ? n : '9+'}·${F}`] ||= []).push(e.partida.jugadas);
  } globalThis.LARGO = largo;
});

test('votos secretos: nadie los ve antes de tiempo y solo vota quien debe', () => {
  J.semilla(3); const e = mesa(5); hace(e, { k: 'cel', ids: ['p1', 'p2', 'p3'] }); const t = T(e), c = J.nunca(e); t.fase = 'evento'; t.ev = { t: 'nunca', id: Q.idTurno(t), c, votan: e.jugadores.map(p => p.id), votos: {} };
  assert.equal(hace(e, { k: 'votar', v: { p2: 1 } }, 'p1'), null); assert.ok(hace(e, { k: 'votar', v: { p1: 1 } }, 'p1')); assert.equal(hace(e, { k: 'votar', v: { p1: 0 } }, 'p1'), null); assert.equal(hace(e, { k: 'votar', v: { p2: 7 } }, 'p2'), null);
  assert.deepEqual(Q.vista(e, 'p2').tab.ev.votos, { p1: true }); assert.deepEqual(Q.responden(Q.vista(e).tab).sort(), ['p0', 'p2', 'p3', 'p4']); hace(e, { k: 'votar', v: { p2: 0 } }, 'p2'); hace(e, { k: 'votar', v: { p3: 1 } }, 'p3'); assert.equal(t.ev.t, 'nunca'); hace(e, { k: 'votar', v: { p0: 0, p4: 0 } }); assert.equal(t.ev.t, 'bebe'); assert.deepEqual(t.ev.lista.map(x => x.id).sort(), ['p1', 'p3']);
  t.fase = 'evento'; t.ev = { t: 'nunca', id: Q.idTurno(t), c, votan: ['p1', 'p2', 'p3'], votos: {}, secreto: true }; for (const i of ['p1', 'p2', 'p3']) hace(e, { k: 'votar', v: { [i]: i === 'p2' ? 1 : 0 } }, i); assert.match(t.ev.titulo, /^1 de 3/); assert.ok(!('votos' in t.ev)); assert.equal(t.ev.lista.length, 5);
});

test('nadie juega el turno de otra persona ni llega tarde', () => {
  J.semilla(4); const e = mesa(4), t = T(e), yo = Q.idTurno(t), otro = e.jugadores.find(p => p.id !== yo).id; assert.equal(hace(e, { k: 'tirar' }, otro), null); assert.equal(hace(e, { k: 'tirar', s: t.s - 1 }, yo), null); const s = t.s; assert.ok(hace(e, { k: 'tirar', s }, yo)); assert.equal(hace(e, { k: 'tirar', s }, yo), null);
  for (const k of ['quitar', 'entra', 'cel', 'saltar', 'podio', 'explotar', 'constructor', '__proto__', 'toString']) assert.equal(hace(e, { k, id: 'p1', p: { id: 'x' }, ids: [] }, yo), null, k); for (const x of [null, 1, {}, { k: 5 }, { k: 'mover', o: 'x' }, { k: 'votar' }]) assert.equal(hace(e, x, yo), null);
});

test('comer, soplar y salir de la cárcel', () => {
  J.semilla(5); const e = mesa(4), t = T(e), m = Q.medida(4); t.turno = 0; e.partida.turno = 0; const a = t.fichas.find(f => f.k === 0), b = t.fichas.find(f => f.k === 1); let p = 1; while (!['cielo', 'tierra', 'infierno'].includes(Q.queHay(t, m, 0, p + 3))) p++; a.p = p; b.p = (p + 3 - m.A + m.T) % m.T; assert.equal(Q.lugar(m, 1, b.p), Q.lugar(m, 0, p + 3));
  t.dados = [3, 1]; t.ops = Q.opciones(t); t.fase = 'mover'; const come = t.ops.findIndex(o => o.come.length), no = t.ops.findIndex(o => !o.come.length); assert.ok(come >= 0 && no >= 0); const copia = JSON.parse(JSON.stringify(e));
  const fx = hace(e, { k: 'mover', o: come }); assert.ok(fx.some(x => x.f === 'come')); assert.equal(b.p, -1); assert.equal(t.ev.t, 'comida'); assert.equal(t.ev.a, 'p1'); assert.equal(hace(e, { k: 'castigo', v: 'bebe' }, 'p1'), null); hace(e, { k: 'castigo', v: 'carta' }); assert.equal(t.ev.id, 'p1'); assert.equal(hace(e, { k: 'cumplir' }, 'p0'), null); const antes = J.puntos(e, 'p1').hechos; assert.ok(hace(e, { k: 'cumplir' }, 'p1')); assert.equal(J.puntos(e, 'p1').hechos, antes + 1); assert.equal(Q.idTurno(t), 'p1');
  hace(copia, { k: 'mover', o: no }); assert.ok(T(copia).soplo); assert.equal(hace(copia, { k: 'soplar' }, 'p0'), null); assert.ok(hace(copia, { k: 'soplar' }, 'p2')); assert.equal(T(copia).fichas.find(f => f.k === 0).p, -1); assert.equal(hace(copia, { k: 'soplar' }, 'p3'), null);
  let libre = 0, soborno = 0; for (let s = 0; s < 200; s++) { J.semilla(s); const x = mesa(4), y = T(x); for (const f of y.fichas) f.p = -1; const f2 = hace(x, { k: 'tirar' }); if (y.dados[0] === y.dados[1]) { libre++; assert.equal(Q.deCasa(y, y.turno)[0].p, 0); assert.equal(y.fase, 'tirar'); } else { soborno++; assert.ok(y.ev.soborno && f2.some(z => z.f === 'carta')); const k = y.turno; hace(x, { k: 'cumplir' }); assert.equal(Q.deCasa(y, k)[0].p, 0); assert.notEqual(y.turno, k); } } assert.ok(libre > 15 && soborno > 130);
});

test('tres pares seguidos llevan una ficha a las puertas del cielo', () => {
  let vio = 0; for (let s = 1; s < 6000 && vio < 6; s++) { J.semilla(s); const e = mesa(3, { fichas: 2 }), t = T(e), m = Q.medida(t.N), k = t.turno, f = Q.deCasa(t, k)[0], arriba = s % 2; if (arriba) f.p = m.T + 1; t.pares = 2; const fx = hace(e, { k: 'tirar' }); if (!fx.some(x => x.f === 'letrero' && /^Tres pares/.test(x.x))) continue; vio++;
    if (!arriba) { assert.equal(f.p, m.T); assert.notEqual(t.turno, k); continue; } assert.equal(f.p, m.meta); assert.equal(t.ev.t, 'reparte'); assert.equal(hace(e, { k: 'repartir', v: { [t.ev.id]: t.ev.n } }), null); const otro = e.jugadores.find(p => p.id !== t.ev.id).id; assert.equal(hace(e, { k: 'repartir', v: { [otro]: t.ev.n + 1 } }), null); assert.ok(hace(e, { k: 'repartir', v: { [otro]: t.ev.n } })); } assert.equal(vio, 6);
});

test('la bomba salta entre celulares y solo la suelta quien la tiene', () => {
  J.semilla(6); const e = mesa(5); hace(e, { k: 'cel', ids: ['p1', 'p2', 'p3', 'p4'] }); const t = T(e), id = Q.idTurno(t); t.fase = 'evento'; t.ev = { t: 'bomba', id, paso: 'lista', tema: 'x', red: true }; hace(e, { k: 'encender' }); assert.equal(t.ev.tiene, id);
  for (let i = 0; i < 40; i++) { const h = t.ev.tiene, otro = e.jugadores.find(p => p.id !== h).id; assert.equal(hace(e, { k: 'soltar' }, otro), null); const fx = hace(e, { k: 'soltar' }, h); assert.notEqual(t.ev.tiene, h); assert.equal(fx[0].a, t.ev.tiene); } assert.equal(hace(e, { k: 'explotar' }, t.ev.tiene), null); const h = t.ev.tiene; hace(e, { k: 'explotar' }); assert.equal(t.ev.lista[0].id, h);
});

test('gente que entra y sale a media partida', () => {
  for (let s = 1; s <= 160; s++) {
    J.semilla(s); const e = mesa(3 + s % 8, { fichas: 1 + s % 2, duplas: s % 4 === 0 }); let nuevo = 0; hace(e, { k: 'cel', ids: e.jugadores.slice(2).map(p => p.id) });
    for (let i = 0; i < 700; i++) { const z = J.suerte(); if (T(e).fase === 'fin') break; if (z < .03) { const id = uno(e.jugadores).id, n = e.jugadores.length, fx = hace(e, { k: 'quitar', id }); assert.ok(n > 2 ? fx && e.jugadores.length === n - 1 : fx === null); } else if (z < .06) hace(e, { k: 'entra', p: { id: 'x' + nuevo++, nombre: 'Nuevo', color: J.COLORES[0], sexo: 'm', bebe: true, contacto: true, pareja: null } }); else if (z < .08) hace(e, { k: 'saltar' }); else if (z < .1) hace(e, { k: 'soplar' }, uno(e.jugadores).id); else if (z < .12) { const id = uno(e.jugadores).id; hace(e, { k: 'mision', id, a: uno(e.jugadores).id }); } else { const a = jugada(e); if (a) hace(e, a); } sano(e); }
  }
});

test('cambiar la gente con la partida en pausa o terminada no la rompe', () => {
  for (let s = 0; s < 60; s++) {
    J.semilla(s); const e = mesa(4), t = T(e); if (s % 2) { t.fase = 'fin'; t.podio = t.casas.slice(1).map(c => c.k); } J.quitar(e, Q.idTurno(t)); Q.conciliar(e); sano(e); assert.equal(T(e), t, 'con dos casas o más, sigue la misma');
    const f = mesa(3); T(f).cel = ['p0', 'p1']; for (const id of ['p0', 'p1', 'p2'].slice(0, 2 + s % 2)) J.quitar(f, id); for (const id of ['a', 'b']) f.jugadores.push({ id, nombre: id, color: '#123', sexo: 'm' }); const antes = T(f); Q.conciliar(f); sano(f); assert.notEqual(T(f), antes); assert.equal(T(f).fase, 'tirar'); assert.deepEqual(T(f).cel, []); Q.vista(f, 'a');
  }
});
test('un voto que llega tarde no hace nada', () => {
  const e = mesa(3), t = T(e); t.fase = 'evento'; t.ev = { t: 'bebe', id: Q.idTurno(t), lista: [], votos: { p0: 1 } }; assert.equal(hace(e, { k: 'votar', v: { p1: 1 } }, 'p1'), null); assert.equal(hace(e, { k: 'revelar' }, Q.idTurno(t)), null);
});
test('sacar a quien tiene el turno puede terminar la partida sin dejarla rota', () => {
  for (let s = 0; s < 40; s++) { J.semilla(s); const e = mesa(4), t = T(e), yo = t.turno; t.podio = t.casas.filter(c => c.k !== yo).slice(0, 2).map(c => c.k); assert.ok(hace(e, { k: 'quitar', id: Q.idTurno(t) })); assert.equal(t.fase, 'fin'); sano(e); assert.ok(Q.vista(e, null) && Q.vista(e, e.jugadores[0].id) && Q.clasificacion(t).length === 3); }
});
test('si se jugó otra cosa y cambió la gente, el tablero se pone al día', () => {
  J.semilla(7); const e = mesa(4); J.quitar(e, 'p1'); e.jugadores.push({ id: 'z', nombre: 'Zoe', color: '#111', sexo: 'm' }); Q.conciliar(e); sano(e); assert.deepEqual(T(e).casas.flatMap(c => c.ids).sort(), ['p0', 'p2', 'p3', 'z']);
});

test('la vista no lleva nada privado', () => {
  J.semilla(8); const e = mesa(4); e.jugadores[0].gusto = 't'; e.jugadores[0].contacto = false; hace(e, { k: 'cel', ids: ['p1', 'p2'] }); const v = Q.vista(e, 'p1'), s = JSON.stringify(v); assert.ok(!/gusto|contacto|sexo|pareja|misiones/.test(s)); assert.ok(v.mision.x && v.mision.x !== Q.vista(e, 'p2').mision.x); assert.equal(Q.vista(e).mision, null);
  assert.equal(hace(e, { k: 'mision', id: 'p1', a: 'p2' }, 'p1'), null); e.partida.jugadas += 2; const antes = v.mision.x; assert.equal(hace(e, { k: 'mision', id: 'p1', a: 'p2' }, 'p2'), null); assert.ok(hace(e, { k: 'mision', id: 'p1', a: 'p2' }, 'p1')); assert.notEqual(Q.vista(e, 'p1').mision.x, antes);
});

test('los textos del tablero caben y se entienden', () => { for (const x of [...D.MISIONES, ...D.DESEOS, D.LIBRE]) assert.ok(x.length <= 90, x); for (const c of Object.values(D.CASILLAS)) assert.ok(c.nombre.length <= 18 && c.nota.length <= 48, c.nota); assert.equal(new Set(D.MISIONES).size, D.MISIONES.length); });
test('la figura que alguien eligió no se la lleva otra persona', () => { const e = mesa(5); e.jugadores[4].figura = 0; e.jugadores[3].figura = 0; Q.montar(e); const f = T(e).casas.map(c => c.figura); assert.equal(f[3], 0); assert.equal(new Set(f).size, 5); assert.ok(f.every(x => x >= 0 && x < FIGURAS.length)); e.jugadores[3].figura = 6; Q.montar(e); assert.equal(T(e).casas[4].figura, 0); assert.equal(T(e).casas[3].figura, 6); });
