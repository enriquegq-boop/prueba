import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/juego.js'; import * as Q from '../src/parques.js'; import { Sala, nombreLimpio, persona, codigoNuevo } from '../src/sala.js';

/** Una sala con la red de mentira: guarda lo que recibiría cada celular. */
function monta(n = 3, juega = true) {
  const e = J.nuevo(); e.ajustes.modo = 'parques'; for (let i = 0; i < n; i++) e.jugadores.push({ id: 'p' + i, nombre: 'N' + i, color: J.COLORES[i], sexo: 'hm'[i % 2], bebe: true, contacto: true, pareja: null }); if (juega) { J.empezar(e); Q.montar(e); }
  const buzon = {}, cortadas = [], avisos = [], caras = []; const s = new Sala({ e: () => e, jugada: (a, q = '*') => { const fx = Q.actuar(e, q, a); if (fx) s.difunde(fx); return fx; }, cambio() {}, enMesa: () => true, avisar: x => avisos.push(x), reaccion: (k, id) => caras.push([k, id]), manda: (c, t) => (buzon[c] ||= []).push(JSON.parse(t)), corta: c => { cortadas.push(c); s.cierra(c); } });
  const di = (c, m) => s.mensaje(c, typeof m === 'string' ? m : JSON.stringify(m)), ult = c => buzon[c]?.[buzon[c].length - 1]; return { e, s, buzon, cortadas, avisos, caras, di, ult, entra: (c, id) => { s.abre(c); di(c, { t: 'hola' }); di(c, { t: 'soy', id }); return ult(c); } };
}

test('entrar, elegir nombre y volver con la misma llave', () => {
  const { e, s, di, ult, entra } = monta(); s.abre(1); di(1, { t: 'hola' }); assert.equal(ult(1).t, 'sala'); assert.equal(ult(1).tu, null); assert.equal(ult(1).gente.length, 3); di(1, { t: 'soy', id: 'p1' }); const m = ult(1); assert.equal(m.t, 'e'); assert.ok(m.k.length === 24); assert.deepEqual(e.partida.tab.cel, ['p1']);
  assert.equal(entra(2, 'p1').t, 'sala', 'nadie toma un lugar ocupado'); assert.equal(ult(2).tu, null); s.cierra(1); assert.deepEqual(e.partida.tab.cel, ['p1'], 'espera un poco a quien se cae'); s.abre(3); di(3, { t: 'hola', k: m.k }); assert.equal(ult(3).t, 'e'); assert.deepEqual(e.partida.tab.cel, ['p1']);
  s.abre(4); di(4, { t: 'hola', k: '__proto__' }); assert.equal(ult(4).t, 'sala'); s.abre(5); di(5, { t: 'hola', k: m.k }); assert.equal(ult(3).t, 'otra', 'la pestaña vieja se cierra'); assert.equal(ult(5).t, 'e'); s.termina();
});

test('entra gente nueva antes y durante la partida, con nombres limpios', () => {
  const a = monta(2, false); a.s.abre(1); a.di(1, { t: 'nuevo', p: { nombre: '  <b>Ana\u202e María de los Ángeles</b> ', sexo: 'm', figura: 3 } }); const p = a.e.jugadores[2]; assert.ok(p.nombre.length <= 16 && !/[<>\u202e]/.test(p.nombre)); assert.equal(p.sexo, 'm'); assert.equal(p.figura, 3); assert.equal(a.ult(1).tu, p.id); assert.equal(a.ult(1).fase, 'espera');
  a.s.abre(2); a.di(2, { t: 'nuevo', p: { nombre: 'n0', sexo: 'zz', figura: 99 } }); assert.equal(a.e.jugadores[3].nombre, 'n0 2'); assert.equal(a.e.jugadores[3].sexo, 'x'); assert.ok(!('figura' in a.e.jugadores[3])); a.s.abre(3); a.di(3, { t: 'nuevo', p: { nombre: '   ' } }); assert.equal(a.ult(3).t, 'no'); a.di(3, { t: 'nuevo' }); assert.equal(a.ult(3).t, 'no'); assert.equal(a.e.jugadores.length, 4);
  const b = monta(3); b.s.abre(1); b.di(1, { t: 'nuevo', p: { nombre: 'Tarde', sexo: 'h' } }); assert.equal(b.e.jugadores.length, 4); assert.equal(b.ult(1).t, 'e'); assert.ok(b.e.partida.tab.cel.includes(b.e.jugadores[3].id)); assert.ok(b.e.partida.tab.casas.some(c => c.ids.includes(b.e.jugadores[3].id))); a.s.termina(); b.s.termina();
  const lleno = J.nuevo(); lleno.jugadores = Array.from({ length: 16 }, (_, i) => ({ id: 'x' + i, nombre: 'x' + i, color: '#000' })); assert.equal(persona(lleno, { nombre: 'Uno más' }), null); assert.equal(nombreLimpio(null), ''); assert.match(codigoNuevo(), /^[A-Z]{4}$/);
});

test('cada celular solo juega por su dueño y lo inválido no rompe nada', () => {
  J.semilla(4); const { e, s, di, ult, entra, cortadas, caras } = monta(3), t = () => e.partida.tab, turno = Q.idTurno(t()), otro = e.jugadores.find(p => p.id !== turno).id; entra(1, turno); entra(2, otro);
  const antes = JSON.stringify(t()); di(2, { t: 'a', a: { k: 'tirar' } }); assert.equal(JSON.stringify(t()), antes, 'no puede tirar por otra persona'); assert.equal(ult(2).t, 'e');
  for (const a of [{ k: 'explotar' }, { k: 'quitar', id: turno }, { k: 'entra', p: { id: 'z', nombre: 'z' } }, { k: 'cel', ids: [] }, { k: 'podio' }, { k: 'sigue' }, { k: 'saltar' }, { k: 'constructor' }, { k: '__proto__' }, { k: null }, null, 7, 'tirar', []]) di(2, { t: 'a', a }); for (const x of ['', '{', 'null', '7', '[]', '{"t":"a"}', '{"t":"yo"}', '{"t":"r","k":"x"}', '{"t":"r","k":99}', '{"t":"soy"}', '{"t":"nuevo","p":7}', 'x'.repeat(5000)]) di(2, x); assert.equal(JSON.stringify(t()), antes); assert.equal(caras.length, 0);
  di(1, { t: 'a', a: { k: 'tirar', s: t().s } }); assert.notEqual(JSON.stringify(t()), antes); assert.ok(ult(2).fx.some(f => f.f === 'dados'), 'los demás ven los dados'); di(2, { t: 'r', cara: 2 }); assert.deepEqual(caras, [[2, otro]]); assert.deepEqual(ult(1), { t: 'r', cara: 2, id: otro }, 'sin k: ese campo es la llave del lugar');
  di(2, { t: 'yo', p: { bebe: false, contacto: false, gusto: 't', sexo: 'q', pareja: 'p0', id: 'p0' } }); const p = J.persona(e, otro); assert.equal(p.bebe, false); assert.equal(p.gusto, 't'); assert.ok('hm'.includes(p.sexo)); assert.equal(p.pareja, null); assert.ok(!/contacto|gusto|pareja/.test(JSON.stringify(Q.vista(e, turno))), 'los límites no viajan a otros');
  for (let i = 0; i < 200; i++) di(2, { t: 'p' }); assert.ok(cortadas.includes(2), 'quien satura se corta'); s.termina();
});

test('misiones: cada quien ve solo la suya', () => {
  J.semilla(8); const { e, s, ult, entra } = monta(3); entra(1, 'p1'); entra(2, 'p2'); const t = e.partida.tab; assert.ok(t.misiones.p0 && t.misiones.p1 && t.misiones.p2, 'también quien creó la partida si su celular es solo suyo'); s.difunde([]); assert.equal(ult(1).v.mision.x, t.misiones.p1.x); assert.ok(!JSON.stringify(ult(1)).includes(t.misiones.p2.x)); s.termina();
});

test('quitar a alguien lo saca de su celular; salir lo deja en la mesa', () => {
  const { e, s, di, ult, entra } = monta(4); entra(1, 'p1'); entra(2, 'p2'); s.jugada({ k: 'quitar', id: 'p1' }); assert.equal(ult(1).t, 'fuera'); assert.equal(s.con.get(1).id, null); di(1, { t: 'a', a: { k: 'tirar' } }); assert.equal(ult(1).t, 'sala'); di(2, { t: 'adios' }); assert.equal(ult(2).t, 'sala'); assert.ok(J.persona(e, 'p2')); assert.deepEqual(e.partida.tab.cel, []); assert.equal(Object.keys(e.sala.llaves).includes(ult(2).k), false); s.termina();
});

test('quien se equivocó de nombre puede volver a elegir', () => {
  const { e, s, di, ult } = monta(2, false); s.abre(1); di(1, { t: 'nuevo', p: { nombre: 'Nal', sexo: 'm' } }); assert.equal(e.jugadores.length, 3); di(1, { t: 'adios' }); assert.equal(e.jugadores.length, 2, 'el nombre mal escrito no queda en la lista'); assert.equal(ult(1).tu, null); di(1, { t: 'hola', k: 'x' });
  di(1, { t: 'soy', id: 'p0' }); assert.equal(ult(1).tu, 'p0'); di(1, { t: 'adios' }); assert.equal(e.jugadores.length, 2, 'a quien ya estaba no se le borra'); assert.ok(!ult(1).gente.some(p => p.cel)); assert.deepEqual(e.sala.llaves, {}); s.termina();
});
