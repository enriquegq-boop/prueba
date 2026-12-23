// Reglas del parqués, sin interfaz. Todo entra por actuar(): valida la acción, cambia el estado y devuelve
// los efectos que cada celular debe animar. Solo la llama quien creó la partida; los demás reciben vista().
import * as J from './juego.js'; import * as E from './equipos.js'; import { CASILLAS, DESEOS, LIBRE, MISIONES } from './datos.js'; import { EQUIPOS } from './datos-equipos.js'; import { FIGURAS } from './casillas.js';

// ───── Tablero: un brazo por jugador o equipo, de tres carriles y L filas. Se da la vuelta completa y se sube por el carril central.
// Con 2 o 3 brazos el centro es el de 4 o 6, y por cada lado que queda sin brazo pasan E casillas.
const LARGO = { 2: 8, 3: 6, 4: 6, 5: 5, 6: 5, 7: 4, 8: 4, 9: 3, 10: 3, 11: 3, 12: 3 };
export const medida = N => { const L = LARGO[N] || 2, E = N < 4 ? 3 : 0, A = 2 * L + 1 + E; return { N, L, E, A, T: N * A, meta: N * A + L - 1 }; };
const seguro = m => m.E ? 2 * m.L + 2 : m.N === 4 ? 2 : m.L > 2 ? 1 : 0;
/** Casilla del recorrido común donde queda el paso p de quien sale del brazo k. Da -1 si está preso o ya va por su subida. */
export const lugar = (m, k, p) => p < 0 || p >= m.T ? -1 : (k * m.A + m.L + 1 + p) % m.T;
export const casa = (t, k = t.turno) => t.casas.find(c => c.k === k);
/** La casa de una persona. */
export const casaDe = (t, id) => t.casas.find(c => c.ids.includes(id));
export const ficha = (t, i) => t.fichas.find(f => f.i === i);
export const deCasa = (t, k) => t.fichas.filter(f => f.k === k);
/** Qué hay en el paso p del camino de una casa. */
export const queHay = (t, m, k, p) => p >= m.meta ? 'meta' : p >= m.T ? 'subida' : t.casillas[lugar(m, k, p)];
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), may = s => s[0].toUpperCase() + s.slice(1), tranquilo = x => x === 'seguro' || x === 'salida' || x === 'subida' || x === 'meta';

/** Fichas que puede llevar cada quien sin que la noche se haga eterna. */
export const tope = C => C <= 4 ? 4 : C <= 6 ? 3 : C <= 8 ? 2 : 1;
// Turnos que suele durar una partida con C casas (desde 2) y F fichas: medianas de partidas simuladas. En equipos sale casi igual
const TURNOS = { 1: [10, 16, 23, 31, 43, 49, 62, 62, 76, 92, 99, 86, 101, 116, 130], 2: [25, 46, 67, 94, 145, 172, 235], 3: [45, 92, 152, 228, 392], 4: [70, 166, 317] };
/** Minutos aproximados, contando un minuto por turno. */
export const dura = (C, F) => TURNOS[Math.min(F, tope(C))][C - 2];

// ───── Equipos
/** Cuántos equipos salen si se quiere que sean de s personas. */
const cuantos = (n, s) => Math.ceil(n / s - .5);
/** Tamaños que se pueden elegir con n personas: nadie queda solo y no hay dos que den lo mismo. */
export const tamanos = n => [2, 3, 4].filter((s, i, l) => cuantos(n, s) > 1 && !l.slice(0, i).some(x => cuantos(n, x) === cuantos(n, s)));
/** De cuántas personas son los equipos: 0 si cada quien juega por su cuenta. */
export function deCuantos(e) { const n = e.jugadores.length, s = e.ajustes.equipos, l = tamanos(n); return !s || !l.length ? 0 : l.includes(s) ? s : l.find(x => cuantos(n, x) === cuantos(n, s)) || l[0]; }
/** Reparte parejo: respeta a quien ya tiene equipo, deja juntas a las parejas y mezcla hombres y mujeres. */
function formar(gente, C, respeta) {
  const g = Array.from({ length: C }, () => []), lleno = Math.ceil(gente.length / C), menos = () => g.reduce((a, b) => b.length < a.length ? b : a), esta = p => g.some(x => x.includes(p)); if (respeta) for (const p of gente) if (g[p.equipo]?.length < lleno) g[p.equipo].push(p);
  const con = p => gente.find(q => q.id === p.pareja), l = gente.filter(p => !esta(p)); for (const p of [...l.filter(con), ...l.filter(p => p.sexo === 'h'), ...l]) if (!esta(p)) { const x = menos(), q = con(p); x.push(p); if (q && !esta(q) && x.length < lleno) x.push(q); }
  for (;;) { const o = [...g].sort((a, b) => a.length - b.length), a = o[0], b = o[C - 1]; if (b.length - a.length < 2) return g.map(x => x.map(p => p.id)); a.push(b.pop()); }
}
/** Quiénes van en cada brazo: una persona, o un equipo. */
export const repartir = e => { const s = deCuantos(e); return s ? formar(e.jugadores, cuantos(e.jugadores.length, s), true) : e.jugadores.map(p => [p.id]); };
const anotar = (e, g) => { e.jugadores = e.jugadores.map(p => ({ ...p, equipo: g.findIndex(x => x.includes(p.id)) })); };
/** Equipos nuevos al azar. */
export function revolver(e) { const l = [...e.jugadores]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(J.suerte() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } anotar(e, formar(l, repartir(e).length)); }
/** Dos personas cambian de equipo entre sí. */
export function permutar(e, a, b) { anotar(e, repartir(e).map(g => g.map(i => i === a ? b : i === b ? a : i))); }
/** Cómo sale cada brazo. Los equipos traen su nombre, su color y su figura; quien va por su cuenta usa los que eligió. */
export function bandos(e) {
  const g = repartir(e), usados = [], figuras = [], pedidas = e.jugadores.map(p => p.figura), libre = (l, si) => l.find(x => si(x));
  if (deCuantos(e)) return g.map((ids, k) => ({ k, ids, ...EQUIPOS[k], nombre: e.ajustes.nombres?.[k] || EQUIPOS[k].nombre }));
  return g.map((ids, k) => {
    const p = J.persona(e, ids[0]), color = !usados.includes(p.color) ? p.color : libre(J.COLORES, c => !usados.includes(c) && !e.jugadores.some(q => q.color === c)) || libre(J.COLORES, c => !usados.includes(c)), todas = FIGURAS.map((_, i) => i);
    const figura = p.figura != null && !figuras.includes(p.figura) ? p.figura : libre(todas, x => !figuras.includes(x) && !pedidas.includes(x)) ?? libre(todas, x => !figuras.includes(x)); usados.push(color); figuras.push(figura); return { k, ids, color, figura };
  });
}

/** Reparte los tipos de casilla según su peso, sin dejar dos iguales seguidas. Cada noche sale un tablero distinto. */
function barajar(e, m, eq) {
  const sin = new Set(e.ajustes.sin), n = e.jugadores.length, fijas = Array.from({ length: m.T }, (_, i) => i % m.A === m.L + 1 ? 'salida' : i % m.A === seguro(m) ? 'seguro' : null), libres = fijas.flatMap((x, i) => x ? [] : [i]);
  const tipos = Object.entries(CASILLAS).filter(([, c]) => c.peso && n >= (c.min || 2) && (eq || !c.equipo) && !sin.has(c.grupo) && !(c.sorpresa && !e.ajustes.sorpresas)), total = tipos.reduce((s, [, c]) => s + c.peso, 0);
  const cupo = tipos.map(([k, c]) => { const x = c.peso * libres.length / total; return { k, n: Math.floor(x), r: x % 1 }; }).sort((a, b) => b.r - a.r); for (let f = libres.length - cupo.reduce((s, c) => s + c.n, 0), i = 0; f > 0; f--, i++) cupo[i % cupo.length].n++;
  let l; for (let vez = 0; vez < 200; vez++) {
    l = [...fijas]; const queda = cupo.map(c => ({ ...c })); let limpio = true;
    for (const i of libres) {
      const en = j => l[(i + j + m.T) % m.T], lejos = queda.filter(c => c.n > 0 && ![en(-1), en(-2), en(1), en(2)].includes(c.k)), cerca = queda.filter(c => c.n > 0 && ![en(-1), en(1)].includes(c.k)), ops = lejos.length ? lejos : cerca.length ? cerca : queda.filter(c => c.n > 0); if (!cerca.length) limpio = false;
      let r = J.suerte() * ops.reduce((s, c) => s + c.n ** 2, 0), sale = ops[ops.length - 1]; for (const c of ops) if ((r -= c.n ** 2) < 0) { sale = c; break; } sale.n--; l[i] = sale.k;
    }
    if (limpio) break;
  }
  return l;
}

/** Prepara el tablero sobre la noche en curso. Conserva tragos y puntos si ya se venía jugando otra cosa. */
export function montar(e) {
  if (!e.partida) J.empezar(e); const P = e.partida, casas = bandos(e).map(c => ({ ...c, vez: 0, comio: 0, presa: 0 })), N = casas.length, m = medida(N), cel = (P.tab?.cel || []).filter(id => J.persona(e, id)), F = Math.min(e.ajustes.fichas || 1, tope(N)); P.modo = 'parques';
  if (!porEquipos({ casas })) for (const c of casas) J.persona(e, c.ids[0]).color = c.color;
  P.tab = { N, casillas: barajar(e, m, porEquipos({ casas })), casas, fichas: casas.flatMap(c => Array.from({ length: F }, (_, i) => ({ i: c.k * 10 + i, k: c.k, p: i ? -1 : 0 }))), turno: casas[Math.floor(J.suerte() * N)].k, fase: 'tirar', dados: null, pares: 0, repite: false, ops: [], ev: null, soplo: null, podio: [], cel, misiones: {}, s: 1 };
  ubicar(e); for (const id of cel) encargar(e, id); return [{ f: 'reinicia' }];
}

/** ¿Se juega en equipos? Solo los equipos llevan nombre. */
export const porEquipos = t => t.casas.some(c => c.nombre);
export const idTurno = t => { const c = casa(t); return c.ids[c.vez % c.ids.length]; };
const ubicar = e => { const id = idTurno(e.partida.tab); e.partida.turno = Math.max(0, e.jugadores.findIndex(p => p.id === id)); };
/** Hace algo como si fuera el turno de otra persona: así su carta respeta sus límites y sus puntos. */
function como(e, id, fn) { const P = e.partida, t = P.turno; P.turno = e.jugadores.findIndex(p => p.id === id); try { return fn(); } finally { P.turno = t; } }
const trago = (e, id, base) => ({ id, ...J.beber(e, id, J.cantidad(base, e.ajustes.fuerza)) });
const alguno = l => l[Math.floor(J.suerte() * l.length)];

// ───── De quién es la decisión en este momento
export function responden(t) {
  const ev = t.ev, yo = idTurno(t); if (!ev) return t.fase === 'fin' ? [] : [yo];
  if (ev.votan) return ev.votan.filter(i => !(i in ev.votos));
  if (ev.t === 'bomba') return ev.paso === 'ardiendo' ? ev.red ? [ev.tiene] : [] : [yo];
  if (ev.t === 'dilema' && ev.paso === 'elige') { const l = ev.ids.filter(i => !(i in ev.eligen)); return l.length ? l : ev.ids; }
  return ev.ids || [ev.id];
}

function abrir(e, ev, fx, ...mas) { const t = e.partida.tab; t.ev = { id: idTurno(t), ...ev }; t.fase = 'evento'; t.s++; fx.push(...mas); return fx; }
function pasarTurno(e, fx) {
  const t = e.partida.tab; t.ev = null; t.ops = []; t.fase = 'tirar'; t.s++; if (t.repite) { t.repite = false; return fx; }
  J.siguiente(e); casa(t).vez++; t.pares = 0; return tocaA(e, fx);
}
/** Da el turno a la próxima casa que siga en juego. */
function tocaA(e, fx) {
  const t = e.partida.tab, n = t.casas.length, i = t.casas.findIndex(c => c.k === t.turno), sig = t.casas.findIndex(c => c.k > t.turno), j = i >= 0 ? i : sig < 0 ? -1 : sig - 1;
  for (let q = 1; q <= n; q++) { const c = t.casas[(j + q + n) % n]; if (!t.podio.includes(c.k)) { t.turno = c.k; break; } }
  ubicar(e); t.dados = null; fx.push({ f: 'turno', id: idTurno(t) });
  if (J.tocaAgua(e)) { const c = J.especial(e, 'agua'); return abrir(e, { t: 'especial', c }, fx, { f: 'carta', c }); } return fx;
}
/** Muestra quién paga. Si no paga nadie y todo pasó en un solo celular, se sigue de largo. */
const cuenta = (e, fx, lista, o = {}) => lista.length || o.titulo ? abrir(e, { t: 'bebe', lista, ...o }, fx) : pasarTurno(e, fx);

export function opciones(t) {
  const m = medida(t.N), [a, b] = t.dados, pasos = a === b ? [a, a + b] : [Math.min(a, b), Math.max(a, b), a + b], l = [];
  for (const f of deCasa(t, t.turno)) if (f.p >= 0 && f.p < m.meta) { let ult = -1; for (const d of pasos) { const p = Math.min(m.meta, f.p + d); if (p === ult) continue; ult = p; const c = queHay(t, m, f.k, p), aqui = lugar(m, f.k, p); l.push({ i: f.i, d, p, c, come: tranquilo(c) ? [] : t.fichas.filter(x => x.k !== f.k && lugar(m, x.k, x.p) === aqui).map(x => x.i) }); } }
  return l;
}

/** Abre el juego de la casilla donde cayó la ficha. */
function caer(e, tipo, f, fx) {
  const t = e.partida.tab, m = medida(t.N), id = idTurno(t); fx.push({ f: 'letrero', k: tipo, id });
  if (tipo === 'seguro' || tipo === 'salida') return pasarTurno(e, fx);
  const salto = p => { fx.push({ f: 'salta', i: f.i, de: f.p, a: p }); f.p = p; return pasarTurno(e, fx); };
  if (tipo === 'escalera') { let p = f.p + 1; while (!tranquilo(queHay(t, m, f.k, p))) p++; return salto(p); }
  if (tipo === 'foso') { let p = f.p - 1; while (p > 0 && !tranquilo(queHay(t, m, f.k, p))) p--; return salto(Math.max(0, p)); }
  if (tipo === 'boca') { f.p = -1; casa(t).presa++; fx.push({ f: 'traga', i: f.i }); return pasarTurno(e, fx); }
  return jugar(e, tipo, fx);
}
function jugar(e, tipo, fx) {
  if (CASILLAS[tipo]?.equipo) { if (casa(e.partida.tab).ids.length > 1) return enEquipo(e, tipo, fx); tipo = 'infierno'; } // a un equipo de una sola persona no le queda con quién
  const t = e.partida.tab, id = idTurno(t), todos = e.jugadores.map(p => p.id), sale = (ev, c) => abrir(e, { ...ev, c }, fx, { f: 'carta', c }); if (tipo === 'subida') tipo = 'cielo';
  if (J.REINOS.includes(tipo)) return sale({ t: 'carta' }, J.carta(e, tipo));
  if (tipo === 'nunca') return sale({ t: 'nunca', votan: todos, votos: {}, secreto: todos.length > 3 && todos.length - t.cel.length < 2 && J.suerte() < .4 }, J.nunca(e));
  if (tipo === 'quien') return sale({ t: 'quien', votan: todos, votos: {} }, J.quien(e));
  if (tipo === 'duelo') return duelo(e, fx);
  if (tipo === 'ruleta') return abrir(e, { t: 'ruleta', sectores: J.sectores(e) }, fx);
  if (tipo === 'botella') return abrir(e, { t: 'botella', gente: todos }, fx);
  if (tipo === 'bomba') return abrir(e, { t: 'bomba', paso: 'lista', tema: J.bomba(e), red: (t.cel.length + 1) * 2 >= todos.length && t.cel.length > 0 }, fx);
  if (tipo === 'reparte') return abrir(e, { t: 'reparte', n: J.cantidad(3, e.ajustes.fuerza) }, fx);
  return sale({ t: 'especial' }, J.especial(e, tipo));
}
/** Uno contra uno o, en equipos, también equipo contra equipo. Juzga quien no está metido; si todos lo están, marca quien tiró. */
function duelo(e, fx) {
  const t = e.partida.tab, id = idTurno(t), eq = porEquipos(t), mia = casa(t), otras = t.casas.filter(c => c !== mia), rival = mia.ids.length > 1 && J.suerte() < .55 && alguno(otras.filter(c => c.ids.length > 1)), jurado = l => { const x = eq ? l.flatMap(i => casaDe(t, i).ids) : l; return e.jugadores.map(p => p.id).filter(i => !x.includes(i)); };
  const c = rival ? E.choque(e, mia.ids, rival.ids, [mia.nombre, rival.nombre], t.casas.length > 2) : J.especial(e, 'duelo', eq ? otras.flatMap(c => c.ids) : null), ids = [id, c.rival], l = jurado(ids); return abrir(e, { t: 'duelo', grupo: !!rival, ids, votan: l.length ? l : [id], votos: {}, c }, fx, { f: 'carta', c });
}
// ───── Lo que juega un equipo entero
const AVANZA = 5, TRATO = 10;
/** La ficha que va más adelante, sin contar las que ya van por la subida. */
const puntera = (t, k = t.turno) => deCasa(t, k).filter(f => f.p >= 0 && f.p < medida(t.N).T).sort((a, b) => b.p - a.p)[0];
/** Lo que se puede ganar ahora mismo. */
function premioDe(t, n) { return puntera(t) ? { k: 'avanza', n, x: `su ficha avanza ${n} casillas` } : deCasa(t, t.turno).some(f => f.p < 0) ? { k: 'libra', x: 'una de sus fichas sale de la cárcel' } : { k: 'escudos', x: 'cada quien gana un escudo' }; }
/** Lo que ofrece el diablo cambia: también regala escudos o encierra a un rival. */
function oferta(t) {
  const m = medida(t.N), r = J.suerte(), presa = deCasa(t, t.turno).some(f => f.p < 0), rival = clasificacion(t).filter(c => c.k !== t.turno && !t.podio.includes(c.k)).find(c => { const f = puntera(t, c.k); return f && f.p > 0 && !tranquilo(queHay(t, m, c.k, f.p)); });
  if (presa && r < .5) return { k: 'libra', x: 'una de sus fichas sale de la cárcel' }; if (rival && r < .68) return { k: 'hunde', a: rival.ids[0], x: `la ficha de ${rival.nombre} se va a la cárcel` }; return r > .85 ? { k: 'escudos', x: 'cada quien gana un escudo' } : premioDe(t, TRATO);
}
/** Entrega el premio. Si ya no se puede, da otro parecido. */
function dar(e, o, fx) {
  const t = e.partida.tab, m = medida(t.N), f = puntera(t), presa = deCasa(t, t.turno).find(x => x.p < 0), suya = o.k === 'hunde' && puntera(t, casaDe(t, o.a)?.k);
  if (suya) { suya.p = -1; casaDe(t, o.a).presa++; fx.push({ f: 'traga', i: suya.i }); } else if (o.k === 'libra' && presa) { presa.p = 0; fx.push({ f: 'sale', i: presa.i }); } else if (o.k !== 'escudos' && f) { const a = Math.min(m.T, f.p + (o.n || AVANZA)); fx.push({ f: 'salta', i: f.i, de: f.p, a }); f.p = a; } else { for (const id of casa(t).ids) J.puntos(e, id).escudos++; fx.push({ f: 'letrero', k: 'milagro', x: 'Un escudo para cada quien' }); }
  return fx;
}
function enEquipo(e, tipo, fx) {
  const t = e.partida.tab, { nombre, ids: [...ids] } = casa(t), sale = (ev, x) => abrir(e, { ids, ...ev, ...x }, fx, { f: 'carta', c: x.c }), secreto = { votan: ids, votos: {}, premio: premioDe(t, AVANZA) };
  if (tipo === 'juntos') return sale({ t: 'carta', grupo: true }, { c: E.juntos(e, ids, nombre) }); if (tipo === 'traicion') return sale({ t: 'traicion', ...secreto }, E.traicion(e, ids)); if (tipo === 'mente') return sale({ t: 'mente', ...secreto }, E.mente(e, ids));
  const r = J.suerte(); return sale({ t: 'dilema', paso: 'elige', eligen: {} }, r < .56 ? E.sacrificio(e, ids) : r < .8 ? E.trato(e, ids, oferta(t), puntera(t) ? 'carcel' : 'bebe') : E.elijan(e, ids));
}
/** El equipo ya decidió. */
function decidir(e, o, fx) {
  const t = e.partida.tab, ev = t.ev; if (o === 'no') return pasarTurno(e, [...fx, { f: 'guarda', bien: true }]);
  if (o === 'nadie') { for (const id of ev.ids) J.puntos(e, id).pasadas++; return cuenta(e, [...fx, { f: 'guarda', bien: false }], ev.ids.map(id => trago(e, id, 3)), { titulo: 'Nadie quiso' }); }
  ev.paso = 'hace'; t.s++; if (ev.que === 'trato') return [...fx, { f: 'letrero', k: 'dilema', x: 'Trato hecho. El diablo está mirando' }];
  Object.assign(ev, ev.que === 'sacrificio' ? E.sacrificar(e, ev.ids, ev.crudo, o) : E.elegido(e, ev.ids, ev, o)); return [...fx, { f: 'guarda', bien: true }, { f: 'carta', c: ev.c }];
}
/** Quiénes de su equipo podrían hacer esa carta en su lugar, según los límites de cada quien. */
function relevos(e, ev) {
  const c = casaDe(e.partida.tab, ev.id), k = ev.c[ev.c.lado]; if (!c?.nombre || ev.grupo || ev.debe) return [];
  return c.ids.filter(i => { if (i === ev.id) return false; const l = J.candidatos(e, J.persona(e, i), k.tags); return l.length && [k.con, k.y].every(x => !x || l.some(p => p.id === x)); });
}
/** Lo que paga quien dejó la carta en manos de su equipo. */
const deuda = (e, ev) => ev.debe && J.persona(e, ev.debe) ? [trago(e, ev.debe, 1)] : [];

/** Una ficha llegó al cielo. */
function llegar(e, fx) {
  const t = e.partida.tab, m = medida(t.N); if (!deCasa(t, t.turno).every(f => f.p === m.meta)) return abrir(e, { t: 'reparte', n: J.cantidad(3, e.ajustes.fuerza), porque: 'cielo' }, fx);
  t.podio.push(t.turno); t.repite = false; if (t.podio.length > 1) return t.casas.length - t.podio.length < 2 ? cerrar(e, fx) : abrir(e, { t: 'reparte', n: J.cantidad(3, e.ajustes.fuerza), porque: 'podio' }, fx);
  const l = [...DESEOS]; const tres = [0, 1].map(() => l.splice(Math.floor(J.suerte() * l.length), 1)[0]).map(x => J.rellenar(x, e.ajustes.fuerza)); return abrir(e, { t: 'victoria', k: t.turno, ids: [...casa(t).ids], deseos: [...tres, LIBRE], deseo: null }, fx, { f: 'victoria', k: t.turno });
}
/** Con la partida terminada el turno ya no pasa: si se fue quien lo tenía, queda en alguien que sigue. */
function asentar(e) { const t = e.partida.tab; if (!casa(t)) t.turno = t.casas[0].k; ubicar(e); }
function cerrar(e, fx) { const t = e.partida.tab; asentar(e); t.fase = 'fin'; t.ev = null; t.ops = []; t.repite = false; t.s++; fx.push({ f: 'podio' }); return fx; }

/** Orden de llegada: primero quien ya subió, después quien va más adelante. */
export function clasificacion(t) {
  const m = medida(t.N), total = c => deCasa(t, c.k).reduce((s, f) => s + Math.max(0, f.p), 0), lleg = c => { const i = t.podio.indexOf(c.k); return i < 0 ? 99 : i; };
  return t.casas.map(c => ({ ...c, avance: total(c) / (m.meta * deCasa(t, c.k).length), arriba: deCasa(t, c.k).filter(f => f.p === m.meta).length, presas: deCasa(t, c.k).filter(f => f.p < 0).length })).sort((a, b) => lleg(a) - lleg(b) || b.avance - a.avance);
}

/** Premios del final. Con más de dos empatados no se reparte. */
export function premios(v) {
  const mejor = (l, f) => { const max = Math.max(...l.map(f)), g = l.filter(x => f(x) === max); return max > 0 && g.length < Math.min(3, l.length) ? g.map(x => x.nombre || v.gente.find(p => p.id === x.ids[0])?.nombre).filter(Boolean) : []; }, casas = v.tab.casas;
  return [['Más hambre', mejor(casas, c => c.comio)], ['Cliente de la cárcel', mejor(casas, c => c.presa)], ['La rata', mejor(v.gente, p => p.traiciones || 0)], ['Más valiente', mejor(v.gente, p => p.hechos)], ['Más sed', mejor(v.gente, p => p.tragos)], ['Más gallina', mejor(v.gente, p => p.pasadas)]].filter(x => x[1].length);
}

// ───── Votos
function contar(e, fx) {
  const t = e.partida.tab, ev = t.ev, v = Object.entries(ev.votos), F = e.ajustes.fuerza;
  if (ev.t === 'nunca') {
    const si = v.filter(x => x[1]).map(x => x[0]); if (ev.secreto) fx.push({ f: 'redoble', k: 'nunca', x: '¿Cuántos sí lo han hecho?' }); fx.push({ f: 'guarda', bien: !si.length });
    if (ev.secreto) return abrir(e, { t: 'bebe', titulo: si.length ? `${si.length} de ${v.length} sí lo han hecho` : 'Nadie lo ha hecho', nota: si.length ? F ? 'Era un voto secreto. Bebe toda la mesa, así nadie se delata.' : 'Era un voto secreto: nadie sabrá quiénes.' : 'O alguien está mintiendo. Era un voto secreto.', lista: si.length && F ? e.jugadores.filter(p => p.bebe !== false).map(p => trago(e, p.id, 1)) : [] }, fx);
    for (const id of si) J.puntos(e, id).alma -= 1; return cuenta(e, fx, si.map(id => trago(e, id, 1)), ev.red ? { titulo: si.length ? '' : 'Nadie lo ha hecho', nota: si.length ? '' : 'O alguien está mintiendo.' } : {});
  }
  if (ev.t === 'traicion') return traicionar(e, fx); if (ev.t === 'mente') {
    const l = ev.ids.map(i => [i, ev.votos[i] ?? null]), bien = l.every(x => x[1] != null && x[1] === l[0][1]), dice = x => x == null ? 'Nada' : J.persona(e, ev.ops[x])?.nombre || ev.ops[x]; fx.push({ f: 'destapa', que: 'mente', bien, l: l.map(([i, x]) => [i, dice(x)]) }, { f: 'guarda', bien });
    if (bien) { for (const id of ev.ids) J.puntos(e, id).hechos++; return pasarTurno(e, dar(e, ev.premio, fx)); } return cuenta(e, fx, ev.ids.map(id => trago(e, id, 2)), { titulo: 'No se leyeron la mente' });
  }
  const n = {}; for (const [, x] of v) if (x) n[x] = (n[x] || 0) + 1; const max = Math.max(0, ...Object.values(n)), ganan = Object.keys(n).filter(i => n[i] === max);
  if (ev.t === 'quien') { if (ev.red) fx.push({ f: 'redoble', k: 'quien', x: '¿A quién señalaron más?' }); fx.push({ f: 'guarda', bien: false }); for (const id of ganan) J.puntos(e, id).alma -= 1; const orden = Object.entries(n).sort((a, b) => b[1] - a[1]); return cuenta(e, fx, ganan.map(id => trago(e, id, 2)), ev.red ? { titulo: ganan.length ? '' : 'Nadie quiso señalar', votos: orden } : {}); }
  fx.push({ f: 'guarda', bien: true }); const pierden = ganan.length ? ganan : ev.ids, eq = porEquipos(t), dos = pierden.length > 1; return cuenta(e, fx, (eq ? pierden.flatMap(i => casaDe(t, i).ids) : pierden).map(id => trago(e, id, 2)), { titulo: dos ? `Empate: beben los dos${eq ? ' equipos' : ''}` : eq ? ev.grupo ? `Perdieron ${casaDe(t, pierden[0]).nombre}` : `Pierde ${J.persona(e, pierden[0]).nombre}: bebe todo su equipo` : '', votos: ev.red ? Object.entries(n) : null });
}

/** Se sabe quién vendió a los suyos. Quien traiciona se salva y pagan los leales; si traicionan todos, sale peor. */
function traicionar(e, fx) {
  const t = e.partida.tab, ev = t.ev, malos = ev.ids.filter(i => ev.votos[i] === 1), leales = ev.ids.filter(i => !malos.includes(i)), bien = !malos.length, nombres = J.juntar(malos.map(i => J.persona(e, i).nombre)); fx.push({ f: 'destapa', que: 'traicion', bien, l: ev.ids.map(i => [i, malos.includes(i) ? 'Traición' : 'Leal']) }, { f: 'guarda', bien });
  for (const i of malos) { const p = J.puntos(e, i); p.traiciones = (p.traiciones || 0) + 1; p.alma -= 2; } if (bien) return pasarTurno(e, dar(e, ev.premio, fx));
  if (!leales.length) { const f = puntera(t); if (f && f.p > 0) { const a = Math.max(0, f.p - AVANZA); fx.push({ f: 'salta', i: f.i, de: f.p, a }); f.p = a; } return cuenta(e, fx, malos.map(id => trago(e, id, 3)), { titulo: 'Se traicionaron entre todos', nota: f ? 'Nadie se salva, y su ficha retrocede.' : 'Nadie se salva.' }); }
  return cuenta(e, fx, leales.map(id => ev.pago ? { id, castigo: may(ev.pago) + '.' } : trago(e, id, 3)), { titulo: `${nombres} ${malos.length > 1 ? 'vendieron' : 'vendió'} a su equipo`, nota: /[bcr]/.test(ev.c.tags) ? 'Pagan los leales. Un «no» se respeta.' : 'Pagan los leales.' });
}

/** Misión nueva para quien juega con su propio celular. */
function encargar(e, id) { const t = e.partida.tab, usadas = Object.values(t.misiones).map(x => x.n), l = MISIONES.map((_, n) => n).filter(n => !usadas.includes(n)), n = alguno(l), j = alguno(e.jugadores.filter(p => p.id !== id)); if (j) t.misiones[id] = { n, x: MISIONES[n].replace('{j}', j.nombre), desde: e.partida.jugadas }; }

/** Entre una misión y la siguiente pasan al menos dos turnos. */
const madura = (e, o) => e.partida.jugadas - o.desde >= 2;

// ───── Acciones. Cada una recibe (e, t, a, puede) y devuelve efectos, o null si no procede.
const HACER = {
  tirar(e, t, a, puede) {
    if (t.fase !== 'tirar' || !puede([idTurno(t)])) return null; const m = medida(t.N), d = [0, 0].map(() => 1 + Math.floor(J.suerte() * 6)), par = d[0] === d[1], mias = deCasa(t, t.turno), fx = [{ f: 'dados', d, id: idTurno(t) }];
    t.soplo = null; t.dados = d; t.s++; t.pares = par ? t.pares + 1 : 0;
    if (t.pares === 3) { const f = mias.filter(x => x.p < m.meta).sort((x, y) => y.p - x.p)[0]; t.pares = 0; t.repite = false; fx.push({ f: 'letrero', k: 'subida', x: 'Tres pares seguidos: directo a las puertas del cielo' }); if (f.p >= m.T) { f.p = m.meta; fx.push({ f: 'corona', i: f.i }); return llegar(e, fx); } fx.push({ f: 'salta', i: f.i, de: f.p, a: m.T }); f.p = m.T; return pasarTurno(e, fx); }
    const presas = mias.filter(f => f.p < 0); if (par && presas.length) { fx.push({ f: 'letrero', k: 'carcel', x: presas.length > 1 ? 'Pares: salen todas y tiras otra vez' : 'Pares: sales libre y tiras otra vez' }); for (const f of presas) { f.p = 0; fx.push({ f: 'sale', i: f.i }); } return fx; }
    if (!mias.some(f => f.p >= 0 && f.p < m.meta)) { const c = J.carta(e, 'infierno'); return abrir(e, { t: 'carta', c, soborno: true }, fx, { f: 'letrero', k: 'carcel', x: 'Sin pares no se sale. Queda sobornar al diablo' }, { f: 'carta', c }); }
    t.repite = par; t.ops = opciones(t); t.fase = 'mover'; return fx;
  },
  mover(e, t, a, puede) {
    const o = t.ops[a.o]; if (t.fase !== 'mover' || !o || !puede([idTurno(t)])) return null; const m = medida(t.N), f = ficha(t, o.i), fx = [{ f: 'anda', i: f.i, de: f.p, a: o.p }], pudo = o.come.length || o.p === m.meta ? null : t.ops.find(x => x.come.length);
    f.p = o.p; t.ops = []; t.s++; t.soplo = pudo ? { i: pudo.i, id: idTurno(t), k: t.turno } : null;
    if (o.p === m.meta) { fx.push({ f: 'corona', i: f.i }); return llegar(e, fx); }
    if (!o.come.length) return caer(e, o.c, f, fx);
    const c = casa(t, ficha(t, o.come[0]).k), a1 = c.ids[c.vez % c.ids.length]; c.presa += o.come.length; casa(t).comio += o.come.length; for (const i of o.come) { ficha(t, i).p = -1; fx.push({ f: 'come', i, por: f.i }); }
    const grupo = c.ids.length > 1; return abrir(e, { t: 'comida', a: a1, grupo, n: J.cantidad(grupo ? 2 : 3, e.ajustes.fuerza) }, fx);
  },
  /** Quien come decide cómo paga la otra persona. */
  castigo(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'comida' || !puede([ev.id])) return null; if (a.v === 'bebe') return cuenta(e, [], ev.grupo ? casaDe(t, ev.a).ids.map(id => trago(e, id, 2)) : [trago(e, ev.a, 3)]);
    const c = como(e, ev.a, () => J.carta(e, 'infierno')); return abrir(e, { t: 'carta', id: ev.a, c }, [], { f: 'carta', c });
  },
  voltear(e, t, a, puede) {
    const ev = t.ev, c = ev?.c, pago = e.ajustes.cara === 'destino'; if (ev?.t !== 'carta' || !puede(ev.ids || [ev.id]) || ev.debe || (pago && c.volteada)) return null; c.lado = c.lado === 'reto' ? 'pregunta' : 'reto'; const fx = [{ f: 'voltea' }];
    if (pago) { c.volteada = true; const l = (ev.ids || [ev.id]).filter(id => J.beber(e, id, 1).n); if (l.length) fx.push({ f: 'aviso', x: ev.grupo ? 'El equipo bebe 1 trago por voltear' : `${J.persona(e, ev.id).nombre} bebe 1 trago por voltear` }); } t.s++; return fx;
  },
  otra(e, t, a, puede) {
    const ev = t.ev; if (!ev || !puede(ev.ids || [ev.id])) return null;
    if (ev.t === 'carta' && ev.c.lado === 'reto' && /[bcrqa]/.test(ev.c.reto.tags)) { ev.c = ev.grupo ? E.juntos(e, ev.ids, casa(t).nombre) : como(e, ev.id, () => J.carta(e, ev.c.mazo)); t.s++; return [{ f: 'guarda', bien: true }, { f: 'carta', c: ev.c }]; }
    if (ev.t === 'dilema' && /[bcrqa]/.test(ev.c.tags)) return enEquipo(e, 'dilema', [{ f: 'guarda', bien: true }]);
    if (ev.t === 'pacto' && /[bcrqa]/.test(ev.c.tags)) return abrir(e, { t: 'botella', gente: e.jugadores.map(p => p.id) }, [{ f: 'guarda', bien: true }]); return null;
  },
  cumplir(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'carta' || !puede(ev.ids || [ev.id])) return null; for (const id of ev.ids || [ev.id]) como(e, id, () => J.cumplir(e, ev.c)); const fx = [{ f: 'guarda', bien: true, fue: ev.c.lado === 'reto' ? 'cumple' : '' }];
    if (ev.soborno) { const f = deCasa(t, t.turno).find(x => x.p < 0); if (f) { f.p = 0; fx.push({ f: 'letrero', k: 'carcel', x: 'El diablo aceptó. Sales libre' }, { f: 'sale', i: f.i }); } } return cuenta(e, fx, deuda(e, ev));
  },
  pasar(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'carta' || !puede(ev.ids || [ev.id])) return null; return cuenta(e, [{ f: 'guarda', bien: false, fue: J.burla(ev.c[ev.c.lado].tags) }], [...(ev.ids || [ev.id]).map(id => ({ id, ...como(e, id, () => J.pasar(e, ev.c)) })), ...deuda(e, ev)]); },
  /** La carta la hace otra persona de su equipo, y quien se libra bebe a cambio. */
  relevo(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'carta' || !puede([ev.id]) || !relevos(e, ev).includes(a.a)) return null; ev.debe = ev.id; ev.id = a.a; t.s++; return [{ f: 'releva', de: ev.debe, id: ev.id }]; },
  /** En un dilema, cada quien del equipo dice qué prefiere. Cuando todos dicen lo mismo, queda decidido. */
  elegir(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'dilema' || ev.paso !== 'elige' || !a.v || typeof a.v !== 'object') return null; let n = 0; for (const [id, o] of Object.entries(a.v)) if (ev.ids.includes(id) && puede([id]) && ev.ops.includes(o)) { ev.eligen[id] = o; n++; }
    const l = ev.ids.map(i => ev.eligen[i]); return !n ? null : l.every(o => o === l[0]) ? decidir(e, l[0], []) : [];
  },
  /** Sin acuerdo escoge el diablo, entre lo que pidieron. */
  diablo(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'dilema' || ev.paso !== 'elige' || !puede(ev.ids)) return null; const pidieron = [...new Set(Object.values(ev.eligen))], l = pidieron.length > 1 ? pidieron : ev.que === 'trato' ? [] : ev.ops.filter(o => o !== 'nadie'); if (l.length < 2) return null;
    const o = alguno(l); return decidir(e, o, [{ f: 'diablo', x: { si: 'Aceptan el trato', no: 'No hay trato', nadie: 'Nadie se salva', a: 'Lo primero', b: 'Lo segundo' }[o] || J.persona(e, o).nombre }]);
  },
  /** Cumplieron, o no, lo que decidieron. */
  hecho(e, t, a, puede) {
    const ev = t.ev, bien = a.v === 1, fx = [{ f: 'guarda', bien, fue: bien ? 'cumple' : J.burla(ev?.c?.tags) }]; if (ev?.t !== 'dilema' || ev.paso !== 'hace' || !puede(ev.ids)) return null; for (const id of ev.toca ? [ev.toca] : ev.ids) J.puntos(e, id)[bien ? 'hechos' : 'pasadas']++;
    if (ev.que === 'sacrificio') return cuenta(e, fx, bien ? ev.ids.filter(i => i !== ev.toca).map(id => trago(e, id, 2)) : [trago(e, ev.toca, 3)], bien ? { titulo: 'A cambio' } : {}); if (ev.que === 'elijan') return bien ? pasarTurno(e, fx) : cuenta(e, fx, ev.ids.map(id => trago(e, id, 3)));
    if (bien) return pasarTurno(e, dar(e, ev.premio, fx)); const f = ev.multa === 'carcel' && puntera(t); if (f) { f.p = -1; casa(t).presa++; fx.push({ f: 'letrero', k: 'boca', x: 'Con el diablo no se juega' }, { f: 'traga', i: f.i }); } return ev.multa && !f ? cuenta(e, fx, ev.ids.map(id => trago(e, id, 3)), { titulo: 'Con el diablo no se juega' }) : pasarTurno(e, fx);
  },
  girar(e, t, a, puede) {
    const ev = t.ev; if (!ev || !puede([ev.id])) return null;
    if (ev.t === 'botella') { const c = J.botella(e); return abrir(e, { t: 'pacto', c, ids: [ev.id, c.con] }, [], { f: 'botella', i: e.jugadores.findIndex(p => p.id === c.con), r: J.suerte() }, { f: 'carta', c }); }
    if (ev.t !== 'ruleta') return null; const i = Math.floor(J.suerte() * ev.sectores.length), s = ev.sectores[i], fx = [{ f: 'ruleta', i, r: J.suerte() }];
    if (s.id === 'bebe') return cuenta(e, fx, [trago(e, ev.id, 2)]); if (s.id === 'propia') return abrir(e, { t: 'propia', x: s.texto }, fx); return jugar(e, s.id, fx);
  },
  sellar(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'pacto' || !puede(ev.ids)) return null; for (const id of ev.ids) J.puntos(e, id).hechos++; return pasarTurno(e, [{ f: 'guarda', bien: true, fue: 'cumple' }]); },
  pagar(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'pacto' || !puede(ev.ids)) return null; return cuenta(e, [{ f: 'guarda', bien: false, fue: J.burla(ev.c.tags) }], ev.ids.map(id => { J.puntos(e, id).pasadas++; return trago(e, id, 2); })); },
  /** «Hecho» en las cartas que no piden nada más. */
  listo(e, t, a, puede) {
    const ev = t.ev; if (!ev || !['especial', 'propia'].includes(ev.t) || !puede([ev.id])) return null; if (ev.t === 'propia') return pasarTurno(e, []);
    J.aplicar(e, ev.c); const fx = [{ f: 'guarda', bien: ev.c.tipo !== 'maldicion' }]; if (ev.c.tipo !== 'agua') return pasarTurno(e, fx); t.ev = null; t.fase = 'tirar'; t.s++; return fx;
  },
  votar(e, t, a, puede, quien) {
    const ev = t.ev; if (!ev?.votan || !a.v || typeof a.v !== 'object') return null; const vale = x => ev.t === 'mente' ? Number.isInteger(x) && x >= 0 && x < ev.ops.length : ev.t === 'traicion' ? x === 0 || x === 1 : x === null || (ev.t === 'nunca' ? x === 0 || x === 1 : ev.t === 'duelo' ? ev.ids.includes(x) : !!J.persona(e, x)); let n = 0;
    for (const [id, x] of Object.entries(a.v)) if (ev.votan.includes(id) && !(id in ev.votos) && puede([id]) && vale(x)) { ev.votos[id] = x; n++; } if (!n) return null; if (quien !== '*') ev.red = true;
    return ev.votan.every(i => i in ev.votos) ? contar(e, []) : [];
  },
  /** No esperar a quien falta por votar. */
  /** Contar sin esperar a quien falta. En una traición o en telepatía sería trampa, así que ahí se cancela y nadie paga. */
  revelar(e, t, a, puede) { const ev = t.ev; if (!ev?.votan || !puede([ev.id]) || !Object.keys(ev.votos).length) return null; return ev.t === 'traicion' || ev.t === 'mente' ? pasarTurno(e, [{ f: 'aviso', x: 'No contestaron todos: nadie gana ni paga' }, { f: 'guarda', bien: true }]) : contar(e, []); },
  encender(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'bomba' || ev.paso !== 'lista' || !puede([ev.id])) return null; ev.paso = 'ardiendo'; ev.dura = 16 + J.suerte() * 30; ev.tiene = ev.red ? ev.id : null; t.s++; return [{ f: 'arde' }];
  },
  /** La bomba salta a otro celular. */
  soltar(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'bomba' || ev.paso !== 'ardiendo' || !ev.red || !puede([ev.tiene])) return null; const l = e.jugadores.filter(p => p.id !== ev.tiene), sin = l.filter(p => p.id !== ev.antes); ev.antes = ev.tiene; ev.tiene = alguno(sin.length ? sin : l).id; t.s++; return [{ f: 'pasa', a: ev.tiene }];
  },
  explotar(e, t, a, puede, quien) {
    const ev = t.ev; if (ev?.t !== 'bomba' || ev.paso !== 'ardiendo' || quien !== '*') return null; const fx = [{ f: 'explota', id: ev.tiene }]; if (!ev.red) { ev.paso = 'explotada'; t.s++; return fx; }
    J.puntos(e, ev.tiene).pasadas++; return cuenta(e, fx, [trago(e, ev.tiene, 2)]);
  },
  tenia(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'bomba' || ev.paso !== 'explotada' || !puede([ev.id]) || !J.persona(e, a.id)) return null; J.puntos(e, a.id).pasadas++; return cuenta(e, [], [trago(e, a.id, 2)]); },
  repartir(e, t, a, puede) {
    const ev = t.ev; if (ev?.t !== 'reparte' || !puede([ev.id]) || !a.v || typeof a.v !== 'object') return null; const l = Object.entries(a.v).filter(([id, n]) => id !== ev.id && J.persona(e, id) && Number.isInteger(n) && n > 0);
    if (l.reduce((s, x) => s + x[1], 0) !== ev.n) return null; return cuenta(e, [], l.map(([id, n]) => ({ id, ...J.beber(e, id, n) })));
  },
  seguir(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'bebe' || !puede([ev.id])) return null; return pasarTurno(e, []); },
  /** Si alguien pudo comer y no quiso, otra persona manda su ficha a la cárcel. */
  soplar(e, t, a, puede, quien) {
    const s = t.soplo; if (!s) return null; const c = casa(t, s.k), f = ficha(t, s.i), por = quien === '*' ? null : quien; if (!c || !f || f.p < 0 || c.ids.includes(por)) return null;
    f.p = -1; c.presa++; t.soplo = null; return [{ f: 'aviso', x: `${por ? J.persona(e, por).nombre : 'La mesa'} sopló a ${J.persona(e, s.id)?.nombre || 'alguien'}: podía comer y no quiso` }, { f: 'soplo', i: f.i }];
  },
  mision(e, t, a, puede) {
    const o = t.misiones[a.id]; if (!o || !puede([a.id]) || a.a === a.id || !J.persona(e, a.a) || !madura(e, o)) return null; const r = trago(e, a.a, 2), n = x => J.persona(e, x).nombre; J.puntos(e, a.id).hechos++; encargar(e, a.id);
    return [{ f: 'mision', id: a.id, x: o.x, a: a.a, r: r.castigo ? `${n(a.a)} paga castigo: ${r.castigo}` : `${n(a.a)} bebe ${J.tragos(r.n)}` }];
  },
  deseo(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'victoria' || ev.deseo || !puede(ev.ids) || !ev.deseos[a.v]) return null; ev.deseo = ev.deseos[a.v]; t.s++; return []; },
  sigue(e, t, a, puede) { const ev = t.ev; if (ev?.t !== 'victoria' || !puede([]) || t.casas.length - t.podio.length < 2) return null; return pasarTurno(e, []); },
  podio(e, t, a, puede) { return t.fase !== 'fin' && puede([]) ? cerrar(e, []) : null; },
  // Lo que solo hace quien creó la partida
  cel(e, t, a, puede) { if (!puede([])) return null; t.cel = a.ids.filter(id => J.persona(e, id)); const aqui = e.jugadores.filter(p => !t.cel.includes(p.id)); for (const id of [...t.cel, ...(t.cel.length && aqui.length === 1 ? [aqui[0].id] : [])]) if (!t.misiones[id]) encargar(e, id); return []; },
  quitar(e, t, a, puede) { return puede([]) && J.persona(e, a.id) && e.jugadores.length > 2 ? sacarA(e, a.id) : null; },
  entra(e, t, a, puede) { return puede([]) && a.p && !J.persona(e, a.p.id) && e.jugadores.length < 16 ? meterA(e, a.p) : null; },
  saltar(e, t, a, puede) { if (!puede([]) || t.fase === 'fin' || t.ev?.t === 'victoria') return null; t.repite = false; return pasarTurno(e, [{ f: 'guarda', bien: true }]); },
};

/** Única puerta de entrada. quien: '*' es el celular que creó la partida; cualquier otro, el id de esa persona. */
export function actuar(e, quien, a) {
  const t = e.partida?.tab, fn = a && Object.prototype.hasOwnProperty.call(HACER, a.k) && HACER[a.k]; if (!t || !fn || (a.s != null && a.s !== t.s)) return null;
  return fn(e, t, a, ids => quien === '*' || ids.includes(quien), quien);
}

/** Cambió la gente con los dados ya tirados: hay que mirar otra vez a quién se puede comer. */
const rehacer = t => { if (t.fase === 'mover') { t.ops = opciones(t); t.s++; } };
function sacarA(e, id) { const t = e.partida.tab, n = t.casas.length, fx = quitarA(e, id); if (t.casas.length < n && t.fase !== 'fin') recolocar(e); return fx; }
function quitarA(e, id) {
  const t = e.partida.tab, c = t.casas.find(x => x.ids.includes(id)), ev = t.ev, era = idTurno(t) === id, metido = ev && [ev.id, ev.a, ev.tiene, ev.con, ev.c?.con, ev.c?.rival, ev.premio?.a, ...(ev.ids || []), ...(ev.t === 'mente' ? ev.ops : [])].includes(id), fx = [{ f: 'aviso', x: `${J.persona(e, id).nombre} sale del juego` }]; const pos = c.ids.indexOf(id), va = c.vez % c.ids.length;
  J.quitar(e, id); t.cel = t.cel.filter(i => i !== id); delete t.misiones[id]; c.ids.splice(pos, 1); if (c.ids.length) c.vez = pos < va ? va - 1 : va % c.ids.length; else { t.casas = t.casas.filter(x => x !== c); t.fichas = t.fichas.filter(f => f.k !== c.k); t.podio = t.podio.filter(k => k !== c.k); if (t.soplo?.k === c.k) t.soplo = null; fx.push({ f: 'reinicia' }); }
  if (t.soplo?.id === id) t.soplo = null; if (t.fase === 'fin') { asentar(e); return fx; } if (t.casas.length < 2 || t.casas.length - t.podio.length < 1 || (t.podio.length && t.casas.length - t.podio.length < 2 && ev?.t !== 'victoria')) return cerrar(e, fx);
  if (era || metido) { t.ev = null; t.ops = []; t.repite = false; t.pares = 0; t.fase = 'tirar'; t.s++; fx.push({ f: 'guarda', bien: true }); if (casa(t) && !era && !t.podio.includes(t.turno)) { ubicar(e); return fx; } return tocaA(e, fx); }
  ubicar(e); rehacer(t); if (ev?.votan) { ev.votan = ev.votan.filter(i => i !== id); delete ev.votos[id]; for (const [i, x] of Object.entries(ev.votos)) if (x === id) ev.votos[i] = null; if (ev.votan.every(i => i in ev.votos)) return contar(e, fx); } if (ev?.lista) ev.lista = ev.lista.filter(x => x.id !== id); if (ev?.gente) ev.gente = ev.gente.filter(i => i !== id);
  return fx;
}
/** Quien llega tarde entra con su propio brazo y el tablero crece. Si se juega en equipos, va al que tenga menos gente. */
function meterA(e, p) {
  const t = e.partida.tab, F = Math.max(1, ...t.casas.map(c => deCasa(t, c.k).length)); e.jugadores.push(p); J.puntos(e, p.id);
  if (porEquipos(t)) { const c = clasificacion(t).filter(x => !t.podio.includes(x.k)).reverse().sort((a, b) => a.ids.length - b.ids.length)[0] || t.casas[0], d = casa(t, c.k), va = d.vez % d.ids.length; d.ids.push(p.id); d.vez = va; ubicar(e); rehacer(t); return [{ f: 'aviso', x: `${p.nombre} entra con ${d.nombre}` }, { f: 'reinicia' }]; }
  const usados = t.casas.map(c => c.color), figs = t.casas.map(c => c.figura), k = 99; if (usados.includes(p.color)) p.color = J.COLORES.find(c => !usados.includes(c));
  t.casas.push({ k, ids: [p.id], color: p.color, figura: p.figura != null && !figs.includes(p.figura) ? p.figura : FIGURAS.findIndex((_, i) => !figs.includes(i)), vez: 0, comio: 0, presa: 0 }); for (let i = 0; i < F; i++) t.fichas.push({ i: k * 10 + i, k, p: i ? -1 : 0 });
  recolocar(e); ubicar(e); return [{ f: 'aviso', x: `Entra ${p.nombre} y el tablero crece` }, { f: 'reinicia' }];
}
/** Deja el tablero con tantos brazos como casas haya. Cada ficha queda en proporción donde iba y las casillas se barajan de nuevo. */
function recolocar(e) {
  const t = e.partida.tab, a = medida(t.N), b = medida(t.casas.length), k = Object.fromEntries(t.casas.map((c, i) => [c.k, i])), id = i => k[Math.floor(i / 10)] * 10 + i % 10;
  for (const f of t.fichas) { f.i = id(f.i); f.k = k[f.k]; f.p = f.p < 1 ? f.p : f.p >= a.meta ? b.meta : f.p >= a.T ? b.T + Math.min(f.p - a.T, b.L - 2) : lim(Math.round(f.p / a.T * b.T), 1, b.T - 1); }
  t.turno = k[t.turno]; t.podio = t.podio.map(x => k[x]); if (t.soplo) { t.soplo.i = id(t.soplo.i); t.soplo.k = k[t.soplo.k]; } if (t.ev?.k != null) t.ev.k = k[t.ev.k]; for (const c of t.casas) c.k = k[c.k]; t.N = t.casas.length; t.casillas = barajar(e, b, porEquipos(t)); rehacer(t);
}
/** Si se agregó o quitó gente mientras se jugaba otra cosa, el tablero se pone al día. Si ya no quedan dos casas, empieza otra partida. */
export function conciliar(e) {
  const t = e.partida.tab; if (t.casas.filter(c => c.ids.some(id => J.persona(e, id))).length < 2) return montar(e); 
  // Las parejas de la versión 2.0 no tenían nombre
  if (!porEquipos(t) && t.casas.some(c => c.ids.length > 1)) t.casas.forEach((c, i) => Object.assign(c, EQUIPOS[i]));
  for (const id of t.casas.flatMap(c => c.ids)) if (!J.persona(e, id)) { e.jugadores.push({ id, nombre: '' }); sacarA(e, id); }
  const hay = t.casas.flatMap(c => c.ids); for (const p of e.jugadores.filter(q => !hay.includes(q.id))) { e.jugadores = e.jugadores.filter(q => q !== p); meterA(e, p); } if (t.fase !== 'fin' && t.N !== t.casas.length) recolocar(e); ubicar(e);
}

/** Lo que ve un celular. No lleva límites ni gustos de nadie, ni votos sin revelar, ni misiones ajenas. */
export function vista(e, para) {
  const P = e.partida, t = P.tab, ev = t.ev && { ...t.ev }; delete ev?.crudo; if (ev?.votan) ev.votos = Object.fromEntries(Object.keys(ev.votos).map(i => [i, true]));
  if (ev?.t === 'carta') {
    const sin = e.ajustes.fuerza === 0 || (!ev.grupo && J.persona(e, ev.id).bebe === false); ev.paga = !ev.grupo && J.puntos(e, ev.id).escudos > 0 ? 'escudo' : sin ? 'castigo' : J.costoPasar(e, ev.c); ev.gira = ev.debe ? null : e.ajustes.cara !== 'destino' ? 'gratis' : ev.c.volteada ? null : sin ? 'gratis' : 'trago';
    ev.relevos = relevos(e, ev); ev.precio = sin ? 0 : J.cantidad(1, e.ajustes.fuerza);
  }
  const { misiones, ...tab } = t, mia = misiones[para];
  // Va copiada: mientras la mesa anima, la partida puede seguir cambiando
  return JSON.parse(JSON.stringify({ yo: para || null, gente: e.jugadores.map(({ id, nombre }) => ({ id, nombre, color: t.casas.find(c => c.ids.includes(id))?.color, ...(({ hechos, pasadas, tragos, escudos, traiciones }) => ({ hechos, pasadas, tragos, escudos, traiciones }))(J.puntos(e, id)) })), tab: { ...tab, ev }, turno: idTurno(t), jugadas: P.jugadas, reglas: P.mandamientos, males: P.maldiciones, mision: mia ? { x: mia.x, lista: madura(e, mia) } : null }));
}
