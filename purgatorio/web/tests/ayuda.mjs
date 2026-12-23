// Lo que comparten las pruebas del parqués: una mesa armada, una jugada cualquiera y la revisión de que nada quedó roto.
import assert from 'node:assert/strict';
import * as J from '../src/juego.js'; import * as Q from '../src/parques.js'; 
export const mesa = (n = 4, a = {}) => { const e = J.nuevo(); Object.assign(e.ajustes, { modo: 'parques' }, a); for (let i = 0; i < n; i++) e.jugadores.push({ id: 'p' + i, nombre: 'N' + i, color: J.COLORES[i % 12], sexo: 'hm'[i % 2], bebe: true, contacto: true, pareja: null }); J.empezar(e); Q.montar(e); return e; };
export const T = e => e.partida.tab, hace = (e, a, quien = '*') => Q.actuar(e, quien, a), uno = l => l[Math.floor(J.suerte() * l.length)];
/** Una jugada válida cualquiera para el momento en que está la mesa. */
export function jugada(e) {
  const t = T(e), ev = t.ev, ids = e.jugadores.map(p => p.id); if (t.fase === 'fin') return null; if (t.fase === 'tirar') return { k: 'tirar' }; if (t.fase === 'mover') return { k: 'mover', o: Math.floor(J.suerte() * t.ops.length) };
  switch (ev.t) {
    case 'carta': { const l = Q.vista(e).tab.ev.relevos; if (l.length && J.suerte() < .3) return { k: 'relevo', a: uno(l) }; return { k: uno(['cumplir', 'cumplir', 'cumplir', 'pasar', 'voltear', 'otra']) }; }
    case 'dilema': if (ev.paso === 'hace') return J.suerte() < .1 ? { k: 'otra' } : { k: 'hecho', v: J.suerte() < .7 ? 1 : 0 }; if (J.suerte() < .1) return { k: 'diablo' }; return { k: 'elegir', v: Object.fromEntries(ev.ids.filter(() => J.suerte() < .8).map(i => [i, uno(ev.ops)])) };
    case 'traicion': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, J.suerte() < .4 ? 1 : 0])) }; case 'mente': { const x = J.suerte() < .5 ? 0 : null; return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, x ?? Math.floor(J.suerte() * ev.ops.length)])) }; } case 'pacto': return { k: uno(['sellar', 'pagar', 'otra']) }; case 'especial': case 'propia': return { k: 'listo' }; case 'ruleta': case 'botella': return { k: 'girar' };
    case 'comida': return { k: 'castigo', v: uno(['bebe', 'carta']) }; case 'bebe': return { k: 'seguir' }; case 'reparte': return { k: 'repartir', v: { [uno(ids.filter(i => i !== ev.id))]: ev.n } };
    case 'nunca': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, J.suerte() < .4 ? 1 : 0])) }; case 'quien': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, uno([...ids, null])])) }; case 'duelo': return { k: 'votar', v: Object.fromEntries(ev.votan.map(i => [i, uno(ev.ids)])) };
    case 'bomba': return ev.paso === 'lista' ? { k: 'encender' } : ev.paso === 'explotada' ? { k: 'tenia', id: uno(ids) } : ev.red && J.suerte() < .7 ? { k: 'soltar' } : { k: 'explotar' }; case 'victoria': return ev.deseo ? { k: 'podio' } : { k: 'deseo', v: 2 };
  } throw Error('momento desconocido: ' + ev.t);
}
export function sano(e) {
  const t = T(e), m = Q.medida(t.N); if (t.fase !== 'fin') { assert.equal(t.casas.length, t.N, 'sobran o faltan brazos'); assert.equal(t.casillas.length, m.T); assert.deepEqual(t.casas.map(c => c.k), t.casas.map((_, k) => k)); assert.equal(new Set(t.casas.map(c => c.color)).size, t.N); } assert.equal(e.jugadores[e.partida.turno].id, Q.idTurno(t)); assert.ok(e.jugadores.length === t.casas.flatMap(c => c.ids).length);
  for (const f of t.fichas) { assert.ok(Number.isInteger(f.p) && f.p >= -1 && f.p <= m.meta, 'ficha fuera del tablero'); assert.ok(Q.casa(t, f.k)); }
  assert.equal(new Set(t.fichas.map(f => f.i)).size, t.fichas.length); if (t.fase === 'evento') assert.ok(t.ev); if (t.fase === 'tirar' || t.fase === 'mover') assert.ok(!t.ev && !t.podio.includes(t.turno)); if (t.fase === 'mover') assert.ok(t.ops.length > 0 && t.ops.length <= 12);
  if (t.fase !== 'fin') { const r = Q.responden(t); assert.ok(r.every(i => J.persona(e, i)), 'responde alguien que no está: ' + JSON.stringify([r, t.ev])); }
}
/** Lleva una ficha a una casilla de ese tipo y abre su juego. */
export const momento = (e, tipo) => { const t = T(e), f = Q.deCasa(t, t.turno)[0], m = Q.medida(t.N); t.casillas = t.casillas.map(x => x === 'salida' || x === 'seguro' ? x : tipo); f.p = 1; while (Q.queHay(t, m, t.turno, f.p + 1) !== tipo) f.p++; t.dados = [1, 6]; t.ops = Q.opciones(t); t.fase = 'mover'; hace(e, { k: 'mover', o: t.ops.findIndex(o => o.d === 1) }); return t.ev; };
