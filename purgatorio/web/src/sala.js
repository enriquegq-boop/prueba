// Sala local: quién juega con su propio celular. No sabe de redes: recibe textos, los revisa y devuelve textos.
// Nada de lo que llega de otro celular se da por bueno: aquí se limpia, y las reglas validan cada jugada.
import * as J from './juego.js'; import * as Q from './parques.js'; import { FIGURAS } from './casillas.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', azar = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const codigoNuevo = () => Array.from({ length: 4 }, () => LETRAS[azar(LETRAS.length)]).join('');
const llaveNueva = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
export const nombreLimpio = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2066-\u2069<>{},]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
const PUEDE = ['tirar', 'mover', 'castigo', 'voltear', 'otra', 'cumplir', 'pasar', 'girar', 'sellar', 'pagar', 'listo', 'votar', 'revelar', 'encender', 'soltar', 'tenia', 'repartir', 'seguir', 'soplar', 'mision', 'deseo', 'relevo', 'elegir', 'diablo', 'hecho'];
export const LIMITE = 16; const GRACIA = 7000; // lo que se espera a quien se le corta la señal

/** Datos con los que entra una persona nueva. */
export function persona(e, { nombre, sexo, figura }) {
  const base = nombreLimpio(nombre); if (!base || e.jugadores.length >= LIMITE) return null; let n = base, i = 2; while (e.jugadores.some(p => p.nombre.toLowerCase() === n.toLowerCase())) n = `${base.slice(0, 13)} ${i++}`;
  const usados = e.jugadores.map(p => p.color); return { id: J.nuevoId(), nombre: n, color: J.COLORES.find(c => !usados.includes(c)) || J.uno(J.COLORES), sexo: 'hmx'.includes(sexo) && sexo ? sexo : 'x', bebe: true, contacto: true, pareja: null, ...(Number.isInteger(figura) && figura >= 0 && figura < FIGURAS.length ? { figura } : {}) };
}

export class Sala {
  /** e: da el estado · jugada(a, quien): la mete en la partida · cambio(): guarda y repinta · enMesa(): si se está viendo el parqués · manda y corta: hacia la red */
  constructor(o) { Object.assign(this, o); this.con = new Map(); this.faltan = new Map(); const e = this.e(), S = e.sala ||= { codigo: codigoNuevo(), llaves: {} }; for (const [k, id] of Object.entries(S.llaves)) if (!J.persona(e, id)) delete S.llaves[k]; }
  get codigo() { return this.e().sala.codigo; }
  /** Personas con su celular conectado, o que se acaban de caer y pueden volver. */
  presentes() { const ids = this.e().jugadores.map(p => p.id); return [...new Set([...[...this.con.values()].map(x => x.id), ...this.faltan.keys()])].filter(i => i && ids.includes(i)); }
  fase() { const P = this.e().partida; return P && P.modo !== 'parques' ? 'otro' : P?.tab && this.enMesa() ? 'juego' : 'espera'; }

  abre(c) { this.con.set(c, { id: null, llave: null, ritmo: 0, t: Date.now() }); }
  cierra(c) {
    const x = this.con.get(c); this.con.delete(c); if (!x?.id || [...this.con.values()].some(y => y.id === x.id)) return;
    clearTimeout(this.faltan.get(x.id)); this.faltan.set(x.id, setTimeout(() => { this.faltan.delete(x.id); const p = J.persona(this.e(), x.id); if (p && this.fase() === 'juego') this.avisar(`${p.nombre} se desconectó: su turno se juega aquí`); this.pasaLista(); }, GRACIA)); this.cambio();
  }
  /** Dice a las reglas quién juega desde su propio celular. */
  pasaLista() { const t = this.e().partida?.tab, ids = this.presentes(); if (t && (ids.length !== t.cel.length || ids.some(i => !t.cel.includes(i)))) this.jugada({ k: 'cel', ids }); else this.difunde(); this.cambio(); }
  sienta(c, id, llave) {
    const x = this.con.get(c), S = this.e().sala; for (const [d, y] of this.con) if (d !== c && y.id === id) { y.id = null; this.di(d, { t: 'otra' }); this.corta(d); }
    const vuelve = this.faltan.has(id); clearTimeout(this.faltan.get(id)); this.faltan.delete(id); x.id = id; x.llave = llave; S.llaves[llave] = id; if (!vuelve) this.llega?.(id); if (!vuelve && this.fase() === 'juego') this.avisar(`${J.persona(this.e(), id).nombre} juega desde su celular`); this.pasaLista(); this.saluda(c);
  }

  mensaje(c, texto) {
    const x = this.con.get(c); if (!x || typeof texto !== 'string' || texto.length > 4000) return; const ya = Date.now(); x.ritmo = Math.max(0, x.ritmo - (ya - x.t) / 100) + 1; x.t = ya; if (x.ritmo > 60) return this.corta(c);
    let m; try { m = JSON.parse(texto); } catch { return; } if (!m || typeof m !== 'object') return; const e = this.e(), S = e.sala;
    if (m.t === 'p') return this.di(c, { t: 'p' });
    if (m.t === 'hola') { const id = typeof m.k === 'string' && Object.prototype.hasOwnProperty.call(S.llaves, m.k) ? S.llaves[m.k] : null; return id && J.persona(e, id) ? this.sienta(c, id, m.k) : this.saluda(c); }
    if (m.t === 'soy') { if (x.id || !J.persona(e, m.id) || this.presentes().includes(m.id)) return this.saluda(c); return this.sienta(c, m.id, llaveNueva()); }
    if (m.t === 'nuevo') {
      if (x.id) return; const p = persona(e, m.p && typeof m.p === 'object' ? m.p : {}); if (!p) return this.di(c, { t: 'no', x: e.jugadores.length >= LIMITE ? 'Ya son 16, no cabe nadie más' : 'Escribe tu nombre' });
      if (e.partida?.tab && this.fase() === 'juego') { if (!this.jugada({ k: 'entra', p })) return; } else e.jugadores.push(p); this.cambio(); x.creo = p.id; return this.sienta(c, p.id, llaveNueva());
    }
    if (!x.id || !J.persona(e, x.id)) return this.saluda(c);
    if (m.t === 'a') { const a = m.a; if (this.fase() !== 'juego' || !a || typeof a !== 'object' || !PUEDE.includes(a.k) || !this.jugada(a.k === 'mision' ? { ...a, id: x.id } : a, x.id)) this.saluda(c); return; }
    if (m.t === 'r') { if (Number.isInteger(m.cara) && m.cara >= 0 && m.cara < 6) this.cara(m.cara, x.id); return; }
    if (m.t === 'yo') { const p = J.persona(e, x.id), q = m.p; if (!q || typeof q !== 'object') return; if ('hmx'.includes(q.sexo) && q.sexo) p.sexo = q.sexo; if (['h', 'm', 't', null].includes(q.gusto)) p.gusto = q.gusto; for (const k of ['bebe', 'contacto']) if (typeof q[k] === 'boolean') p[k] = q[k]; if (Number.isInteger(q.figura) && q.figura >= 0 && q.figura < FIGURAS.length) p.figura = q.figura; this.cambio(); return this.saluda(c); }
    if (m.t === 'adios') { delete S.llaves[x.llave]; const id = x.id; x.id = x.llave = null; if (!e.partida && x.creo === id) J.quitar(e, id); else this.avisar(`${J.persona(e, id).nombre} soltó su celular`); this.pasaLista(); return this.saluda(c); }
  }

  di(c, m) { this.manda(c, JSON.stringify(m)); }
  /** A una conexión: dónde está y qué puede hacer. */
  saluda(c) {
    const x = this.con.get(c), e = this.e(); if (!x) return; if (x.id && !J.persona(e, x.id)) { x.id = null; this.di(c, { t: 'fuera' }); return; }
    if (x.id && this.fase() === 'juego') return this.di(c, { t: 'e', k: x.llave, fx: [], v: Q.vista(e, x.id), yo: this.limites(x.id) }); const estan = this.presentes(), corto = ({ id, nombre, color, figura }) => ({ id, nombre, color, figura });
    this.di(c, { t: 'sala', tu: x.id, k: x.llave, fase: this.fase(), gente: e.jugadores.map(p => ({ ...corto(p), cel: estan.includes(p.id) })), yo: x.id ? this.limites(x.id) : null, juego: e.partida && this.fase() === 'otro' ? e.partida.modo : null, equipos: e.ajustes.modo === 'parques' && Q.deCuantos(e) ? Q.bandos(e) : null });
  }
  limites(id) { const p = J.persona(this.e(), id); return { sexo: p.sexo, gusto: J.gusto(p), bebe: p.bebe !== false, contacto: p.contacto !== false, figura: p.figura ?? null }; }
  /** A todas las conexiones: la jugada que acaba de pasar, o la sala de espera. */
  difunde(fx) { const e = this.e(), juego = this.fase() === 'juego'; for (const [c, x] of [...this.con]) if (fx && juego && x.id && J.persona(e, x.id)) this.di(c, { t: 'e', fx, v: Q.vista(e, x.id) }); else this.saluda(c); }
  cara(k, id) { this.reaccion(k, id); for (const c of this.con.keys()) this.di(c, { t: 'r', cara: k, id }); }
  /** Cierra la sala a todos. Con «olvida», la próxima tendrá otro código. */
  termina(olvida) { for (const c of [...this.con.keys()]) { this.di(c, { t: 'fin' }); this.corta(c); } this.con.clear(); for (const t of this.faltan.values()) clearTimeout(t); this.faltan.clear(); if (olvida) this.e().sala = null; }
}
