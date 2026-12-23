// Arma lo que juega un equipo entero: dilemas, tratos, traiciones, telepatía y duelos. Lo que pasa después lo deciden las reglas (parques.js).
import * as J from './juego.js'; import * as D from './datos-equipos.js';

const MAZO = Object.fromEntries(Object.entries(D).filter(([k]) => k !== 'EQUIPOS').map(([k, l]) => [k, l.map(([nivel, texto, tags, x], i) => ({ id: i, nivel, texto, tags, x }))]));
/** Cuántos textos trae la app para jugar en equipos. */
export const TOTAL = Object.values(MAZO).reduce((s, l) => s + l.length, 0);
const sacar = (e, k, cabe) => J.sacar(e, 'eq' + k, MAZO[k], cabe), may = s => s[0].toUpperCase() + s.slice(1), punto = s => /[.?!»]$/.test(s) ? s : s + '.';
const CIFRA = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'], gente = (e, ids) => ids.map(i => J.persona(e, i));
/** Cómo se le habla a un equipo: en femenino solo si todas son mujeres. */
const voz = g => { const f = g.every(p => p.sexo === 'm'), n = g.length; return { uno: f ? 'una de ustedes' : 'uno de ustedes', todos: `${f ? 'las' : 'los'} ${CIFRA[n] || n}`, resto: n > 2 ? f ? 'las demás beben' : 'los demás beben' : f ? 'la otra bebe' : 'el otro bebe' }; };
const poner = (e, ids, texto, o = {}) => { const h = voz(gente(e, ids)); return J.rellenar(texto.replace(/\{(uno|todos|resto|x|equipo)\}/g, (_, k) => o[k] ?? h[k] ?? 'alguien'), e.ajustes.fuerza); };
const carta = (e, ids, c, titulo, texto, o) => ({ clase: 'especial', tipo: 'equipo', mazo: c.nivel > 2 ? 'infierno' : 'tierra', titulo, texto: may(poner(e, ids, texto, o)), tags: c.tags });

/** Con quién de otro equipo puede tocarle a alguien, según los límites y gustos de cada quien. */
const conQuien = (e, id, ids, tags) => J.candidatos(e, J.persona(e, id), tags).filter(p => !ids.includes(p.id));
const cabe = (e, id, ids, c) => !c.texto.includes('{x}') || conQuien(e, id, ids, c.tags).length > 0;

/** «Ana, Luis u Óscar». Con nombres muy largos, «uno de ustedes». */
const alguna = (e, ids) => { const l = gente(e, ids).map(p => p.nombre), u = l.pop(), s = `${l.join(', ')} ${/^h?[oó]/i.test(u) ? 'u' : 'o'} ${u}`; return s.length <= 36 ? s : '{uno}'; };
/** Una persona del equipo hace algo y las demás beben a cambio. Hacen falta dos que puedan, o no hay nada que decidir. */
export function sacrificio(e, ids) {
  const c = sacar(e, 'SACRIFICIOS', c => ids.filter(i => cabe(e, i, ids, c)).length > 1);
  const l = ids.filter(i => cabe(e, i, ids, c)); return { que: 'sacrificio', crudo: { nivel: c.nivel, texto: c.texto, tags: c.tags }, ops: [...l, 'nadie'], c: carta(e, ids, c, 'Dilema', `${punto(`${alguna(e, l)} ${c.texto}`)}\nA cambio, {resto} {t2}.`) };
}
/** Ya se sabe quién: ahora sí sale con quién le toca. */
export function sacrificar(e, ids, crudo, toca) {
  const l = crudo.texto.includes('{x}') ? conQuien(e, toca, ids, crudo.tags) : [], con = l.length ? J.uno(l) : null, resto = gente(e, ids.filter(i => i !== toca)).map(p => p.nombre);
  return { toca, con: con?.id || null, c: carta(e, ids, crudo, J.persona(e, toca).nombre, `${punto(crudo.texto)}\nA cambio, ${J.juntar(resto)} ${resto.length > 1 ? 'beben' : 'bebe'} {t2}.`, { x: con?.nombre }) };
}
/** Dos condenas y hay que escoger una. */
export function elijan(e, ids) { const c = sacar(e, 'ELIJAN'), [a, b] = [c.texto, c.x].map(x => poner(e, ids, x)); return { que: 'elijan', dos: { a: may(punto(a)), b: may(punto(b)) }, ops: ['a', 'b', 'nadie'], c: carta(e, ids, c, 'Elijan', `${a}\no\n${punto(b)}`) }; }
export const elegido = (e, ids, ev, o) => ({ c: { ...ev.c, titulo: 'Decidido', texto: ev.dos[o] } });
/** El diablo ofrece una ventaja. Rechazarla no cuesta nada; aceptar y no cumplir, sí. */
export function trato(e, ids, premio, multa) {
  const c = sacar(e, 'TRATOS', c => !/[bc]/.test(c.tags) || ids.some(i => J.candidatos(e, J.persona(e, i), c.tags).length)), libre = /[bcr]/.test(c.tags);
  return { que: 'trato', premio, multa: libre ? null : multa, ops: ['si', 'no'], c: carta(e, ids, c, 'Trato', `${premio.x} si ${c.texto}.\n${libre ? 'Rechazarlo no cuesta nada.' : multa === 'carcel' ? 'Si aceptan y no cumplen, su ficha va a la cárcel.' : 'Si aceptan y no cumplen, beben {t3} cada quien.'}`) };
}
/** Pregunta y reto para el equipo entero. */
export function juntos(e, ids, equipo) {
  const p = sacar(e, 'PREGUNTAS'), r = sacar(e, 'RETOS'), cara = (titulo, c) => ({ titulo, texto: poner(e, ids, c.texto, { equipo }), nivel: c.nivel, tags: c.tags, propia: false, con: null });
  return { clase: 'carta', mazo: Math.max(p.nivel, r.nivel) > 2 ? 'infierno' : 'tierra', pregunta: cara('Contesten', p), reto: cara('Háganlo', r), lado: J.suerte() < .5 ? 'pregunta' : 'reto', volteada: false };
}
/** Cada quien elige en secreto si es leal o si se salva a costa de los demás. pago: lo que les toca a los leales; sin él, beben. */
export function traicion(e, ids) { const c = sacar(e, 'TRAICIONES'); return { pago: c.x || null, c: carta(e, ids, c, 'Traición', `${c.texto}\n${c.x ? `Si alguien traiciona, a cada leal le toca ${c.x}.` : 'Si alguien traiciona, cada leal bebe {t3}.'}`) }; }
/** Contestan en secreto y tienen que coincidir. */
export function mente(e, ids) { const c = sacar(e, 'MENTES'); return { ops: c.x === 'mesa' ? e.jugadores.map(p => p.id) : c.x === 'equipo' ? [...ids] : c.x, c: { ...carta(e, ids, c, 'Telepatía', c.texto), mazo: 'cielo' } }; }
/** Un equipo contra otro. Con jurado hay gente de fuera que puede votar. */
export function choque(e, ids, rivales, nombres, jurado) { const c = sacar(e, 'CHOQUES', c => jurado || !c.tags.includes('j')); return { ...carta(e, ids, c, 'Duelo', `${nombres.join(' contra ')}.\n${c.texto}`), tipo: 'duelo', mazo: 'infierno', rival: rivales[0] }; }
