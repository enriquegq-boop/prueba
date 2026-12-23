// Reglas del juego, sin interfaz: todo lo de aquí se puede probar con Node.
import { MAZOS, NUNCA, QUIEN, PACTOS, BOMBA, MALDICIONES, MANDAMIENTOS, DUELOS, TODOS, MILAGROS, AGUA, CASTIGOS, SECTORES } from './datos.js';
import { PANAS, PACTOS as PACTOS_PANAS, DUELOS as DUELOS_PANAS } from './datos-panas.js';

/** Uno por cada persona que cabe en la mesa, todos fáciles de distinguir sobre el tablero. */
export const COLORES = ['#d6452b', '#2d6fb8', '#e0a021', '#2f8a5b', '#c2487f', '#6b4fb0', '#17898c', '#a8602c', '#93b01e', '#5fb4dc', '#f08a6c', '#7a1f45', '#ad99cc', '#6d6a24', '#8b8f96', '#c94fe0'];
export const REINOS = ['cielo', 'tierra', 'infierno'];
export const AJUSTES = { modo: 'cartas', atrevido: 3, fuerza: 2, contacto: true, besos: true, ropa: true, celular: true, sorpresas: true, parejas: true, cara: 'destino', soloPropias: false, fichas: 1, equipos: 0, nombres: {}, sin: [], sonido: true, vibra: true };
export const nuevo = () => ({ v: 1, edad: false, jugadores: [], ajustes: { ...AJUSTES }, propias: [], ruleta: [], vistos: {}, partida: null, sala: null });

let azar = Math.random;
export const semilla = s => { azar = s == null ? Math.random : () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const uno = l => l[Math.floor(azar() * l.length)];
export const suerte = () => azar();

/** «Mateo e Icar», pero «Mateo y Hiena». */
const conE = nombre => /^h?i(?!e)/i.test(nombre || '');
/** Tragos según la fuerza elegida. Nunca más de seis sorbos de golpe. */
export const cantidad = (base, fuerza) => Math.min(6, Math.max(1, fuerza <= 1 ? base : fuerza === 2 ? Math.round(base * 1.5) : base * 2));
export const tragos = n => n === 1 ? '1 trago' : `${n} tragos`;
export const rellenar = (texto, fuerza, quien = {}) => texto
  .replace(/ y (?=\{([jkab])\})/g, (y, c) => conE(quien[c]) ? ' e ' : y)
  .replace(/\{t(\d)\}/g, (_, n) => tragos(cantidad(+n, fuerza)))
  .replace(/\{([jkab])\}/g, (_, c) => quien[c] || 'alguien');
/** Une nombres como se dicen: «Ana, Luis y Mateo». */
export const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${conE(l[l.length - 1]) ? 'e' : 'y'} ${l[l.length - 1]}`;
/** Segundos que pide un reto, para ofrecer el cronómetro. */
/** De quien pasa se burla la mesa, menos si era de besos, contacto o ropa: ahí un «no» no se comenta. */
export const burla = tags => /[bcra]/.test(tags || '') ? '' : 'pasa';
export const segundos = t => { const m = t.match(/(\d+) (segundo|minuto)/); return m ? m[1] * (m[2] === 'minuto' ? 60 : 1) : /[Uu]n minuto/.test(t) ? 60 : /[Dd]os minutos/.test(t) ? 120 : 0; };

const permitido = (tags, a) => !(tags.includes('b') && !a.besos) && !(/[ca]/.test(tags) && !a.contacto) && !(tags.includes('r') && !a.ropa) && !(tags.includes('f') && !a.celular);
const cercania = tags => /[bc]/.test(tags), dirigida = tags => /[bcq]/.test(tags);

/** Con quién le tocan besos, contacto y coqueteo: «h», «m» o «t» (quien sea). Si no lo eligió, con el otro sexo. */
export const gusto = p => p.gusto || (p.sexo === 'h' ? 'm' : p.sexo === 'm' ? 'h' : 't');
const acepta = (a, b) => gusto(a) === 't' || gusto(a) === b.sexo;
export const combinan = (a, b) => a.pareja === b.id || (acepta(a, b) && acepta(b, a));
export const hayQuimica = e => e.jugadores.some((a, i) => e.jugadores.some((b, j) => j > i && combinan(a, b)));

/** Cartas entre hombres o entre mujeres: de amigos, para reír. No dependen de con quién quiere besos cada quien. */
const dePanas = tags => /[phm]/.test(tags);
export const panas = (a, b) => a.id !== b.id && 'hm'.includes(a.sexo || '-') && a.sexo === b.sexo && a.pareja !== b.id;
export const hayPanas = e => e.jugadores.some(a => e.jugadores.some(b => panas(a, b)));
const cabePanas = (a, b, tags) => panas(a, b) && !/[hm]/.test(tags.replace(a.sexo, '')) && !(tags.includes('a') && (a.contacto === false || b.contacto === false));

/** Con quién puede tocarle a alguien un reto dirigido: respeta límites personales, parejas y con quién quiere cada persona. */
export function candidatos(e, yo, tags) {
  const otros = e.jugadores.filter(p => p.id !== yo.id);
  if (dePanas(tags)) return otros.filter(p => cabePanas(yo, p, tags));
  if (!dirigida(tags)) return otros;
  if (cercania(tags) && yo.contacto === false) return [];
  const libres = otros.filter(p => combinan(yo, p) && !(cercania(tags) && p.contacto === false));
  if (!e.ajustes.parejas) return libres;
  return yo.pareja ? libres.filter(p => p.id === yo.pareja) : libres.filter(p => !p.pareja);
}

/** Saca una entrada sin repetir hasta agotar el mazo. Pesan más las del nivel elegido. */
export function sacar(e, clave, lista, cabe = () => true) {
  const max = e.ajustes.atrevido;
  let pool = lista.filter(c => c.nivel <= max && permitido(c.tags, e.ajustes) && cabe(c));
  // El infierno no baja el tono: solo da cartas del nivel elegido y del anterior, mientras queden suficientes
  if (clave.startsWith('infierno')) { const fuertes = pool.filter(c => c.propia || c.nivel >= max - 1); if (fuertes.length >= 8) pool = fuertes; }
  if (!pool.length) return null;
  const vistos = new Set(e.vistos[clave] || []);
  let quedan = pool.filter(c => !vistos.has(c.id));
  if (!quedan.length) { const ids = new Set(pool.map(c => c.id)); e.vistos[clave] = (e.vistos[clave] || []).filter(i => !ids.has(i)); quedan = pool; }
  const peso = c => (c.propia ? 3 : 1) * (c.nivel === max ? 4 : c.nivel === max - 1 || dePanas(c.tags) ? 2 : 1), total = quedan.reduce((s, c) => s + peso(c), 0);
  let r = azar() * total, sale = quedan[quedan.length - 1];
  for (const c of quedan) if ((r -= peso(c)) < 0) { sale = c; break; }
  e.vistos[clave] = [...(e.vistos[clave] || []), sale.id];
  return sale;
}
const base = l => l.map(([nivel, texto, tags], i) => ({ id: i, nivel, texto, tags: tags || '' }));
const FIJAS = { nunca: base(NUNCA), quien: base(QUIEN), pacto: base(PACTOS), bomba: base(BOMBA) };
const DE_PANAS = { pacto: base(PACTOS_PANAS), duelo: base(DUELOS_PANAS) };
for (const m of REINOS) for (const l of ['pregunta', 'reto']) { FIJAS[m + l] = base(MAZOS[m][l]); DE_PANAS[m + l] = base(PANAS[m][l]); }
/** A veces, una carta de panas en lugar de la normal. Con «solo mis cartas» no salen. */
const sacarPanas = (e, clave, veces, cabe) => e.ajustes.soloPropias || azar() > veces ? null : sacar(e, 'panas' + clave, DE_PANAS[clave], cabe);

function propias(e, tipo, mazo, lado) {
  return e.propias.filter(c => c.tipo === tipo && (!mazo || c.mazo === mazo) && (c[lado] || '').trim())
    .map(c => ({ id: c.id, nivel: c.nivel || 1, texto: c[lado].trim(), tags: c.tags || '', propia: true }));
}
/** Une el contenido de la app con el propio; con «solo mis cartas» usa las propias si las hay. */
const mezcla = (e, clave, mias) => e.ajustes.soloPropias && mias.length ? mias : [...FIJAS[clave], ...mias];
/** Si ninguna carta propia sirve ahora (por nivel o por límites), se usa el mazo de la app. */
const tomar = (e, clave, mias, cabe) => sacar(e, clave, mezcla(e, clave, mias), cabe) || sacar(e, clave, FIJAS[clave], cabe);
export const contar = e => REINOS.reduce((s, m) => s + FIJAS[m + 'pregunta'].length + FIJAS[m + 'reto'].length, 0) + FIJAS.nunca.length + FIJAS.quien.length + FIJAS.pacto.length + FIJAS.bomba.length + Object.values(DE_PANAS).reduce((s, l) => s + l.length, 0) + e.propias.length;

export const actual = e => e.jugadores[e.partida.turno % e.jugadores.length];
export const persona = (e, id) => e.jugadores.find(p => p.id === id);

/** Terceras personas posibles para {k}, una vez elegida {j}. */
const terceras = (gente, j, tags) => gente.filter(p => p.id !== j?.id && (!tags.includes('t') || combinan(j, p)));
function dirigir(e, yo, c) {
  let gente = candidatos(e, yo, c.tags); if (/\{k\}/.test(c.texto)) gente = gente.filter(p => terceras(gente, p, c.tags).length);
  const j = gente.length ? uno(gente) : null, resto = terceras(gente, j, c.tags), k = resto.length ? uno(resto) : null;
  return { texto: rellenar(c.texto, e.ajustes.fuerza, { j: j?.nombre, k: k?.nombre }), nivel: c.nivel, tags: c.tags, propia: !!c.propia, con: /\{j\}/.test(c.texto) ? j?.id : null, y: /\{k\}/.test(c.texto) ? k?.id : null };
}
export function carta(e, mazo) {
  const yo = actual(e), cabe = c => { const g = candidatos(e, yo, c.tags); return ((!/\{j\}/.test(c.texto) && !dirigida(c.tags)) || g.length > 0) && (!/\{k\}/.test(c.texto) || g.some(p => terceras(g, p, c.tags).length)); };
  // Cuanta más gente de su mismo sexo hay en la mesa, más seguido le tocan
  const amigos = e.jugadores.filter(p => panas(yo, p)).length, veces = .2 + .25 * amigos / Math.max(1, e.jugadores.length - 1);
  const lado = l => { const c = amigos ? sacarPanas(e, mazo + l, veces, cabe) : null; return c ? { ...dirigir(e, yo, c), titulo: `${l === 'reto' ? 'Reto' : 'Pregunta'} ${yo.sexo === 'm' ? 'de amigas' : 'de panas'}` } : dirigir(e, yo, tomar(e, mazo + l, propias(e, 'carta', mazo, l), cabe)); };
  return { clase: 'carta', mazo, pregunta: lado('pregunta'), reto: lado('reto'), lado: azar() < .5 ? 'pregunta' : 'reto', volteada: false };
}

const TITULOS = { maldicion: 'Maldición', mandamiento: 'Mandamiento', milagro: 'Milagro', duelo: 'Duelo', todos: 'Toda la mesa', agua: 'Agua bendita' };
const DE = { maldicion: 'infierno', mandamiento: 'tierra', milagro: 'cielo', duelo: 'infierno', todos: 'tierra', agua: 'cielo' };
const TEXTOS = { maldicion: base(MALDICIONES), mandamiento: base(MANDAMIENTOS), milagro: base(MILAGROS), duelo: base(DUELOS), todos: base(TODOS), agua: base(AGUA) };
/** rivales: entre quiénes sale el rival de un duelo. Si no se dice, cualquiera. */
export function especial(e, tipo, rivales) {
  const yo = actual(e), rival = uno(e.jugadores.filter(p => rivales ? rivales.includes(p.id) : p.id !== yo.id));
  const c = (tipo === 'duelo' && panas(yo, rival) && sacarPanas(e, 'duelo', .5, c => cabePanas(yo, rival, c.tags))) || sacar(e, 'x' + tipo, TEXTOS[tipo], c => tipo !== 'duelo' || c.nivel < 2 || !panas(yo, rival) || combinan(yo, rival)), otro = e.jugadores.filter(p => p.id !== yo.id && p.id !== rival.id);
  const texto = rellenar(c.texto, e.ajustes.fuerza, { j: tipo === 'duelo' ? (otro.length ? uno(otro).nombre : 'alguien famoso') : rival.nombre });
  return { clase: 'especial', tipo, mazo: DE[tipo], titulo: TITULOS[tipo], texto: tipo === 'duelo' ? `${yo.nombre} contra ${rival.nombre}. ${texto}` : texto, rival: tipo === 'duelo' ? rival.id : null };
}
/** ¿Sale una sorpresa en lugar de la carta? */
export const sorpresa = (e, mazo) => {
  if (!e.ajustes.sorpresas || e.partida.jugadas < 2 || azar() > .17) return null;
  return uno({ cielo: ['milagro', 'todos', 'milagro'], tierra: ['mandamiento', 'todos', 'duelo'], infierno: ['maldicion', 'duelo', 'maldicion'] }[mazo]);
};

export const nunca = e => { const c = tomar(e, 'nunca', propias(e, 'nunca', null, 'texto')); return { clase: 'nunca', mazo: 'infierno', titulo: 'Yo nunca', texto: `Yo nunca ${c.texto.replace(/^yo nunca\s+/i, '').replace(/\.$/, '')}.`, propia: !!c.propia }; };
export const quien = e => { const c = tomar(e, 'quien', propias(e, 'quien', null, 'texto')); return { clase: 'quien', mazo: 'tierra', titulo: '¿Quién?', texto: `¿Quién es más capaz de ${c.texto.replace(/^(¿?quién es más (capaz de|probable que)\s+)/i, '').replace(/[.?]+$/, '')}?`, propia: !!c.propia }; };
export const bomba = e => sacar(e, 'bomba', FIJAS.bomba).texto;
export function botella(e) {
  const yo = actual(e), b = uno(e.jugadores.filter(p => p.id !== yo.id));
  const cabe = c => candidatos(e, yo, c.tags).some(p => p.id === b.id), p = panas(yo, b) ? sacarPanas(e, 'pacto', .6, cabe) : null, c = p || sacar(e, 'pacto', FIJAS.pacto, cabe);
  return { clase: 'pacto', mazo: c.nivel > 2 ? 'infierno' : 'tierra', titulo: !p ? 'Pacto' : yo.sexo === 'm' ? 'Pacto de amigas' : 'Pacto de panas', texto: rellenar(c.texto, e.ajustes.fuerza, { a: yo.nombre, b: b.nombre }), tags: c.tags, con: b.id };
}
export const sectores = e => [...SECTORES, ...e.ruleta.map(r => ({ id: 'propia', texto: r, color: 'propia' }))].map(s => ({ ...s, texto: rellenar(s.texto, e.ajustes.fuerza) }));

// ───── Partida
const cuenta = () => ({ hechos: 0, pasadas: 0, tragos: 0, alma: 0, desdeAgua: 0, escudos: 0 });
export function empezar(e) {
  e.partida = { turno: 0, jugadas: 0, modo: e.ajustes.modo, puntos: Object.fromEntries(e.jugadores.map(p => [p.id, cuenta()])), maldiciones: [], mandamientos: [], inicio: Date.now(), agua: 0 };
}
export const puntos = (e, id) => e.partida.puntos[id] ||= cuenta();
export const cadaAgua = e => e.ajustes.fuerza === 0 ? Infinity : e.jugadores.length * (e.ajustes.fuerza === 3 ? 3 : 4);
export const tocaAgua = e => e.partida.jugadas - e.partida.agua >= cadaAgua(e);

/** Anota tragos. Tras diez sorbos seguidos avisa de que el siguiente sea de agua. */
export function beber(e, id, n) {
  const p = puntos(e, id), quien = persona(e, id);
  if (e.ajustes.fuerza === 0 || quien.bebe === false) return { castigo: uno(CASTIGOS) };
  p.tragos += n; p.desdeAgua += n;
  if (p.desdeAgua > 10) { p.desdeAgua = 0; return { n, agua: true }; }
  return { n };
}
const ALMA = { cielo: 2, tierra: 0, infierno: -2 };
export function cumplir(e, c) { const p = puntos(e, actual(e).id); p.hechos++; p.alma += ALMA[c.mazo]; }
export const costoPasar = (e, c) => cantidad({ cielo: 1, tierra: 2, infierno: 3 }[c.mazo], e.ajustes.fuerza);
export function pasar(e, c) {
  const yo = actual(e), p = puntos(e, yo.id); p.pasadas++; p.alma -= 1;
  if (p.escudos > 0) { p.escudos--; return { escudo: true }; }
  return beber(e, yo.id, costoPasar(e, c));
}
export function aplicar(e, c, perdio) {
  const yo = actual(e), P = e.partida;
  if (c.tipo === 'maldicion') { P.maldiciones.push({ id: yo.id, texto: c.texto, quedan: 3 }); puntos(e, yo.id).alma -= 1; }
  if (c.tipo === 'mandamiento') P.mandamientos = [...P.mandamientos, c.texto].slice(-2);
  if (c.tipo === 'milagro') { const p = puntos(e, yo.id); p.escudos++; p.alma += 1; }
  if (c.tipo === 'agua') { P.agua = P.jugadas; for (const p of e.jugadores) puntos(e, p.id).desdeAgua = 0; }
  if (c.tipo === 'duelo' && perdio) return beber(e, perdio, cantidad(2, e.ajustes.fuerza));
  return null;
}
export function siguiente(e) {
  const P = e.partida, yo = actual(e);
  P.maldiciones = P.maldiciones.map(m => m.id === yo.id ? { ...m, quedan: m.quedan - 1 } : m).filter(m => m.quedan > 0);
  P.jugadas++; P.turno = (P.turno + 1) % e.jugadores.length;
}
export function quitar(e, id) {
  const i = e.jugadores.findIndex(p => p.id === id); if (i < 0) return;
  e.jugadores = e.jugadores.filter(p => p.id !== id).map(p => p.pareja === id ? { ...p, pareja: null } : p);
  if (e.partida) { const P = e.partida; if (i < P.turno) P.turno--; if (P.turno >= e.jugadores.length) P.turno = 0; P.maldiciones = P.maldiciones.filter(m => m.id !== id); delete P.puntos[id]; }
}
export const emparejar = (e, a, b) => { e.jugadores = e.jugadores.map(p => p.id === a ? { ...p, pareja: b } : p.id === b ? { ...p, pareja: a } : (p.pareja === a || p.pareja === b) ? { ...p, pareja: null } : p); };

// ───── Juicio final
export function juicio(e) {
  const l = e.jugadores.map(p => ({ ...p, ...puntos(e, p.id) })), max = Math.max(1, ...l.map(p => Math.abs(p.alma)));
  const reino = p => p.alma >= 2 ? 'cielo' : p.alma <= -2 ? 'infierno' : 'tierra';
  const mejor = (k, min = 1) => { const m = Math.max(...l.map(p => p[k])); return m >= min ? l.filter(p => p[k] === m).map(p => p.nombre) : []; };
  return { gente: l.map(p => ({ ...p, reino: reino(p), altura: p.alma / max })).sort((a, b) => b.alma - a.alma), premios: [['Más valiente', mejor('hechos')], ['Más sed', mejor('tragos')], ['Más gallina', mejor('pasadas')]].filter(x => x[1].length && x[1].length < Math.max(2, l.length)) };
}

// ───── Compartir cartas propias por mensaje
const LIMPIO = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 180);
export const exportar = e => 'PURGATORIO1:' + btoa(unescape(encodeURIComponent(JSON.stringify(e.propias.map(({ id, ...c }) => c)))));
export function importar(e, texto) {
  const m = String(texto).match(/PURGATORIO1:([A-Za-z0-9+/=]+)/); if (!m) return -1;
  let l; try { l = JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch { return -1; }
  if (!Array.isArray(l)) return -1;
  const firma = c => [c.tipo, c.mazo, c.pregunta, c.reto, c.texto].join('|'), hay = new Set(e.propias.map(firma)); let n = 0;
  for (const c of l.slice(0, 500)) {
    if (!['carta', 'nunca', 'quien'].includes(c?.tipo)) continue;
    const x = { id: nuevoId(), tipo: c.tipo, nivel: Math.min(4, Math.max(1, Math.round(c.nivel) || 1)), tags: /^[bcrfq]*$/.test(c.tags || '') ? c.tags || '' : '' };
    if (c.tipo === 'carta') { x.mazo = REINOS.includes(c.mazo) ? c.mazo : 'tierra'; x.pregunta = LIMPIO(c.pregunta); x.reto = LIMPIO(c.reto); if (!x.pregunta && !x.reto) continue; } else if (!(x.texto = LIMPIO(c.texto))) continue;
    if (hay.has(firma(x))) continue; hay.add(firma(x)); e.propias.push(x); n++;
  }
  return n;
}
let serie = 0;
export const nuevoId = () => Date.now().toString(36) + (serie++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
