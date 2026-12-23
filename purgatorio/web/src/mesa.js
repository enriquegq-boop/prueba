// Pantalla del parqués. Muestra una vista (parques.js) y anima, en orden, los efectos que llegan con ella.
// No decide nada: pide cada jugada con manda() y espera la respuesta. Por eso sirve igual en el celular que creó la partida y en los demás.
import { html } from 'htm/preact';
import { CASILLAS } from './datos.js'; import { tragos, segundos } from './juego.js'; import * as Q from './parques.js';
import { Tablero } from './tablero.js'; import { sonar, estado as SON } from './sonido.js'; import { I } from './iconos.js';
import { Boton, Redondo, Moneda, Casilla, Peon, Reloj, Hoja, toca, juntar } from './piezas.js';

export const CARAS = ['😂', '🔥', '😱', '👏', '🍻', '💀'];
const firma = c => c.mazo + (c.texto || c.pregunta.texto + c.reto.texto), delicado = x => /[bcrq]/.test(x);
const SIEMPRE = ['aviso', 'arde', 'podio', 'reinicia']; // efectos que no se saltan ni con prisa: dejan algo cambiado
const SALAS = { ruleta: 'ruleta', botella: 'botella', bomba: 'bomba' };
let serie = 0;

export class Mesa {
  /** yo: a quién pertenece este celular. Sin yo, es el que creó la partida y juega por todos los que no tienen el suyo. */
  constructor({ esc, yo = null, manda, pinta, avisar }) { Object.assign(this, { esc, yo, manda, pinta, avisar, v: null, cola: [], anda: false, viva: true, caras: [], letrero: null, carta: null, forzar: null }); this.tab = esc.tablero || new Tablero(esc); this.limpia(); }
  limpia() { this.sel = []; this.dado = {}; this.ficha = null; }
  persona(id) { return this.v.gente.find(p => p.id === id); }
  nom(id) { return this.persona(id)?.nombre || ''; }
  mio(id) { return this.yo ? id === this.yo : !this.v.tab.cel.includes(id) || this.forzar === this.v.tab.s; }
  puedo(ids) { return ids.some(i => this.mio(i)); }
  /** Quien tiene la palabra ahora. */
  get turno() { const ev = this.v.tab.ev; return ev?.t === 'bomba' && ev.paso === 'ardiendo' && ev.red ? ev.tiene : ev ? ev.id : this.v.turno; }
  /** Brazo que queda abajo: el propio, o el de quien juega si el celular es de todos. */
  frente(v = this.v) { const t = v.tab, l = this.yo ? [this.yo] : v.gente.map(p => p.id).filter(i => !t.cel.includes(i)), c = l.length === 1 && t.casas.find(x => x.ids.includes(l[0])); return c ? c.k : t.turno; }

  /** Entra a la partida, recién abierta o a medias. */
  abrir(v) { const { esc } = this; this.v = v; this.cola = []; this.carta = this.letrero = null; this.clave = ''; esc.esconder(); esc.quitarAlmas(); esc.mostrarMazos(true); this.nueva(null); this.anda = true; this.pinta(); this.tab.poner(v); this.sitio(180); this.asienta().catch(console.error).then(() => { this.anda = false; this.pinta(); this.bombea(); }); }
  cerrar() { this.viva = SON.mudo = false; this.cola = []; this.esc.cada = null; this.tab.desmarcar(); this.tab.g.visible = false; this.esc.quitarAlmas(); }
  llega(fx, v) { this.cola.push({ fx, v }); this.bombea(); }
  /** En un celular invitado solo suena lo suyo: lo demás ya se oye en el que creó la partida. */
  calla(f, v) { SON.mudo = !!this.yo && !this.mio(this.turno) && !(f?.i != null && Q.casa(v.tab, Math.floor(f.i / 10))?.ids.includes(this.yo)); }
  async bombea() {
    if (this.anda || !this.cola.length || !this.viva) return; this.anda = true; this.pinta();
    while (this.cola.length && this.viva) {
      let { fx, v } = this.cola.shift(); const prisa = this.cola.length > 2 || document.hidden, antes = this.v;
      // Muy atrasado, como al volver de otra app: de todo lo que falta solo se muestra cómo quedó
      if (prisa && this.cola.length) { fx = [fx, ...this.cola.map(x => x.fx)].flat(); v = this.cola.pop().v; this.cola = []; }
      for (const f of fx) { if (!this.viva) return; this.calla(f, v); if (!prisa || SIEMPRE.includes(f.f)) try { await EFECTO[f.f]?.call(this, f, v); } catch (x) { console.error(x); } }
      if (!this.viva) return; SON.mudo = false; this.v = v; this.nueva(antes); this.calla(); try { await this.asienta(prisa); } catch (x) { console.error(x); }
    }
    SON.mudo = false; this.anda = false; this.pinta();
  }
  /** Si cambió el momento, se olvida lo que se había marcado y se avisa a quien le toca. */
  nueva(antes) {
    const t = this.v.tab, k = `${t.s}|${t.ev?.t}|${t.ev?.id}|${t.ev?.tiene}`; if (k === this.clave) return; this.clave = k; this.limpia();
    if (t.fase === 'mover') { const mejor = [...t.ops].sort((a, b) => b.come.length - a.come.length || b.p - a.p)[0]; this.ficha = mejor.i; }
    if (this.yo && antes && this.puedo(Q.responden(t)) && !antes.tab.ev?.votan) sonar('turno');
  }
  /** Aire que dejan arriba y abajo los botones, en puntos de pantalla. */
  sitio(abajo) { const { a, b } = this.esc.borde; this.esc.margen = { arriba: 84 + a, abajo: abajo + b }; }

  /** Deja la escena como dice el estado: tablero, carta o sala. */
  async asienta(prisa) {
    const { esc, tab, v } = this, t = v.tab, ev = t.ev, d = prisa ? .05 : 1; tab.poner(v); tab.desmarcar(); if (ev?.t !== 'bomba') esc.cada = null; if (t.fase === 'fin') return this.podio();
    if (ev?.c) { this.vista = 'carta'; if (firma(ev.c) !== this.carta) return this.saca(ev.c); if (ev.c.clase === 'carta' && ev.c.lado !== this.lado) { this.lado = ev.c.lado; await esc.voltear(); } if (esc.donde !== ev.c.mazo) await esc.ir(ev.c.mazo, d); return; }
    if (this.carta) { this.carta = null; esc.esconder(); }
    const s = SALAS[ev?.t]; if (s) {
      this.vista = s; this.sitio(200); if (s === 'ruleta') { if (esc.salas.bomba) esc.salas.bomba.visible = false; esc.ruleta(ev.sectores); } if (s === 'botella') esc.botella(ev.gente.map(i => this.persona(i))); if (s === 'bomba') this.bomba(ev); if (esc.donde !== s) await esc.ir(s, d * 1.2); return;
    }
    // En el tablero no se espera a la cámara: los botones salen ya
    this.vista = 'tablero'; if (t.fase === 'mover') { this.enfoca(prisa ? .05 : .8); return; }
    if (ev) this.sitio(Math.min(esc.h * .5, 150 + (ev.lista?.length || 3) * 58)); else { this.sitio(t.cel.length ? 214 : 176); tab.marcar(v); } tab.todo(this.frente(), d * 1.1);
  }
  enfoca(dur = .7) { const { v, tab } = this, t = v.tab, f = Q.ficha(t, this.ficha), varias = new Set(t.ops.map(o => o.i)).size > 1; this.sitio(this.puedo([v.turno]) ? varias ? 268 : 212 : 200); tab.marcar(v, f.i); return tab.mirar([tab.punto(f.k, f.p), ...t.ops.filter(o => o.i === f.i).map(o => tab.punto(f.k, o.p))], { vuelta: tab.de(this.frente()), incl: .98, min: 9, aire: 3, dur }); }
  async saca(c) { const { esc } = this, t = this.v.tab, filas = c.clase === 'quien' || (c.clase === 'nunca' && !this.yo) ? Math.min(innerHeight * .27, Math.ceil(this.v.gente.length / 3) * 54) : 0, { a, b } = esc.borde; this.vista = 'carta'; this.carta = firma(c); this.lado = c.lado; esc.mostrarMazos(true); esc.margen = { arriba: 92 + a, abajo: (filas ? 132 + filas : t.cel.length && !this.yo ? 200 : 164) + b }; await esc.sacar(c); }
  bomba(ev) {
    const { esc } = this, aqui = ev.paso !== 'ardiendo' || !ev.red || this.puedo([ev.tiene]); if (esc.salas.ruleta) esc.salas.ruleta.visible = false; if (ev.paso === 'explotada') return; if (!esc.salas.bomba?.visible) esc.bomba(); esc.salas.bomba.visible = aqui; if (ev.paso === 'lista') { esc.cada = null; return esc.arder(0, 0); }
    const t0 = this.t0 ||= performance.now(); let sig = 0, mecha = 0; esc.cada = () => { const s = (performance.now() - t0) / 1000, u = Math.min(.999, s / ev.dura); esc.arder(Math.min(1, u * .8 + (u > .9 ? (u - .9) * 2 : 0)), u ** 2); if (!aqui) return; if (s > sig) { sonar('pulso'); sig = s + (u > .85 ? .16 : u > .6 ? .32 : u > .3 ? .6 : 1); } if (s > mecha) { sonar('mecha'); mecha = s + .22; } };
  }
  async podio() {
    if (this.vista === 'podio') return; this.vista = 'podio'; this.carta = null; this.esc.esconder(); this.esc.mostrarMazos(false); this.tab.g.visible = false; const l = Q.clasificacion(this.v.tab), n = l.length;
    sonar('gong'); await this.esc.juicio(l.flatMap((c, i) => c.ids.map(id => ({ ...this.persona(id), color: c.color, reino: i === 0 ? 'cielo' : i === n - 1 ? 'infierno' : 'tierra' }))));
  }

  // ───── Lo que hace el dedo
  hacer(a, libre) { if (this.anda && !libre) return; this.manda(libre ? a : { ...a, s: this.v.tab.s }); }
  elige(i) { this.ficha = i; this.pinta(); this.enfoca(); }
  marca(id, varios) { this.sel = this.sel.includes(id) ? this.sel.filter(i => i !== id) : varios ? [...this.sel, id] : [id]; this.pinta(); }
  /** Jugar desde aquí por alguien que sí tiene su celular, por si se le apagó. */
  tomar() { this.forzar = this.v.tab.s; this.pinta(); }
  cara(k, id) { const c = { k, x: 8 + Math.random() * 76, n: ++serie, id }; this.caras.push(c); setTimeout(() => { this.caras = this.caras.filter(o => o !== c); this.pinta(); }, 2600); this.pinta(); }
  baja(ev) { (this.dedos ||= new Map()).set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); this.ini = { x: ev.clientX, y: ev.clientY, lejos: false, giro: this.vista === 'carta' && !this.anda && this.volteable() }; ev.target.setPointerCapture?.(ev.pointerId); }
  mueve(ev) {
    const d = this.dedos?.get(ev.pointerId); if (!d || !this.ini) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y, otro = [...this.dedos].find(([k]) => k !== ev.pointerId)?.[1], v = this.esc.vista; if (Math.hypot(ev.clientX - this.ini.x, ev.clientY - this.ini.y) > 10) this.ini.lejos = true;
    if (this.vista === 'tablero' && !this.anda && this.ini.lejos) { if (otro) { const a = Math.hypot(d.x - otro.x, d.y - otro.y), b = Math.hypot(ev.clientX - otro.x, ev.clientY - otro.y); this.esc.viaje = {}; v.z = Math.max(16, Math.min(80, v.z * a / Math.max(20, b))); } else this.tab.arrastrar(dx, dy); }
    if (this.ini.giro) this.esc.tiron = Math.max(-1.35, Math.min(1.35, (ev.clientX - this.ini.x) / 120)); d.x = ev.clientX; d.y = ev.clientY;
  }
  sube(ev) {
    this.dedos?.delete(ev.pointerId); const i = this.ini; if (!i || this.dedos?.size) return; this.ini = null; const t = this.v.tab, ev0 = t.ev; if (i.giro) { if (Math.abs(this.esc.tiron) > .95) this.hacer({ k: 'voltear' }); else this.esc.soltar(); return; } if (i.lejos || this.anda || ev.type === 'pointercancel') return;
    if ((this.vista === 'ruleta' || this.vista === 'botella') && this.puedo([ev0.id])) return this.hacer({ k: 'girar' }); if (this.vista !== 'tablero') return; const o = this.tab.tocar(i.x, i.y); if (!o) return;
    if (o.opcion != null) { if (this.puedo([this.v.turno])) { sonar('toque'); this.hacer({ k: 'mover', o: o.opcion }); } return; } const m = Q.medida(t.N), k = o.losa < m.T ? t.casillas[o.losa] : 'subida'; sonar('toque');
    if (t.fase === 'mover') { const f = t.fichas.find(x => x.k === t.turno && t.ops.some(q => q.i === x.i) && this.tab.indice(x.k, x.p) === o.losa); if (f && f.i !== this.ficha) return this.elige(f.i); } this.avisar(`${CASILLAS[k].nombre}. ${CASILLAS[k].nota}`);
  }
  volteable() { const ev = this.v.tab.ev; return ev?.t === 'carta' && !!ev.gira && this.puedo([ev.id]); }
}

// ───── Cómo se ve cada efecto. «v» es el estado al que se llega después de todos.
const EFECTO = {
  async reinicia(f, v) { this.esc.quitarAlmas(); this.esc.mostrarMazos(true); this.tab.poner(v); if (!v.tab.ev) { this.vista = 'tablero'; this.sitio(176); await this.tab.todo(this.frente(v), 1.3); } },
  async turno(f, v) { this.letrero = null; if (this.carta) { this.carta = null; this.esc.esconder(); } this.t0 = 0; this.tab.poner(v); this.v = v; this.pinta(); this.vista = 'tablero'; this.sitio(v.tab.cel.length ? 214 : 176); await this.tab.todo(this.frente(v), .9); },
  async dados(f) { this.tab.desmarcar(); if (this.esc.donde !== 'tablero' || this.tab.sigue) await this.tab.todo(this.frente(), .6); await this.tab.tirar(f.d); await this.esc.pausa(.3); },
  async letrero(f) { this.letrero = { ...f, n: ++serie }; this.pinta(); sonar('campana'); await this.esc.pausa(f.x ? 2 : 1.35); this.letrero = null; this.pinta(); },
  anda(f) { return this.tab.andar(f.i, f.de, f.a); }, salta(f) { return this.tab.saltar(f.i, f.a, f.a > f.de); }, sale(f) { return this.tab.salir(f.i); }, corona(f) { return this.tab.coronar(f.i); },
  come(f) { return this.tab.aLaCarcel(f.i, 'come'); }, traga(f) { return this.tab.aLaCarcel(f.i, 'traga'); }, soplo(f) { return this.tab.aLaCarcel(f.i, 'soplo'); },
  carta(f) { return this.saca(f.c); }, async voltea() { this.lado = this.lado === 'reto' ? 'pregunta' : 'reto'; await this.esc.voltear(); }, async guarda(f) { if (!this.carta) return; this.carta = null; await this.esc.guardar(f.bien); this.esc.esconder(); },
  async ruleta(f) { await this.esc.girar(f.i, f.r); await this.esc.pausa(.7); }, async botella(f) { await this.esc.apuntar(f.i, f.r); await this.esc.pausa(.5); }, arde() { this.t0 = 0; }, pasa() { sonar('salta'); },
  async explota(f, v) { const { esc } = this; esc.cada = null; this.t0 = 0; this.fogon = ++serie; if (!esc.salas.bomba?.visible) esc.bomba(); esc.explotar(); this.pinta(); await esc.pausa(1.1); this.fogon = 0; },
  aviso(f) { this.avisar(f.x); }, async mision(f) { this.letrero = { mision: f, n: ++serie }; this.pinta(); sonar('gloria'); await this.esc.pausa(4.2); this.letrero = null; this.pinta(); },
  async victoria(f) { this.tab.fiesta(); this.sitio(120); await this.tab.todo(f.k, 1.4, 1); await this.esc.pausa(.9); }, podio() { this.vista = ''; },
};

// ───── Piezas de la pantalla
const Cabeza = ({ m, menu, sobre }) => {
  const v = m.v, t = v.tab, ev = t.ev, id = m.turno, p = m.persona(id), votan = ev?.votan, mal = v.males.filter(x => x.id === id).pop(), regla = v.reglas[v.reglas.length - 1], agua = ev?.c?.tipo === 'agua', c = t.casas.find(x => x.ids.includes(id)); if (!p) return null;
  return html`<div class="cabeza"><div class=${'turno' + (m.yo && m.mio(id) && !votan ? ' tuyo' : '')} key=${id + v.jugadas}><${Moneda} p=${p} g/><div><small>${agua ? 'Pausa' : votan ? 'Votan' : m.yo && m.mio(id) ? 'Te toca' : ev && id !== v.turno ? 'Le toca a' : 'Turno de'}</small><b>${agua || votan ? 'Todos' : p.nombre}</b></div>${p.escudos > 0 && html`<span class="esc" title="Escudos">${I.escudo}${p.escudos}</span>`}${c && html`<${Peon} c=${c}/>`}</div>${v.mision && sobre && html`<button class=${'red sobre' + (v.mision.lista ? ' hay' : '')} aria-label="Misión secreta" onClick=${toca(sobre)}>${I.sobre}</button>`}<${Redondo} icono="menu" nombre="Menú" onClick=${menu}/></div>
    ${(mal || regla) && !(ev?.t === 'bomba') && html`<button class=${'tira' + (mal ? ' mal' : '')} onClick=${toca(menu)}>${mal ? html`<b>Maldición:</b> ${mal.texto}` : html`<b>Mandamiento:</b> ${regla}`}</button>`}
    ${t.soplo && !m.anda && m.v.gente.some(q => m.mio(q.id) && !Q.casa(t, t.soplo.k)?.ids.includes(q.id)) && html`<button class="soplar" onClick=${toca(() => m.hacer({ k: 'soplar' }, true))}>${I.soplo}<span><b>¡Sopla!</b> ${m.nom(t.soplo.id)} podía comer y no quiso</span></button>`}`;
};
/** Carrera del infierno al cielo: se ve de un vistazo quién va ganando. */
const Carrera = ({ m }) => html`<div class="carrera" aria-hidden="true"><${Casilla} tipo="infierno"/><div>${Q.clasificacion(m.v.tab).reverse().map((c, i, l) => html`<span key=${c.k} style=${`left:calc(${c.avance * 100}% + ${l.slice(0, i).filter(o => Math.abs(o.avance - c.avance) < .03).length * 13}px)`}><${Peon} c=${c}/></span>`)}</div><${Casilla} tipo="cielo"/></div>`;
const Caras = ({ m }) => m.v.tab.cel.length > 0 && html`<div class="caras">${CARAS.map((c, k) => html`<button aria-label=${`Reaccionar ${c}`} onClick=${toca(() => m.manda({ cara: k }))}>${c}</button>`)}</div>`;
/** Lo que ve quien no tiene la palabra. */
const Espera = ({ m, id, x, children }) => html`<div class="acciones"><p class="guia">${x}</p>${children}<${Caras} m=${m}/>${!m.yo && id && html`<${Boton} tipo="texto" onClick=${() => m.tomar()}>Hacerlo por ${m.nom(id)}<//>`}</div>`;
const Nombres = ({ m, ids, varios, elige }) => html`<div class="fichas mesa">${ids.map(id => { const p = m.persona(id), on = m.sel.includes(id); return html`<button aria-pressed=${on} class=${'fi' + (on ? ' on' : '')} onClick=${toca(() => elige ? elige(id) : m.marca(id, varios))}><${Moneda} p=${p}/>${p.nombre}</button>`; })}</div>`;

function Tirar({ m }) {
  const { v } = m, t = v.tab, id = v.turno, mias = Q.deCasa(t, t.turno), presas = mias.every(f => f.p < 0 || f.p >= Q.medida(t.N).meta); if (!m.puedo([id])) return html`<${Espera} m=${m} id=${id} x=${`${m.nom(id)} va a tirar los dados`}><${Carrera} m=${m}/><//>`;
  return html`<div class="acciones"><${Carrera} m=${m}/>${(presas || t.pares > 0) && html`<p class="guia">${presas ? 'Estás en la cárcel. Se sale con pares' : 'Sacaste pares: tiras otra vez'}</p>`}<${Boton} icono="dado" onClick=${() => m.hacer({ k: 'tirar' })}>Tirar los dados<//><${Caras} m=${m}/></div>`;
}
function Mover({ m }) {
  const { v } = m, t = v.tab, id = v.turno, fichas = [...new Set(t.ops.map(o => o.i))], casa = Q.casa(t); if (!m.puedo([id])) return html`<${Espera} m=${m} id=${id} x=${`${m.nom(id)} sacó ${t.dados[0]} y ${t.dados[1]}. Está eligiendo`}/>`;
  return html`<div class="acciones">${fichas.length > 1 && html`<div class="fichas mesa">${fichas.map(i => html`<button aria-pressed=${m.ficha === i} class=${'fi' + (m.ficha === i ? ' on' : '')} onClick=${toca(() => m.elige(i))}><${Peon} c=${casa}/>Ficha ${i % 10 + 1}</button>`)}</div>`}
    <div class="opc">${t.ops.map((o, n) => o.i === m.ficha && html`<button class=${o.come.length ? 'come' : ''} onClick=${toca(() => m.hacer({ k: 'mover', o: n }))}><i>${o.d}</i><${Casilla} tipo=${o.come.length ? 'comida' : o.c} color=${o.c === 'subida' ? casa.color : t.casas.find(c => c.k === Math.floor(Q.lugar(Q.medida(t.N), t.turno, o.p) / Q.medida(t.N).A))?.color}/><b>${o.come.length ? `Te comes a ${juntar([...new Set(o.come.map(i => m.nom(Q.casa(t, Math.floor(i / 10)).ids[0])))])}` : CASILLAS[o.c].nombre}</b></button>`)}</div></div>`;
}
function Carta({ m }) {
  const { v } = m, ev = v.tab.ev, c = ev.c, k = c[c.lado], s = segundos(k.texto), clave = c.lado + k.texto, reloj = s > 0 && html`<${Reloj} key=${clave} s=${s}/>`; if (!m.puedo([ev.id])) return html`<${Espera} m=${m} id=${ev.id} x=${`${m.nom(ev.id)} cumple o paga`}>${reloj}<//>`;
  return html`<div class="acciones">${ev.soborno && html`<p class="guia">Si cumples, el diablo te deja salir</p>`}<div class="par chico">${ev.gira && html`<${Boton} tipo="liso" icono="voltear" onClick=${() => m.hacer({ k: 'voltear' })}>${ev.gira === 'trago' ? 'Voltear: 1 trago' : 'Voltear'}<//>`}${reloj}${delicado(k.tags) && c.lado === 'reto' && html`<${Boton} tipo="liso" icono="otra" onClick=${() => m.hacer({ k: 'otra' })}>Otra gratis<//>`}</div>
    <div class="par"><${Boton} tipo="reino" icono=${ev.paga === 'escudo' ? 'escudo' : null} onClick=${() => m.hacer({ k: 'pasar' })}>${ev.paga === 'escudo' ? 'Usar escudo' : ev.paga === 'castigo' ? 'Paso: castigo' : `Paso: bebo ${ev.paga}`}<//><${Boton} icono="listo" onClick=${() => m.hacer({ k: 'cumplir' })}>${c.lado === 'reto' ? 'Cumplido' : 'Contestada'}<//></div></div>`;
}
function Pacto({ m }) {
  const { v } = m, ev = v.tab.ev, k = ev.c, s = segundos(k.texto), reloj = s > 0 && html`<${Reloj} key=${k.texto} s=${s}/>`; if (!m.puedo(ev.ids)) return html`<${Espera} m=${m} id=${ev.id} x=${`${juntar(ev.ids.map(i => m.nom(i)))} sellan o pagan`}>${reloj}<//>`;
  return html`<div class="acciones"><div class="par chico">${reloj}${delicado(k.tags) && html`<${Boton} tipo="liso" icono="otra" onClick=${() => m.hacer({ k: 'otra' })}>Otro pacto gratis<//>`}</div><div class="par"><${Boton} tipo="reino" onClick=${() => m.hacer({ k: 'pagar' })}>Pasan y pagan<//><${Boton} icono="listo" onClick=${() => m.hacer({ k: 'sellar' })}>Pacto sellado<//></div></div>`;
}
const LISTO = { maldicion: ['Acepto mi maldición', 'Dura tres turnos'], mandamiento: ['Que se cumpla', 'Regla para toda la mesa'], milagro: ['Amén'], todos: ['Hecho'], agua: ['Ya tomamos agua'] };
function Especial({ m }) { const ev = m.v.tab.ev, [x, guia] = LISTO[ev.c.tipo], s = segundos(ev.c.texto), reloj = s > 0 && html`<${Reloj} key=${ev.c.texto} s=${s}/>`; if (!m.puedo([ev.id])) return html`<${Espera} m=${m} id=${ev.id} x=${guia || `Sigue cuando ${m.nom(ev.id)} diga`}>${reloj}<//>`; return html`<div class="acciones">${guia && html`<p class="guia">${guia}</p>`}${reloj}<${Boton} onClick=${() => m.hacer({ k: 'listo' })}>${x}<//></div>`; }

/** Ya votó este celular: falta el resto. */
const Faltan = ({ m, ev }) => { const f = ev.votan.filter(i => !(i in ev.votos)), manda = !m.yo || m.mio(ev.id); return html`<div class="acciones"><p class="guia">${f.length > 1 ? 'Faltan' : 'Falta'} ${juntar(f.map(i => m.nom(i)))}</p><${Caras} m=${m}/>${manda && Object.keys(ev.votos).length > 0 && html`<${Boton} tipo="texto" onClick=${() => m.hacer({ k: 'revelar' })}>No esperar más<//>`}</div>`; };
function Votos({ m }) {
  const { v } = m, ev = v.tab.ev, pend = ev.votan.filter(i => !(i in ev.votos) && m.mio(i)), solo = !v.tab.cel.length, s = segundos(ev.c.texto), vota = x => m.hacer({ k: 'votar', v: x }), n = m.sel.length, de = m.yo ? '' : `${m.nom(pend[0])}, `, todos = x => Object.fromEntries(pend.map(i => [i, x]));
  if (ev.t === 'duelo') { const reloj = s > 0 && html`<${Reloj} key=${ev.c.texto} s=${s}/>`; if (!pend.length) return html`<${Faltan} m=${m} ev=${ev}/>`; return html`<div class="acciones"><p class="guia">¿Quién perdió?</p>${reloj}<div class="par">${ev.ids.map(i => html`<${Boton} tipo="reino" onClick=${() => vota(todos(i))}>${m.nom(i)}<//>`)}</div></div>`; }
  if (!pend.length) return html`<${Faltan} m=${m} ev=${ev}/>`;
  if (ev.t === 'nunca') {
    if (pend.length === 1) return html`<div class="acciones"><p class="guia">${ev.secreto ? `${de}este voto es secreto` : de ? `${de}¿lo has hecho?` : '¿Lo has hecho?'}</p><div class="par"><${Boton} tipo="claro" onClick=${() => vota(todos(0))}>Nunca<//><${Boton} tipo="reino" onClick=${() => vota(todos(1))}>Sí lo he hecho<//></div></div>`;
    return html`<div class="acciones"><p class="guia">Marca a quienes sí lo han hecho</p><${Nombres} m=${m} ids=${pend} varios/><${Boton} onClick=${() => vota(Object.fromEntries(pend.map(i => [i, m.sel.includes(i) ? 1 : 0])))}>${!solo ? 'Listo' : n > 1 ? `Beben ${n} personas` : n ? `Bebe ${m.nom(m.sel[0])}` : 'Nadie lo ha hecho'}<//></div>`;
  }
  const todosIds = v.gente.map(p => p.id); if (!solo) return html`<div class="acciones"><p class="guia">${de ? `${de}¿a quién señalas?` : '¿A quién señalas?'}</p><${Nombres} m=${m} ids=${todosIds} elige=${i => vota({ [pend[0]]: i })}/></div>`;
  return html`<div class="acciones"><p class="guia">A la de tres, señalen. ¿Quién ganó?</p><${Nombres} m=${m} ids=${todosIds}/><${Boton} onClick=${() => vota(todos(m.sel[0] || null))}>${n ? `Bebe ${m.nom(m.sel[0])}` : 'Empate: nadie bebe'}<//></div>`;
}
function Bomba({ m }) {
  const ev = m.v.tab.ev, aqui = m.puedo([ev.tiene]);
  if (ev.paso === 'lista') return m.puedo([ev.id]) ? html`<div class="acciones"><p class="guia">${ev.red ? 'Digan algo de la categoría y suelten la bomba: salta a otro celular. Pierde quien la tenga cuando explote.' : 'Digan algo de la categoría y pasen el celular. Pierde quien lo tenga cuando explote.'}</p><${Boton} onClick=${() => m.hacer({ k: 'encender' })}>Encender la mecha<//></div>` : html`<${Espera} m=${m} id=${ev.id} x=${`${m.nom(ev.id)} va a encender la mecha. ${ev.red ? 'Puede caer en tu celular' : ''}`}/>`;
  if (ev.paso === 'ardiendo') return html`${ev.red && !aqui && html`<div class="lejos"><${Moneda} p=${m.persona(ev.tiene)} g/><h2>La tiene ${m.nom(ev.tiene)}</h2></div>`}<div class="acciones tema"><small>Categoría</small><h2>${ev.tema}</h2>${ev.red && aqui && html`<${Boton} onClick=${() => m.hacer({ k: 'soltar' })}>${m.yo ? '¡Ya dije una, suéltala!' : `${m.nom(ev.tiene)} ya dijo una: ¡suéltala!`}<//>`}</div>`;
  return m.puedo([ev.id]) ? html`<div class="acciones"><p class="guia">¿Quién tenía la bomba?</p><${Nombres} m=${m} ids=${m.v.gente.map(p => p.id)} elige=${id => m.hacer({ k: 'tenia', id })}/></div>` : html`<${Espera} m=${m} id=${ev.id} x="¿Quién la tenía?"/>`;
}
const Girar = ({ m, x, cosa }) => { const ev = m.v.tab.ev; return m.puedo([ev.id]) ? html`<div class="acciones"><${Boton} onClick=${() => m.hacer({ k: 'girar' })}>${x}<//></div>` : html`<${Espera} m=${m} id=${ev.id} x=${`${m.nom(ev.id)} gira ${cosa}`}/>`; };
const Panel = ({ children }) => html`<div class="velo claro"><div class="panel">${children}</div></div>`;
const Aguarda = ({ m, id, x }) => html`<p class="nota">${x}</p>${!m.yo && html`<${Boton} tipo="texto" onClick=${() => m.tomar()}>Hacerlo por ${m.nom(id)}<//>`}`;
function Bebe({ m }) {
  const ev = m.v.tab.ev; return html`<${Panel}>${ev.titulo && html`<h2>${ev.titulo}</h2>`}${ev.nota && html`<p class="nota">${ev.nota}</p>`}${ev.votos?.length > 0 && html`<p class="nota">Votos: ${ev.votos.map(([i, n]) => `${m.nom(i)} ${n}`).join(', ')}</p>`}
    ${ev.lista.length > 0 && html`<div class="beben">${ev.lista.map(x => { const p = m.persona(x.id); return p && html`<div class=${'bebe' + (m.yo === x.id ? ' tu' : '')}><${Moneda} p=${p} g/><div><b>${m.yo === x.id ? 'Tú' : p.nombre}</b> ${x.escudo ? (m.yo === x.id ? 'gastas tu escudo' : 'gasta su escudo') : x.castigo ? (m.yo === x.id ? 'cumples un castigo' : 'cumple un castigo') : `${m.yo === x.id ? 'bebes' : 'bebe'} ${tragos(x.n)}`}${(x.escudo || x.castigo || x.agua) && html`<small>${x.escudo ? 'Esta vez no paga nada.' : x.castigo || 'Lleva varios: este que sea de agua.'}</small>`}</div></div>`; })}</div>`}
    ${m.puedo([ev.id]) ? html`<${Boton} onClick=${() => m.hacer({ k: 'seguir' })}>Seguir<//>` : html`<${Aguarda} m=${m} id=${ev.id} x=${`Sigue cuando ${m.nom(ev.id)} toque «Seguir»`}/>`}<//>`;
}
function Reparte({ m }) {
  const ev = m.v.tab.ev, q = ev.n - Object.values(m.dado).reduce((a, b) => a + b, 0), por = { cielo: 'Una ficha llegó al cielo', podio: `${m.nom(ev.id)} también llegó al cielo` }[ev.porque]; if (!m.puedo([ev.id])) return html`<${Panel}><h2>${m.nom(ev.id)} reparte ${tragos(ev.n)}</h2><${Aguarda} m=${m} id=${ev.id} x="Haz méritos"/><//>`;
  return html`<${Panel}>${por && html`<p class="nota">${por}</p>`}<h2>${q ? `Reparte ${tragos(q)}` : 'Todo repartido'}</h2><p class="nota">Toca un nombre por cada trago.</p><div class="fichas">${m.v.gente.filter(x => x.id !== ev.id).map(x => html`<button class=${'fi' + (m.dado[x.id] ? ' on' : '')} disabled=${!q} onClick=${toca(() => { m.dado[x.id] = (m.dado[x.id] || 0) + 1; m.pinta(); })}><${Moneda} p=${x}/>${x.nombre}${m.dado[x.id] ? html` <b>${m.dado[x.id]}</b>` : ''}</button>`)}</div>${q < ev.n && html`<${Boton} tipo="texto" onClick=${() => { m.dado = {}; m.pinta(); }}>Empezar otra vez<//>`}<${Boton} disabled=${q > 0} onClick=${() => m.hacer({ k: 'repartir', v: m.dado })}>A beber<//><//>`;
}
function Comida({ m }) {
  const ev = m.v.tab.ev, a = m.nom(ev.a); if (!m.puedo([ev.id])) return html`<${Panel}><div class="bebe"><${Casilla} tipo="comida"/><div><b>${m.nom(ev.id)}</b> se comió a ${m.yo === ev.a ? 'tu ficha' : a}</div></div><${Aguarda} m=${m} id=${ev.id} x=${`Está eligiendo cómo ${m.yo === ev.a ? 'pagas' : 'paga'}`}/><//>`;
  return html`<${Panel}><div class="bebe"><${Casilla} tipo="comida"/><div><b>Te comiste a ${a}</b><small>¿Cómo paga?</small></div></div><div class="par"><${Boton} tipo="claro" onClick=${() => m.hacer({ k: 'castigo', v: 'bebe' })}>Bebe ${tragos(ev.n)}<//><${Boton} tipo="reino" onClick=${() => m.hacer({ k: 'castigo', v: 'carta' })}>Carta del Infierno<//></div><//>`;
}
function Victoria({ m, fin }) {
  const { v } = m, ev = v.tab.ev, c = Q.casa(v.tab, ev.k), gana = juntar(ev.ids.map(i => m.nom(i))), quedan = v.tab.casas.length - v.tab.podio.length > 1;
  return html`<${Panel}><div class="bebe"><${Peon} c=${c} g/><div><b>${gana}</b> ${ev.ids.length > 1 ? 'llegaron' : 'llegó'} al cielo</div></div>${ev.deseo ? html`<h2>Su deseo</h2><p class="deseo">${ev.deseo}</p>` : m.puedo(ev.ids) ? html`<p class="nota">Pide un deseo. La mesa lo cumple.</p><div class="deseos">${ev.deseos.map((x, i) => html`<button onClick=${toca(() => m.hacer({ k: 'deseo', v: i }))}>${x}</button>`)}</div>` : html`<${Aguarda} m=${m} id=${ev.ids[0]} x="Está pidiendo un deseo"/>`}
    ${m.yo ? ev.deseo && html`<p class="nota centro">Sigue desde el celular que creó la partida</p>` : ev.deseo && html`<div class=${quedan ? 'par' : ''}>${quedan && html`<${Boton} tipo="hueco" onClick=${() => m.hacer({ k: 'sigue' })}>Seguir por el segundo<//>`}<${Boton} onClick=${() => m.hacer({ k: 'podio' })}>Ver el podio<//></div>`}<//>`;
}
const LUGAR = ['gana', 'segundo lugar', 'tercer lugar'];
export function Podio({ m, otra, salir, compartir }) {
  const { v } = m, l = Q.clasificacion(v.tab), pr = Q.premios(v), n = l.length, nombres = c => juntar(c.ids.map(i => m.nom(i))), lugar = i => i === n - 1 && n > 1 ? 'arde en el infierno' : LUGAR[i] || `lugar ${i + 1}`;
  const texto = () => 'Parqués del purgatorio\n' + l.map((c, i) => `${i + 1}. ${nombres(c)}: ${lugar(i)}`).join('\n') + (pr.length ? '\n\n' + pr.map(([t, x]) => `${t}: ${juntar(x)}`).join('\n') : '');
  return html`<${Hoja} baja titulo="Fin de la partida" pie=${m.yo ? html`<p class="nota centro">La revancha se pide en el celular que creó la partida</p>` : html`<div class="par"><${Boton} tipo="hueco" icono="compartir" onClick=${() => compartir(texto())}>Compartir<//><${Boton} onClick=${otra}>Revancha<//></div><${Boton} tipo="texto" onClick=${salir}>Volver al inicio<//>`}><ul class="fallo">${l.map((c, i) => html`<li data-r=${i === 0 ? 'cielo' : i === n - 1 ? 'infierno' : 'tierra'}><${Peon} c=${c}/><span><b>${nombres(c)}</b> ${lugar(i)}</span><small>${[c.comio && `${c.comio} ${c.comio === 1 ? 'ficha comida' : 'fichas comidas'}`, c.presa && `${c.presa} ${c.presa === 1 ? 'vez' : 'veces'} en la cárcel`].filter(Boolean).join(', ') || 'Ni comió ni pisó la cárcel'}</small></li>`)}</ul>${pr.length > 0 && html`<dl class="premios">${pr.map(([t, x]) => html`<div><dt>${t}</dt><dd>${juntar(x)}</dd></div>`)}</dl>`}<p class="nota">Antes de irse: agua, y que nadie maneje con tragos encima.</p><//>`;
}

const Letrero = ({ m }) => { const l = m.letrero; if (!l) return null; if (l.mision) return html`<div class="letrero mision" key=${l.n}>${I.sobre}<b>Misión cumplida</b><p>${m.nom(l.mision.id)} tenía un secreto: «${l.mision.x}»</p><strong>${l.mision.r}</strong></div>`; const c = CASILLAS[l.k]; return html`<div class="letrero" key=${l.n}><${Casilla} tipo=${l.k} color=${Q.casa(m.v.tab)?.color}/><b>${l.x || c.nombre}</b>${!l.x && html`<p>${c.nota}</p>`}</div>`; };
const EVENTO = { carta: Carta, pacto: Pacto, especial: Especial, nunca: Votos, quien: Votos, duelo: Votos, bomba: Bomba, bebe: Bebe, reparte: Reparte, comida: Comida, victoria: Victoria, ruleta: ({ m }) => html`<${Girar} m=${m} x="Girar la ruleta" cosa="la ruleta"/>`, botella: ({ m }) => html`<${Girar} m=${m} x="Girar la botella" cosa="la botella"/>`, propia: ({ m }) => { const ev = m.v.tab.ev; return html`<${Panel}><h2>${ev.x}</h2>${m.puedo([ev.id]) ? html`<${Boton} onClick=${() => m.hacer({ k: 'listo' })}>Hecho<//>` : html`<${Aguarda} m=${m} id=${ev.id} x=${`Le toca a ${m.nom(ev.id)}`}/>`}<//>`; } };

/** Toda la pantalla de juego. */
export function Parques({ m, menu, sobre, otra, salir, compartir }) {
  const v = m.v; if (!v) return null; const t = v.tab, ev = t.ev, E = ev && EVENTO[ev.t]; if (t.fase === 'fin' && !m.anda) return html`<${Podio} m=${m} otra=${otra} salir=${salir} compartir=${compartir}/><${Flotan} m=${m}/>`;
  const c = ev?.c, lee = c ? c.clase === 'carta' ? c[c.lado].texto : c.texto : '';
  return html`${t.fase !== 'fin' && html`<${Cabeza} m=${m} menu=${menu} sobre=${sobre}/>`}${!m.anda && (E ? html`<${E} m=${m}/>` : t.fase === 'tirar' ? html`<${Tirar} m=${m}/>` : t.fase === 'mover' ? html`<${Mover} m=${m}/>` : null)}${m.fogon > 0 && html`<div class="fogonazo" key=${m.fogon}/>`}<${Letrero} m=${m}/><${Flotan} m=${m}/><p class="solo-lector" aria-live="polite">${lee}</p>`;
}
const Flotan = ({ m }) => html`<div class="flotan" aria-hidden="true">${m.caras.map(c => html`<span key=${c.n} style=${`left:${c.x}%`}>${CARAS[c.k]}${m.nom(c.id) && html`<small>${m.nom(c.id)}</small>`}</span>`)}</div>`;

/** Tabla de posiciones y leyenda del tablero, para el menú. */
export const Tabla = ({ m, quitar }) => { const t = m.v.tab, l = Q.clasificacion(t); return html`<table class="tabla"><thead><tr><th>Va así</th><th>Hechos</th><th>Pasó</th><th>Tragos</th>${quitar && html`<th><span class="solo-lector">Quitar</span></th>`}</tr></thead><tbody>${l.flatMap((c, i) => c.ids.map(id => { const p = m.persona(id); return p && html`<tr><td>${i + 1}<${Peon} c=${c}/>${p.nombre}${t.cel.includes(id) ? I.celular : ''}</td><td>${p.hechos}</td><td>${p.pasadas}</td><td>${p.tragos}</td>${quitar && html`<td>${m.v.gente.length > 2 && html`<button aria-label=${`Quitar a ${p.nombre}`} onClick=${toca(() => quitar(id))}>${I.cerrar}</button>`}</td>`}</tr>`; }))}</tbody></table>`; };
export const Leyenda = ({ m }) => { const hay = new Set([...m.v.tab.casillas, 'subida', 'meta', 'carcel']); return html`<ul class="leyenda">${Object.entries(CASILLAS).filter(([k]) => hay.has(k)).map(([k, c]) => html`<li><${Casilla} tipo=${k} color="#d6452b"/><span><b>${c.nombre}</b>${c.nota}</span></li>`)}</ul>`; };
export const Vigor = ({ v, quitaRegla, quitaMal }) => (v.reglas.length + v.males.length) > 0 && html`<h3>En vigor</h3><ul class="vigor">${v.reglas.map((x, i) => html`<li><span><b>Todos:</b> ${x}</span>${quitaRegla && html`<button aria-label="Quitar regla" onClick=${toca(() => quitaRegla(i))}>${I.cerrar}</button>`}</li>`)}${v.males.map((x, i) => html`<li><span><b>${v.gente.find(p => p.id === x.id)?.nombre}:</b> ${x.texto} <small>${x.quedan} ${x.quedan === 1 ? 'turno' : 'turnos'}</small></span>${quitaMal && html`<button aria-label="Quitar maldición" onClick=${toca(() => quitaMal(i))}>${I.cerrar}</button>`}</li>`)}</ul>`;
/** Encargo que solo ve su dueño. Se cobra cuando lo cumple: elige quién bebe por no darse cuenta. */
export function Mision({ m, cierra }) {
  const o = m.v?.mision; if (!o) return null; const cobra = a => { cierra(); m.hacer({ k: 'mision', id: m.v.yo, a }, true); };
  return html`<div class="velo" onClick=${ev => ev.target === ev.currentTarget && cierra()}><section class="panel secreta"><header>${I.sobre}<h2>Tu misión secreta</h2><${Redondo} icono="cerrar" nombre="Cerrar" onClick=${cierra}/></header><p class="deseo">${o.x}</p>
    ${o.lista ? html`<p class="nota">Si ya la cumpliste, cóbrala: elige quién bebe por no darse cuenta. Te llega otra.</p><div class="fichas">${m.v.gente.filter(p => p.id !== m.v.yo).map(p => html`<button class="fi" onClick=${toca(() => cobra(p.id))}><${Moneda} p=${p}/>${p.nombre}</button>`)}</div>` : html`<p class="nota">Solo la ves tú, que no se te note. En dos turnos se puede cobrar.</p>`}</section></div>`;
}
