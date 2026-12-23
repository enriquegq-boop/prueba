import { render } from 'preact'; import { useState, useEffect, useRef, useLayoutEffect } from 'preact/hooks'; import { html } from 'htm/preact';
import * as J from './juego.js'; import * as Q from './parques.js'; import { TOTAL } from './equipos.js'; import { MODOS, NIVELES, FUERZAS, GRUPOS } from './datos.js';
import { Y } from './escena.js'; import { abrirEscena, lienzo } from './arranque.js'; import { Sala, persona, nombreLimpio } from './sala.js'; import { Qr } from './qr.js'; import { FIGURAS } from './casillas.js'; import { pintar } from './cartas.js'; import { sonar, estado as SON, callar, prepara } from './sonido.js'; import { I, MODO } from './iconos.js';
import { Boton, Redondo, Interruptor, Pasos, Moneda, Hoja, Reloj, Peon, toca, sonarCarta, sonarTragos, sonarFue } from './piezas.js'; import { Mesa as Tablero, Parques, Tabla, Leyenda, Vigor, Mision } from './mesa.js'; import { Instalar, Ayuda, arrancaWeb, INSTALADA } from './web.js';

// ───── Estado
const CLAVE = 'purgatorio'; const N = window.Native; let e = J.nuevo();
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.v === 1) e = { ...e, ...g, ajustes: { ...e.ajustes, ...g.ajustes } }; if (e.ajustes.duplas) e.ajustes.equipos = 2; delete e.ajustes.duplas; } catch { /* datos dañados: se empieza de cero */ }
const U = { pantalla: 'inicio', hoja: null, f: {}, aviso: null, panel: null, ocupado: false }; let pinta = () => {}, historia = [];
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin espacio */ } };
const cambia = fn => { fn(e); SON.sonido = e.ajustes.sonido; SON.vibra = e.ajustes.vibra; guardar(); pinta(); sala?.difunde(); };
const pon = o => { Object.assign(U, o); pinta(); };
SON.sonido = e.ajustes.sonido; SON.vibra = e.ajustes.vibra; prepara();
let esc; const REINO_NIVEL = { 1: 'cielo', 2: 'tierra', 3: 'infierno', 4: 'infierno' }, LETRA = { cielo: 'Cielo', tierra: 'Tierra', infierno: 'Infierno' };
let tA; const avisar = (texto, accion) => { clearTimeout(tA); pon({ aviso: { texto, accion } }); tA = setTimeout(() => pon({ aviso: null }), accion ? 5000 : 2600); };

function ir(p) {
  if (mesa) { mesa.cerrar(); mesa = null; vigilar(); } pon({ pantalla: p, hoja: null, panel: null }); sala?.difunde(); esc.esconder(); esc.quitarAlmas();
  if (p === 'inicio') { esc.mostrarMazos(true, ['cielo', 'tierra']); esc.ir('portada', 1.3); }
  if (p === 'gente' || p === 'reglas') { esc.mostrarMazos(true); esc.ir('asoma-tierra'); }
  if (p === 'preparar') { esc.mostrarMazos(true); esc.ir('asoma-' + REINO_NIVEL[e.ajustes.atrevido]); }
  if (p === 'cartas') { esc.mostrarMazos(true); esc.ir('asoma-cielo'); }
}

// ───── Partida
const yo = () => J.actual(e), nom = id => J.persona(e, id)?.nombre || '';
const LOTERIA = [['cartas', 45], ['ruleta', 16], ['botella', 13], ['nunca', 10], ['quien', 9], ['bomba', 7]];
const sortear = antes => { let r = J.suerte() * 100; for (const [m, p] of LOTERIA) if ((r -= p) < 0) return m === antes && m !== 'cartas' ? 'cartas' : m; return 'cartas'; };
async function con(fn) { if (U.ocupado) return; U.ocupado = true; pinta(); try { await fn(); } finally { U.ocupado = false; pinta(); } }
function comenzar() { cambia(J.empezar); historia = []; fotos = []; sonar('baraja'); sonar('gong'); U.pantalla = 'partida'; U.f = {}; U.ocupado = false; turno(); }
function continuar() { U.pantalla = 'partida'; U.f = {}; historia = []; U.ocupado = false; turno(); }
async function turno() {
  const P = e.partida; if (P.modo === 'parques') return aParques(); if (mesa) { mesa.cerrar(); mesa = null; vigilar(); } sala?.difunde(); historia.push(JSON.stringify(e)); if (historia.length > 12) historia.shift(); esc.quitarAlmas(); esc.esconder(); margenes();
  const modo = P.modo === 'caos' ? sortear(U.f.modo) : P.modo; U.panel = null; U.hoja = null; U.pantalla = 'partida';
  if (J.tocaAgua(e)) { U.f = { modo: 'agua' }; esc.mostrarMazos(true); return con(() => especial('agua')); }
  U.f = { modo, paso: modo === 'cartas' ? 'mesa' : modo, sel: [] }; pinta();
  if (modo === 'cartas') { esc.mostrarMazos(true); esc.ir('mesa', 1.2); }
  if (modo === 'ruleta') { esc.ruleta(J.sectores(e)); esc.ir('ruleta', 1.2); }
  if (modo === 'botella') { esc.botella(e.jugadores); esc.ir('botella', 1.2); }
  if (modo === 'bomba') { esc.bomba(); esc.arder(0); esc.ir('bomba', 1.2); }
  if (modo === 'nunca' || modo === 'quien') con(() => sacar(modo === 'nunca' ? J.nunca(e) : J.quien(e)));
}
function acabar() { const agua = U.f.modo === 'agua'; if (!agua) cambia(J.siguiente); turno(); }
/** Deja más sitio abajo cuando la carta lleva la lista de nombres. */
const margenes = c => { const { a, b } = esc.borde, filas = c && ['nunca', 'quien'].includes(c.clase) ? Math.min(innerHeight * .27, Math.ceil(e.jugadores.length / 3) * 54) : 0; esc.margen = { arriba: 92 + a, abajo: (filas ? 132 + filas : 164) + b }; };
async function sacar(c) { esc.mostrarMazos(true); U.f = { ...U.f, paso: 'anim', carta: c, reloj: 0 }; guardar(); pinta(); margenes(c); await esc.sacar(c); sonarCarta(c); U.f.paso = 'carta'; }
async function especial(t) { await sacar(J.especial(e, t)); }
const elegir = mazo => con(async () => { const s = J.sorpresa(e, mazo); await sacar(s ? J.especial(e, s) : J.carta(e, mazo)); });
const cara = c => c.clase === 'carta' ? c[c.lado] : { texto: c.texto, tags: c.tags || '' };
const voltear = () => con(async () => {
  const c = U.f.carta; if (c?.clase !== 'carta' || (c.volteada && e.ajustes.cara === 'destino')) return esc.soltar();
  c.lado = c.lado === 'reto' ? 'pregunta' : 'reto'; if (e.ajustes.cara === 'destino') { c.volteada = true; cambia(x => { const r = J.beber(x, yo().id, 1); if (r.n) avisar(`${yo().nombre} bebe 1 trago por voltear`); }); }
  U.f.reloj = 0; await esc.voltear();
});
/** Muestra quién bebe y espera a que se toque «Siguiente». */
function anunciar(lista) {
  const l = lista.filter(x => x.r); sonarTragos(l.map(x => x.r));
  pon({ panel: { lista: l.map(({ id, r }) => ({ id, titulo: r.escudo ? 'gasta su escudo' : r.castigo ? 'cumple un castigo' : `bebe ${J.tragos(r.n)}`, nota: r.escudo ? 'Esta vez no paga nada.' : r.castigo || (r.agua ? 'Lleva varios: este que sea de agua.' : '') })) } });
}
const cumplido = () => con(async () => { const c = U.f.carta; if (c.lado === 'reto') sonarFue('cumple'); cambia(x => J.cumplir(x, c)); await esc.guardar(true); }).then(acabar);
const paso = () => con(async () => { const c = U.f.carta; let r; sonarFue(J.burla(cara(c).tags)); cambia(x => { r = J.pasar(x, c); }); await esc.guardar(false); anunciar([{ id: yo().id, r }]); });
const otra = () => con(async () => { const m = U.f.carta.mazo; await esc.guardar(true); await sacar(J.carta(e, m)); });
const cerrarEspecial = perdio => con(async () => { const c = U.f.carta; let r; cambia(x => { r = J.aplicar(x, c, perdio); }); await esc.guardar(c.tipo !== 'maldicion'); return r; }).then(() => {});
async function finEspecial(perdio) { const c = U.f.carta; let r; await con(async () => { cambia(x => { r = J.aplicar(x, c, perdio); }); await esc.guardar(c.tipo !== 'maldicion'); }); r ? anunciar([{ id: perdio, r }]) : acabar(); }
async function finPacto(bien) { const c = U.f.carta, ids = [yo().id, c.con]; let l; sonarFue(bien ? 'cumple' : J.burla(c.tags)); await con(async () => { cambia(x => { if (bien) ids.forEach(i => J.puntos(x, i).hechos++); else l = ids.map(id => { J.puntos(x, id).pasadas++; return { id, r: J.beber(x, id, J.cantidad(2, x.ajustes.fuerza)) }; }); }); await esc.guardar(bien); }); l ? anunciar(l) : acabar(); }
async function finMesa() { const { sel, carta } = U.f; let l = []; await con(async () => { cambia(x => { l = sel.map(id => { J.puntos(x, id).alma -= 1; return { id, r: J.beber(x, id, J.cantidad(carta.clase === 'quien' ? 2 : 1, x.ajustes.fuerza)) }; }); }); await esc.guardar(!sel.length); }); l.length ? anunciar(l) : acabar(); }
const girar = () => con(async () => {
  const l = J.sectores(e), i = Math.floor(J.suerte() * l.length), s = l[i]; U.f.paso = 'girando'; pinta(); await esc.girar(i, J.suerte()); await esc.espera(.7);
  if (J.REINOS.includes(s.id)) return sacar(J.carta(e, s.id)); if (['duelo', 'milagro', 'todos', 'maldicion'].includes(s.id)) return especial(s.id);
  if (s.id === 'bebe') { let r; cambia(x => { r = J.beber(x, yo().id, J.cantidad(2, x.ajustes.fuerza)); }); return anunciar([{ id: yo().id, r }]); }
  if (s.id === 'reparte') return pon({ panel: { reparte: J.cantidad(3, e.ajustes.fuerza), dado: {} } }); pon({ panel: { propia: s.texto } });
});
const girarBotella = () => con(async () => { const c = J.botella(e), i = e.jugadores.findIndex(p => p.id === c.con); U.f.paso = 'girando'; pinta(); await esc.apuntar(i, J.suerte()); await esc.espera(.5); await sacar(c); });
function encender() {
  const dur = 16 + J.suerte() * 30, t0 = performance.now(); U.f = { ...U.f, paso: 'ardiendo', tema: J.bomba(e) }; guardar(); pinta(); const f = U.f;
  esc.cada = () => { if (U.f !== f || U.pantalla !== 'partida') { esc.cada = null; return; } const u = Math.min(1, (performance.now() - t0) / 1000 / dur); esc.arder(u); if (u >= 1) { esc.cada = null; esc.explotar(); f.paso = 'explotada'; pinta(); } };
}
const explotada = id => { let r; cambia(x => { J.puntos(x, id).pasadas++; r = J.beber(x, id, J.cantidad(2, x.ajustes.fuerza)); }); anunciar([{ id, r }]); };
function deshacer() { if (historia.length < 2) return avisar('No hay turnos que deshacer'); historia.pop(); const a = JSON.parse(historia.pop()); const { ajustes, propias, sala: s } = e; e = { ...a, ajustes, propias, sala: s }; guardar(); U.ocupado = false; U.f = {}; turno(); avisar('Volvimos al turno anterior'); }

// ───── Parqués: este celular lleva la cuenta y juega por quienes no tienen el suyo
let mesa = null, fotos = [], mecha = null; const verMesa = () => { const l = e.jugadores.filter(p => !e.partida.tab.cel.includes(p.id)); return Q.vista(e, l.length === 1 ? l[0].id : null); };
function aParques() {
  const P = e.partida; P.modo = 'parques'; P.tab ? Q.conciliar(e) : Q.montar(e); if (e.sala && N?.sala && !sala) abrirSala(); Q.actuar(e, '*', { k: 'cel', ids: sala ? sala.presentes() : [] }); mesa?.cerrar(); esc.cada = null; historia = []; if (!fotos.length) foto(); Object.assign(U, { pantalla: 'parques', hoja: null, panel: null, f: {}, ocupado: false });
  mesa = new Tablero({ esc, manda: jugada, pinta: () => pinta(), avisar }); guardar(); vigilar(); mesa.abrir(verMesa()); sala?.difunde();
}
const foto = () => { fotos.push(JSON.stringify({ jugadores: e.jugadores, partida: e.partida })); if (fotos.length > 12) fotos.shift(); };
/** Única entrada de jugadas: las de este celular y las que llegan de los demás. */
function jugada(a, quien = '*') { if (a.cara != null) return sala?.cara(a.cara, verMesa().yo); const fx = Q.actuar(e, quien, a); if (fx) tras(fx); return fx; }
function tras(fx) { if (fx.some(f => f.f === 'turno')) foto(); guardar(); vigilar(); sala?.difunde(fx); mesa?.llega(fx, verMesa()); }
/** La mecha se cuenta aquí para que explote a la vez en todos los celulares. */
function vigilar() { const ev = mesa && e.partida?.tab?.ev; if (ev?.t === 'bomba' && ev.paso === 'ardiendo') mecha ||= setTimeout(() => { mecha = null; jugada({ k: 'explotar' }); }, ev.dura * 1000); else { clearTimeout(mecha); mecha = null; } }
function volver() {
  const hoy = JSON.stringify({ jugadores: e.jugadores, partida: e.partida }); if (fotos[fotos.length - 1] === hoy) fotos.pop(); if (!fotos.length) { foto(); return avisar('No hay turnos que deshacer'); }
  const a = JSON.parse(fotos[fotos.length - 1]), ahora = e.jugadores, cel = e.partida.tab.cel; e.partida = a.partida; e.jugadores = [...a.jugadores.filter(p => ahora.some(q => q.id === p.id)), ...ahora.filter(p => !a.jugadores.some(q => q.id === p.id))]; Q.conciliar(e); e.partida.tab.cel = cel; e.partida.tab.s += 1000; pon({ hoja: null }); tras([{ f: 'guarda', bien: true }, { f: 'reinicia' }]); avisar('Volvimos atrás');
}
const revancha = () => { Q.montar(e); fotos = []; foto(); sonar('baraja'); sonar('gong'); tras([{ f: 'reinicia' }]); };

// ───── Sala: los demás entran a este tablero desde su celular, por la red local
let sala = null;
function abrirSala() {
  sala ||= new Sala({ e: () => e, jugada, cambio: () => { guardar(); pinta(); }, enMesa: () => U.pantalla === 'parques', avisar, llega: () => sonar('sube'), reaccion: (k, id) => mesa?.cara(k, id), manda: (c, t) => N.manda(c, t), corta: c => N.corta(c) });
  U.red = JSON.parse(N.sala(sala.codigo)); guardar(); if (U.red.puerto) return true; sala = null; e.sala = null; avisar('No se pudo abrir la sala. Cierra la app y vuelve a entrar'); return false;
}
const invitar = () => { if (!sala && !abrirSala()) return; if (U.pantalla !== 'parques') cambia(x => { x.ajustes.modo = 'parques'; }); pon({ hoja: 'sala' }); };
function cerrarSala() { sala.termina(true); sala = null; N.cierra(); if (U.pantalla === 'parques') jugada({ k: 'cel', ids: [] }); guardar(); pon({ hoja: null }); avisar('Sala cerrada'); }
/** Botón para invitar, con cuántos van. Solo sale en la app, que es la que puede abrir la sala. */
const Invita = () => { if (!N?.sala) return null; const n = sala?.presentes().length; return html`<div class="invita"><${Boton} tipo="claro" icono="qr" onClick=${invitar}>${n ? `${n} ${n === 1 ? 'celular dentro' : 'celulares dentro'}` : 'Cada quien con su celular'}<//>${!n && html`<p class="nota">Entran escaneando un código, sin instalar nada y sin gastar datos.</p>`}</div>`; };
function HojaSala() {
  const [redes, sR] = useState(U.red.redes), [ip, sI] = useState(null), cierra = () => pon({ hoja: null }); useEffect(() => { const id = setInterval(() => { const l = JSON.parse(N.redes()); sR(v => JSON.stringify(v) === JSON.stringify(l) ? v : l); }, 1500); return () => clearInterval(id); }, []);
  const red = redes.find(x => x.ip === ip) || redes[0], dir = red && `${red.ip}:${U.red.puerto}`, estan = sala.presentes();
  return html`<div class="velo" onClick=${ev => ev.target === ev.currentTarget && cierra()}><section class="hoja menu"><header><h2>Únanse a la mesa</h2><${Redondo} icono="cerrar" nombre="Cerrar" onClick=${cierra}/></header><div class="cuerpo">
    ${red ? html`<ol class="como"><li>Conéctense al mismo WiFi que este celular.</li><li>Escaneen el código con la cámara.</li></ol><${Qr} texto=${`http://${dir}/#${sala.codigo}`}/>${redes.length > 1 && html`<div class="fichas centro-f">${redes.map(x => html`<button class=${'fi' + (x === red ? ' on' : '')} onClick=${toca(() => sI(x.ip))}>${x.tipo === 'zona' ? 'Por la zona WiFi' : 'Por el WiFi'}</button>`)}</div>`}<p class="nota centro">Sin cámara: abran <b>${dir}</b> en el navegador y escriban <b>${sala.codigo}</b></p>` : html`<div class="sin-red">${I.wifi}<p>Este celular no está en ninguna red WiFi. Conéctalo a una, o enciende su zona WiFi para que los demás se conecten a él. El juego no gasta datos.</p><${Boton} icono="wifi" onClick=${() => N.zona()}>Abrir la zona WiFi<//></div>`}
    <h3>${estan.length ? `Ya entraron ${estan.length}` : 'Todavía no entra nadie'}</h3>${estan.length > 0 && html`<div class="fichas">${estan.map(id => { const p = J.persona(e, id); return html`<span class="fi on llega" key=${id}><${Moneda} p=${p}/>${p.nombre}</span>`; })}</div>`}${e.jugadores.length > estan.length && html`<p class="nota">En este celular: ${e.jugadores.filter(p => !estan.includes(p.id)).map(p => p.nombre).join(', ')}.</p>`}
    <h3>¿No les abre?</h3><ul class="pistas"><li>Que estén en el mismo WiFi y apaguen sus datos.</li><li>Si su celular avisa que esa red no tiene internet, que elijan seguir conectados.</li><li>Hay WiFis, como los de bares y edificios, donde los celulares no se ven entre sí. Enciende la zona WiFi de este celular y que se conecten a ella.</li><li>Deja esta app abierta mientras juegan.</li></ul><div class="par"><${Boton} tipo="hueco" icono="wifi" onClick=${() => N.zona()}>Zona WiFi<//><${Boton} tipo="hueco" onClick=${cerrarSala}>Cerrar sala<//></div>
  </div><footer><${Boton} onClick=${cierra}>${U.pantalla === 'parques' ? 'Seguir jugando' : estan.length ? `Seguir: ya ${estan.length === 1 ? 'entró 1' : `entraron ${estan.length}`}` : 'Listo'}<//></footer></section></div>`;
}
function juzgar() { U.ocupado = false; esc.cada = null; esc.esconder(); esc.mostrarMazos(false); const r = J.juicio(e); pon({ pantalla: 'juicio', hoja: null, panel: null, r }); sonar('gong'); esc.juicio(r.gente); }

// ───── Pantallas
const Puerta = () => html`<div class="portada"><h1>Purgatorio</h1><div class="puerta"><h2>Solo para mayores de 18</h2><p>Hay alcohol, preguntas íntimas y retos atrevidos. Dos reglas valen más que cualquier carta:</p><ul><li>Pasar siempre se puede. Un «no» termina el reto, sin insistir.</li><li>Si vas a tomar, no manejes. Agua entre rondas.</li></ul><${Boton} onClick=${() => { cambia(x => { x.edad = true; }); sonar('gong'); ir('inicio'); if (WEB && !INSTALADA) pon({ hoja: 'instalar' }); }}>Tengo 18 años o más<//><${Boton} tipo="hueco" onClick=${() => N ? N.salir() : avisar('Vuelve cuando los cumplas')}>Todavía no<//></div></div>`;

const Inicio = () => { const P = e.partida, ok = P && e.jugadores.length > 1; return html`<div class="portada"><h1>Purgatorio</h1><p class="lema">Tres mazos. Una noche. Nadie sale igual.</p><nav><${Boton} onClick=${() => ir('gente')}>${ok ? 'Nueva noche' : 'Empezar la noche'}<//>${ok && html`<${Boton} tipo="claro" onClick=${continuar}>Continuar: turno de ${yo().nombre}<//>`}<div class="par"><${Boton} tipo="liso" onClick=${() => ir('cartas')}>Mis cartas<//><${Boton} tipo="liso" onClick=${() => ir('reglas')}>Cómo se juega<//></div>${WEB && !INSTALADA && html`<${Boton} tipo="liso" icono="celular" onClick=${() => pon({ hoja: 'instalar' })}>Instalar en este celular<//>`}</nav></div>`; };

const SEXO = { h: 'hombre', m: 'mujer' };
/** Agrega uno o varios nombres separados por comas. Devuelve los que entraron. */
function sumar(t, sexo) {
  const l = t.split(',').filter(s => s.trim()), entran = [];
  cambia(x => { for (const nombre of l) { const p = persona(x, { nombre, sexo }); if (!p) break; x.jugadores.push(p); entran.push(p.nombre); } });
  return entran;
}
function Alta({ id, pista, listo }) {
  const [t, sT] = useState(''), caja = useRef();
  const mete = sexo => { if (!t.trim()) { caja.current?.focus(); return avisar('Primero escribe el nombre'); } const l = sumar(t, sexo); if (!l.length) return avisar('Ya son 16, no cabe nadie más'); sonar('cae'); sT(''); listo ? listo(l) : caja.current?.focus(); };
  return html`<form class="alta-j" onSubmit=${ev => { ev.preventDefault(); if (t.trim()) avisar('Ahora toca Hombre o Mujer'); }}><input ref=${caja} id=${id} aria-label=${pista} placeholder=${pista} maxlength="80" autocomplete="off" enterkeyhint="done" value=${t} onInput=${ev => sT(ev.target.value)}/><div class="par"><${Boton} type="button" icono="mas" onClick=${() => mete('h')}>Hombre<//><${Boton} type="button" icono="mas" onClick=${() => mete('m')}>Mujer<//></div></form>`;
}
function Gente() {
  const [ed, sEd] = useState(null), p = ed && J.persona(e, ed);
  if (p) return html`<${Hoja} titulo=${p.nombre} atras=${() => sEd(null)} pie=${html`<div class="par"><${Boton} tipo="hueco" icono="borrar" onClick=${() => { cambia(x => J.quitar(x, p.id)); sEd(null); }}>Quitar<//><${Boton} onClick=${() => sEd(null)}>Listo<//></div>`}>
    <h3>Sexo</h3><${Pasos} nombre="Sexo" lista=${[{ n: 'h', nombre: 'Hombre' }, { n: 'm', nombre: 'Mujer' }, { n: 'x', nombre: 'Otro' }]} valor=${p.sexo} cambia=${v => cambia(() => { p.sexo = v; p.gusto = null; })}/>
    <h3>Besos, contacto y coqueteo con</h3><${Pasos} nombre="Con quién" lista=${[{ n: 'm', nombre: 'Mujeres' }, { n: 'h', nombre: 'Hombres' }, { n: 't', nombre: 'Quien sea' }]} valor=${J.gusto(p)} cambia=${v => cambia(() => { p.gusto = v; })}/>
    <${Interruptor} id="i-bebe" si=${p.bebe !== false} cambia=${v => cambia(() => { p.bebe = v; })} nota="Si no, paga con castigos en lugar de tragos">Toma alcohol<//>
    <${Interruptor} id="i-con" si=${p.contacto !== false} cambia=${v => cambia(() => { p.contacto = v; })} nota="Si lo apagas, nunca le tocará un reto con besos o contacto">Acepta retos de contacto<//>
    <h3>¿Tiene pareja en la mesa?</h3><p class="nota">Los retos de contacto quedarán solo entre la pareja.</p><div class="fichas"><button class=${'fi' + (!p.pareja ? ' on' : '')} onClick=${toca(() => cambia(x => { const q = p.pareja; x.jugadores.forEach(z => { if (z.id === p.id || z.id === q) z.pareja = null; }); }))}>No</button>${e.jugadores.filter(q => q.id !== p.id).map(q => html`<button class=${'fi' + (p.pareja === q.id ? ' on' : '')} onClick=${toca(() => cambia(x => J.emparejar(x, p.id, q.id)))}><${Moneda} p=${q}/>${q.nombre}</button>`)}</div>
    <h3>Figura en el parqués</h3><div class="figuras">${FIGURAS.map((f, i) => html`<button aria-label=${f.nombre} class=${p.figura === i ? 'on' : ''} disabled=${e.jugadores.some(q => q !== p && q.figura === i)} onClick=${toca(() => cambia(() => { p.figura = i; }))}><${Peon} c=${{ color: p.color, figura: i }} g/></button>`)}</div>
    <h3>Color</h3><div class="colores">${J.COLORES.map(c => html`<button aria-label="Color" class=${p.color === c ? 'on' : ''} style=${`background:${c}`} onClick=${toca(() => cambia(() => { p.color = c; }))}/>`)}</div><//>`;
  const n = e.jugadores.length; return html`<${Hoja} titulo="¿Quiénes juegan?" atras=${() => ir('inicio')} pie=${html`<${Boton} disabled=${n < 2} onClick=${() => ir('preparar')}>${n < 2 ? 'Faltan personas: mínimo dos' : `Seguir con ${n} personas`}<//>`}>
    <${Alta} id="nombre" pista="Nombre"/><${Invita}/>
    ${n ? html`<ul class="lista">${e.jugadores.map(q => html`<li><button onClick=${toca(() => sEd(q.id))}><${Moneda} p=${q}/><b>${q.nombre}</b><small>${[sala?.presentes().includes(q.id) && 'en su celular', SEXO[q.sexo], q.pareja && `con ${nom(q.pareja)}`, q.bebe === false && 'sin alcohol', q.contacto === false && 'sin contacto'].filter(Boolean).join(', ')}</small>${I.editar}</button></li>`)}</ul><p class="nota">Los besos, el contacto y el coqueteo salen entre hombre y mujer. Toca un nombre para cambiar eso, poner pareja o límites, o quitarlo.</p>` : html`<p class="nota">Escribe un nombre y toca Hombre o Mujer. Puedes meter varios a la vez separados por comas.</p>`}<//>`;
}

/** «25 minutos», «hora y media», «3 horas». */
const tiempo = m => { if (m < 53) return `${Math.max(10, Math.round(m / 5) * 5)} minutos`; const h = Math.round(m / 30) / 2, n = Math.floor(h); return h % 1 ? n === 1 ? 'hora y media' : `${n} horas y media` : n === 1 ? 'una hora' : `${n} horas`; };
/** Quién va con quién. Se toca a dos personas para cambiarlas de equipo, y el nombre para ponerle otro. */
function Armar() {
  const [sel, sS] = useState(null), [ed, sE] = useState(null), l = Q.bandos(e), de = id => l.find(c => c.ids.includes(id))?.k, otro = sel && de(sel) != null;
  const cambiar = id => { if (!otro || de(sel) === de(id)) return sS(sel === id ? null : id); cambia(x => Q.permutar(x, sel, id)); sonar('voltea'); sS(null); };
  const nombra = (k, t) => { sE(null); const n = nombreLimpio(t); if (n === l[k].nombre) return; if (l.some(c => c.k !== k && c.nombre.toLowerCase() === n.toLowerCase())) return avisar('Ya hay un equipo con ese nombre'); cambia(x => { x.ajustes.nombres = { ...x.ajustes.nombres, [k]: n }; }); };
  return html`<div class="armar">${l.map(c => html`<section key=${c.k}><header><${Peon} c=${c}/>${ed === c.k ? html`<input aria-label="Nombre del equipo" maxlength="16" autocomplete="off" enterkeyhint="done" ref=${x => { if (x && !x.dataset.ya) { x.dataset.ya = 1; x.focus(); x.select(); } }} defaultValue=${c.nombre} onKeyDown=${ev => ev.key === 'Enter' && ev.target.blur()} onBlur=${ev => nombra(c.k, ev.target.value)}/>` : html`<button aria-label=${`Cambiar el nombre de ${c.nombre}`} onClick=${toca(() => sE(c.k))}><b>${c.nombre}</b>${I.editar}</button>`}</header>
    <div class="fichas">${c.ids.map(id => { const p = J.persona(e, id), on = sel === id; return html`<button key=${id} aria-pressed=${on} class=${`fi${on ? ' on' : otro && de(sel) !== c.k ? ' cabe' : ''}`} onClick=${toca(() => cambiar(id))}><${Moneda} p=${p}/>${p.nombre}</button>`; })}</div></section>`)}</div>
    <p class="nota">${otro ? `Ahora toca a alguien de otro equipo para cambiarlo por ${nom(sel)}.` : 'Para cambiar a alguien de equipo, toca su nombre y después el de otra persona.'}</p><${Boton} tipo="hueco" icono="dado" onClick=${() => { sonar('baraja'); sS(null); cambia(Q.revolver); }}>Revolver los equipos<//>`;
}
function Tableros() {
  const a = e.ajustes, pone = (k, v) => cambia(x => { x.ajustes[k] = v; }), n = e.jugadores.length, tam = Q.tamanos(n), s = Q.deCuantos(e), g = Q.repartir(e), C = Math.max(2, g.length), max = Q.tope(C), F = Math.min(a.fichas || 1, max), son = [...new Set(g.map(x => x.length))].sort();
  const mide = s ? `Tablero de ${C} puestos: ${C} equipos, de ${son.join(' y de ')} personas.` : `Tablero de ${C} puestos, uno por persona.`;
  return html`<${Invita}/>${tam.length ? html`<h3>¿Cada quien o en equipos?</h3><${Pasos} nombre="Equipos" lista=${[{ n: 0, nombre: 'Cada quien' }, ...tam.map(x => ({ n: x, nombre: `De ${x}` }))].map(x => ({ ...x, nota: mide }))} valor=${s} cambia=${v => cambia(x => { if (v && !s && (a.fichas || 1) < 2) x.ajustes.fichas = 2; x.ajustes.equipos = v; })}/>${s > 0 && html`<${Armar}/>`}` : html`<p class="nota">${mide} Desde 4 personas también se puede jugar en equipos.</p>`}
    <h3>${s ? 'Fichas por equipo' : 'Fichas por persona'}</h3><${Pasos} nombre="Fichas" lista=${Array.from({ length: max }, (_, i) => ({ n: i + 1, nombre: String(i + 1), nota: `Dura más o menos ${tiempo(Q.dura(C, i + 1))}` }))} valor=${F} cambia=${v => pone('fichas', v)}/>
    <h3>Qué casillas salen</h3><div class="fichas">${Object.entries(GRUPOS).filter(([k]) => s || k !== 'equipo').map(([k, x]) => { const si = !a.sin.includes(k); return html`<button aria-pressed=${si} class=${'fi' + (si ? ' on' : '')} onClick=${toca(() => pone('sin', si ? [...a.sin, k] : a.sin.filter(z => z !== k)))}>${x}</button>`; })}</div>`;
}
function Preparar() {
  const a = e.ajustes, pone = (k, v) => cambia(x => { x.ajustes[k] = v; }), n = e.jugadores.length, m = MODOS.find(x => x.id === a.modo), falta = m.min > n;
  return html`<${Hoja} titulo="Prepara la noche" atras=${() => ir('gente')} pie=${html`<${Boton} disabled=${falta} onClick=${comenzar}>${falta ? `${m.nombre}: mínimo ${m.min} personas` : 'Que empiece'}<//>`}>
    <h3>¿Qué tan atrevido?</h3><${Pasos} nombre="Nivel de atrevimiento" lista=${NIVELES} valor=${a.atrevido} cambia=${v => { pone('atrevido', v); esc.ir('asoma-' + REINO_NIVEL[v], 1); if (v === 4) { esc.sacude = .7; esc.estallar(0, Y.infierno, 2, '#ff7a2a', 11, .2, .7); sonar('arde'); } }}/>
    <h3>¿Qué tan fuerte se toma?</h3><${Pasos} nombre="Fuerza de los tragos" lista=${FUERZAS} valor=${a.fuerza} cambia=${v => pone('fuerza', v)}/>
    <h3>Juego</h3><div class="modos" role="radiogroup" aria-label="Juego">${MODOS.map(x => html`<button role="radio" aria-checked=${a.modo === x.id} class=${a.modo === x.id ? 'on' : ''} onClick=${toca(() => pone('modo', x.id))}>${MODO[x.id]}<span><b>${x.nombre}</b><small>${x.nota}</small></span></button>`)}</div>${a.modo === 'parques' && html`<${Tableros}/>`}
    <h3>Qué se permite esta noche</h3>${!J.hayQuimica(e) && html`<p class="nota">En este grupo nadie combina, así que no saldrán besos, contacto ni coqueteo${J.hayPanas(e) ? ', pero sí retos de amigos' : ''}. Se cambia tocando a cada jugador.</p>`}
    <${Interruptor} id="a-c" si=${a.contacto} cambia=${v => pone('contacto', v)} nota="Bailes pegados, nalgadas, sentarse encima">Contacto<//><${Interruptor} id="a-b" si=${a.besos} cambia=${v => pone('besos', v)} nota="Mejilla, cuello o boca, según el nivel">Besos<//><${Interruptor} id="a-r" si=${a.ropa} cambia=${v => pone('ropa', v)} nota="Quitarse o intercambiar prendas">Ropa<//><${Interruptor} id="a-f" si=${a.celular} cambia=${v => pone('celular', v)} nota="Leer chats, llamar, subir historias">Celular y redes<//>
    <h3>Reglas de la casa</h3>
    <${Interruptor} id="a-v" si=${a.cara === 'destino'} cambia=${v => pone('cara', v ? 'destino' : 'libre')} nota="Si lo apagas, cada quien elige pregunta o reto gratis">Voltear la carta cuesta 1 trago<//><${Interruptor} id="a-s" si=${a.sorpresas} cambia=${v => pone('sorpresas', v)} nota="Maldiciones, mandamientos, duelos y milagros">Cartas sorpresa<//><${Interruptor} id="a-p" si=${a.parejas} cambia=${v => pone('parejas', v)} nota="El contacto queda entre quienes son pareja">Respetar parejas<//>${e.propias.length > 0 && html`<${Interruptor} id="a-m" si=${a.soloPropias} cambia=${v => pone('soloPropias', v)} nota="Donde no tengas cartas tuyas se usan las de la app">Solo mis cartas<//>`}<${Interruptor} id="a-so" si=${a.sonido} cambia=${v => pone('sonido', v)}>Sonido<//>${(N || navigator.vibrate) && html`<${Interruptor} id="a-vi" si=${a.vibra} cambia=${v => pone('vibra', v)}>Vibración<//>`}<//>`;
}

const Cabeza = () => { const f = U.f, p = yo(), mal = e.partida.maldiciones.filter(m => m.id === p.id), regla = e.partida.mandamientos, oculto = f.paso === 'ardiendo' || f.paso === 'explotada'; const verbo = f.modo === 'agua' ? 'Pausa' : f.modo === 'nunca' || f.modo === 'quien' ? 'Lee' : 'Turno de';
  return html`<div class="cabeza"><div class="turno" key=${p.id + e.partida.jugadas}><${Moneda} p=${p} g/><div><small>${verbo}</small><b>${f.modo === 'agua' ? 'Toda la mesa' : p.nombre}</b></div>${J.puntos(e, p.id).escudos > 0 && html`<span class="esc" title="Escudos">${I.escudo}${J.puntos(e, p.id).escudos}</span>`}</div><${Redondo} icono="menu" nombre="Menú" onClick=${() => pon({ hoja: 'menu' })}/></div>${!oculto && (mal.length || regla.length) > 0 && html`<button class=${'tira' + (mal.length ? ' mal' : '')} onClick=${toca(() => pon({ hoja: 'menu' }))}>${mal.length ? html`<b>Maldición:</b> ${mal[mal.length - 1].texto}` : html`<b>Mandamiento:</b> ${regla[regla.length - 1]}`}</button>`}`; };

const Elegidos = ({ varios }) => html`<div class="fichas mesa">${e.jugadores.map(p => { const on = U.f.sel?.includes(p.id); return html`<button aria-pressed=${on} class=${'fi' + (on ? ' on' : '')} onClick=${toca(() => { U.f.sel = on ? U.f.sel.filter(i => i !== p.id) : varios ? [...U.f.sel, p.id] : [p.id]; pinta(); })}><${Moneda} p=${p}/>${p.nombre}</button>`; })}</div>`;

function Mesa() {
  const y = r => esc.pantalla(Y[r], 'mesa'), alto = Math.abs(y('tierra') - y('cielo'));
  return html`<div class="bandas">${[['cielo', 'Ternura con veneno', 'i'], ['tierra', 'Chismes y confesiones', 'd'], ['infierno', 'Aquí nadie perdona', 'i']].map(([r, t, l]) => html`<button class=${'banda ' + l} data-r=${r} style=${`top:${y(r) - alto / 2}px;height:${alto}px`} disabled=${U.ocupado} onClick=${() => elegir(r)}><span class="placa"><b>${LETRA[r]}</b><small>${t}</small></span></button>`)}</div><div class="acciones"><${Boton} icono="dado" disabled=${U.ocupado} onClick=${() => elegir(J.uno(J.REINOS))}>Que decida el destino<//></div>`;
}
function Acciones() {
  const f = U.f, c = f.carta, o = U.ocupado; if (f.paso === 'anim' || !c) return null; const k = cara(c), s = J.segundos(k.texto), sin = e.ajustes.fuerza === 0 || yo().bebe === false, esc1 = J.puntos(e, yo().id).escudos > 0, n = J.costoPasar(e, c), clave = c.lado + k.texto;
  if (c.clase === 'carta') { const puede = !c.volteada || e.ajustes.cara !== 'destino', delicado = /[bcrqa]/.test(k.tags) && c.lado === 'reto';
    return html`<div class="acciones"><div class="par chico">${puede && html`<${Boton} tipo="liso" icono="voltear" disabled=${o} onClick=${voltear}>${e.ajustes.cara === 'destino' && !sin ? 'Voltear: 1 trago' : 'Voltear'}<//>`}${s > 0 && html`<${Reloj} key=${clave} s=${s}/>`}${delicado && html`<${Boton} tipo="liso" icono="otra" disabled=${o} onClick=${otra}>Otra gratis<//>`}</div><div class="par"><${Boton} tipo="reino" icono=${esc1 ? 'escudo' : null} disabled=${o} onClick=${paso}>${esc1 ? 'Usar escudo' : sin ? 'Paso: castigo' : `Paso: bebo ${n}`}<//><${Boton} icono="listo" disabled=${o} onClick=${cumplido}>${c.lado === 'reto' ? 'Cumplido' : 'Contestada'}<//></div></div>`; }
  if (c.clase === 'pacto') return html`<div class="acciones"><div class="par chico">${s > 0 && html`<${Reloj} key=${clave} s=${s}/>`}${/[bcrqa]/.test(k.tags) && html`<${Boton} tipo="liso" icono="otra" disabled=${o} onClick=${async () => { await con(() => esc.guardar(true)); turno(); }}>Otro pacto gratis<//>`}</div><div class="par"><${Boton} tipo="reino" disabled=${o} onClick=${() => finPacto(false)}>Pasan y pagan<//><${Boton} icono="listo" disabled=${o} onClick=${() => finPacto(true)}>Pacto sellado<//></div></div>`;
  if (c.clase === 'nunca' || c.clase === 'quien') { const v = f.sel.length; return html`<div class="acciones"><p class="guia">${c.clase === 'nunca' ? 'Marca a quienes sí lo han hecho' : 'A la de tres, señalen. ¿Quién ganó?'}</p><${Elegidos} varios=${c.clase === 'nunca'}/><${Boton} disabled=${o} onClick=${finMesa}>${v ? (v === 1 ? `Bebe ${nom(f.sel[0])}` : `Beben ${v} personas`) : c.clase === 'nunca' ? 'Nadie lo ha hecho' : 'Empate: nadie bebe'}<//></div>`; }
  if (c.tipo === 'duelo') return html`<div class="acciones"><p class="guia">¿Quién perdió?</p><div class="par">${s > 0 && html`<${Reloj} key=${clave} s=${s}/>`}<${Boton} tipo="reino" disabled=${o} onClick=${() => finEspecial(yo().id)}>${yo().nombre}<//><${Boton} tipo="reino" disabled=${o} onClick=${() => finEspecial(c.rival)}>${nom(c.rival)}<//></div></div>`;
  return html`<div class="acciones"><p class="guia">${{ maldicion: 'Dura tres turnos tuyos', mandamiento: 'Regla para toda la mesa', milagro: '', todos: '', agua: '' }[c.tipo]}</p><${Boton} disabled=${o} onClick=${() => finEspecial()}>${{ maldicion: 'Acepto mi maldición', mandamiento: 'Que se cumpla', milagro: 'Amén', todos: 'Hecho', agua: 'Ya tomamos agua' }[c.tipo]}<//></div>`;
}
function Panel() {
  const p = U.panel; if (!p) return null;
  if (p.lista) return html`<div class="velo"><div class="panel">${p.lista.map(x => { const q = J.persona(e, x.id); return html`<div class="bebe"><${Moneda} p=${q} g/><div><b>${q.nombre}</b> ${x.titulo}${x.nota && html`<small>${x.nota}</small>`}</div></div>`; })}<${Boton} onClick=${acabar}>Siguiente turno<//></div></div>`;
  if (p.propia) return html`<div class="velo"><div class="panel"><h2>${p.propia}</h2><${Boton} onClick=${acabar}>Hecho<//></div></div>`;
  const dados = Object.values(p.dado).reduce((a, b) => a + b, 0), q = p.reparte - dados; return html`<div class="velo"><div class="panel"><h2>${q ? `Reparte ${J.tragos(q)}` : 'Todo repartido'}</h2><p class="nota">Toca un nombre por cada trago.</p><div class="fichas">${e.jugadores.filter(x => x.id !== yo().id).map(x => html`<button class=${'fi' + (p.dado[x.id] ? ' on' : '')} disabled=${!q} onClick=${toca(() => { p.dado[x.id] = (p.dado[x.id] || 0) + 1; pinta(); })}><${Moneda} p=${x}/>${x.nombre}${p.dado[x.id] ? html` <b>${p.dado[x.id]}</b>` : ''}</button>`)}</div><${Boton} disabled=${q > 0} onClick=${() => { let l; cambia(x => { l = Object.entries(p.dado).map(([id, n]) => ({ id, r: J.beber(x, id, n) })); }); anunciar(l); }}>A beber<//></div></div>`;
}
const Partida = () => { const f = U.f, o = U.ocupado; return html`<${Cabeza}/>
  ${f.paso === 'mesa' && html`<${Mesa}/>`}${(f.paso === 'carta' || f.paso === 'anim') && !U.panel && html`<${Acciones}/>`}
  ${f.paso === 'ruleta' && html`<div class="acciones"><${Boton} disabled=${o} onClick=${girar}>Girar la ruleta<//></div>`}${f.paso === 'botella' && html`<div class="acciones"><${Boton} disabled=${o} onClick=${girarBotella}>Girar la botella<//></div>`}
  ${f.paso === 'bomba' && html`<div class="acciones"><p class="guia">Digan algo de la categoría y pasen el celular. Pierde quien lo tenga cuando explote.</p><${Boton} onClick=${encender}>Encender la mecha<//></div>`}${f.paso === 'ardiendo' && html`<div class="acciones tema"><small>Categoría</small><h2>${f.tema}</h2></div>`}${f.paso === 'explotada' && html`<div class="fogonazo"/>`}${f.paso === 'explotada' && !U.panel && html`<div class="acciones"><p class="guia">¿Quién tenía la bomba?</p><div class="fichas mesa">${e.jugadores.map(p => html`<button class="fi" onClick=${() => explotada(p.id)}><${Moneda} p=${p}/>${p.nombre}</button>`)}</div></div>`}
  <${Panel}/><p class="solo-lector" aria-live="polite">${f.paso === 'carta' && f.carta ? cara(f.carta).texto : ''}</p>`; };

function Menu() {
  const P = e.partida, cierra = () => pon({ hoja: null }), q = U.pantalla === 'parques', v = q && verMesa();
  const l = e.jugadores.map(p => ({ ...p, ...J.puntos(e, p.id) })).sort((a, b) => b.hechos - a.hechos);
  return html`<div class="velo" onClick=${ev => ev.target === ev.currentTarget && cierra()}><section class="hoja menu"><header><h2>La noche</h2><${Redondo} icono="cerrar" nombre="Cerrar" onClick=${cierra}/></header><div class="cuerpo">
    <${Vigor} v=${{ reglas: P.mandamientos, males: P.maldiciones, gente: e.jugadores }} quitaRegla=${i => cambia(x => { x.partida.mandamientos.splice(i, 1); })} quitaMal=${i => cambia(x => { x.partida.maldiciones.splice(i, 1); })}/>${q && html`<${Invita}/>`}
    <h3>${q ? 'La carrera' : 'Marcador'}</h3>${q ? html`<${Tabla} m=${{ v, persona: id => v.gente.find(p => p.id === id) }} quitar=${id => jugada({ k: 'quitar', id })}/>` : html`<table><thead><tr><th>Nombre</th><th>Hechos</th><th>Pasó</th><th>Tragos</th><th><span class="solo-lector">Quitar</span></th></tr></thead><tbody>${l.map(p => html`<tr><td><${Moneda} p=${p}/>${p.nombre}</td><td>${p.hechos}</td><td>${p.pasadas}</td><td>${p.tragos}</td><td>${l.length > 2 && html`<button aria-label=${`Quitar a ${p.nombre}`} onClick=${toca(() => { const era = yo().id === p.id; cambia(x => J.quitar(x, p.id)); if (era) turno(); else avisar(`${p.nombre} sale del juego`); })}>${I.cerrar}</button>`}</td></tr>`)}</tbody></table>`}
    <h3>¿Alguien acaba de llegar?</h3><${Alta} id="llega" pista="Nombre" listo=${l => { if (q) { Q.conciliar(e); tras([{ f: 'reinicia' }]); } avisar(l.length > 1 ? `Entran ${l.length} personas` : `${l[0]} entra al juego`); }}/>
    <h3>Nivel</h3><${Pasos} nombre="Nivel" lista=${NIVELES} valor=${e.ajustes.atrevido} cambia=${v => cambia(x => { x.ajustes.atrevido = v; })}/><h3>Cambiar de juego</h3><div class="fichas">${MODOS.filter(m => m.min <= e.jugadores.length).map(m => html`<button class=${'fi' + (P.modo === m.id ? ' on' : '')} disabled=${U.ocupado || mesa?.anda} onClick=${toca(() => { if (P.modo === m.id) return cierra(); cambia(x => { x.partida.modo = x.ajustes.modo = m.id; }); esc.cada = null; historia.pop(); turno(); })}>${m.nombre}</button>`)}</div>
    ${q && html`<h3>Qué hace cada casilla</h3><${Leyenda} m=${mesa}/>`}
    <${Interruptor} id="m-so" si=${e.ajustes.sonido} cambia=${v => cambia(x => { x.ajustes.sonido = v; })}>Sonido<//></div><footer><div class="par"><${Boton} tipo="hueco" icono="deshacer" disabled=${U.ocupado || mesa?.anda} onClick=${q ? volver : deshacer}>Deshacer<//>${q ? html`<${Boton} disabled=${mesa.anda} onClick=${() => { cierra(); jugada({ k: 'podio' }); }}>Terminar y ver podio<//>` : html`<${Boton} disabled=${U.ocupado} onClick=${juzgar}>Juicio final<//>`}</div></footer></section></div>`;
}

function Juicio() {
  const r = U.r, frase = { cielo: 'se gana el cielo', tierra: 'se queda en la tierra', infierno: 'arde en el infierno' };
  const texto = () => 'Juicio final de Purgatorio\n' + r.gente.map(p => `${p.nombre} ${frase[p.reino]}`).join('\n') + (r.premios.length ? '\n\n' + r.premios.map(([t, l]) => `${t}: ${l.join(' y ')}`).join('\n') : '');
  return html`<${Hoja} baja titulo="Juicio final" pie=${html`<div class="par"><${Boton} tipo="hueco" icono="compartir" onClick=${() => compartir(texto())}>Compartir<//><${Boton} onClick=${continuar}>Seguir jugando<//></div><${Boton} tipo="texto" onClick=${termina}>Terminar la noche<//>`}><ul class="fallo">${r.gente.map(p => html`<li data-r=${p.reino}><${Moneda} p=${p}/><span><b>${p.nombre}</b> ${frase[p.reino]}</span><small>${p.hechos} ${p.hechos === 1 ? 'hecho' : 'hechos'}, ${p.tragos} ${p.tragos === 1 ? 'trago' : 'tragos'}</small></li>`)}</ul>${r.premios.length > 0 && html`<dl class="premios">${r.premios.map(([t, l]) => html`<div><dt>${t}</dt><dd>${l.join(' y ')}</dd></div>`)}</dl>`}<p class="nota">Antes de irse: agua, y que nadie maneje con tragos encima.</p><//>`;
}
async function compartir(t) { if (N) return N.compartir(t); try { if (navigator.share) return await navigator.share({ text: t }); await navigator.clipboard.writeText(t); avisar('Copiado'); } catch { /* cancelado */ } }

// ───── Mis cartas
const VACIA = { tipo: 'carta', mazo: 'infierno', nivel: 2, pregunta: '', reto: '', texto: '', tags: '' };
function Muestra({ c, lado, gira }) {
  const a = useRef(), b = useRef(), fila = s => (s || '').replace(/\{j\}/g, e.jugadores[0]?.nombre || 'Alguien'); const mazo = c.tipo === 'carta' ? c.mazo : c.tipo === 'nunca' ? 'infierno' : 'tierra';
  useLayoutEffect(() => { const id = requestAnimationFrame(() => { const p = (r, l, d) => { const n = r.current; if (n) { n.textContent = ''; n.appendChild(pintar(mazo, l, { propia: true, ...d })); } }; if (c.tipo === 'carta') { p(a, 'pregunta', { titulo: 'Pregunta', texto: fila(c.pregunta) || 'Escribe tu pregunta' }); p(b, 'reto', { titulo: 'Reto', texto: fila(c.reto) || 'Escribe tu reto' }); } else { p(a, 'pregunta', { titulo: c.tipo === 'nunca' ? 'Yo nunca' : '¿Quién?', texto: c.texto || (c.tipo === 'nunca' ? 'Yo nunca he...' : '¿Quién es más capaz de...?') }); p(b, 'dorso', {}); } }); return () => cancelAnimationFrame(id); }, [c.tipo, c.mazo, c.pregunta, c.reto, c.texto]);
  return html`<button class=${'muestra' + (lado === 'reto' ? ' vuelta' : '')} aria-label="Voltear la muestra" onClick=${() => { sonar('voltea'); gira(); }}><span ref=${a}/><span ref=${b}/></button>`;
}
function Cartas() {
  const [c, sC] = useState(null), [lado, sL] = useState('pregunta'), [pega, sP] = useState(null), [rul, sR] = useState(''); const pone = o => sC({ ...c, ...o });
  if (c) { const val = c.tipo === 'carta' ? (c.pregunta.trim() || c.reto.trim()) : c.texto.trim(); const area = (k, ph, l) => html`<textarea id=${'t-' + k} aria-label=${ph} placeholder=${ph} maxlength="160" rows="3" value=${c[k]} onFocus=${() => l && sL(l)} onInput=${ev => pone({ [k]: ev.target.value })}/>`;
    const guarda = () => { cambia(x => { const i = x.propias.findIndex(z => z.id === c.id), n = { ...c, id: c.id || J.nuevoId() }; if (i >= 0) x.propias[i] = n; else x.propias.unshift(n); }); sonar('sube'); sC(null); avisar('Carta guardada'); };
    return html`<${Hoja} alta titulo=${c.id ? 'Editar carta' : 'Carta nueva'} atras=${() => sC(null)} pie=${html`<div class="par">${c.id && html`<${Boton} tipo="hueco" icono="borrar" onClick=${() => { const v = c; cambia(x => { x.propias = x.propias.filter(z => z.id !== c.id); }); sC(null); avisar('Carta borrada', () => cambia(x => { x.propias.unshift(v); })); }}>Borrar<//>`}<${Boton} disabled=${!val} onClick=${guarda}>Guardar<//></div>`}>
      <${Pasos} nombre="Tipo" lista=${[{ n: 'carta', nombre: 'Pregunta y reto' }, { n: 'nunca', nombre: 'Yo nunca' }, { n: 'quien', nombre: '¿Quién?' }]} valor=${c.tipo} cambia=${v => { pone({ tipo: v }); sL('pregunta'); }}/><${Muestra} c=${c} lado=${lado} gira=${() => sL(lado === 'reto' ? 'pregunta' : 'reto')}/>
      ${c.tipo === 'carta' ? html`<${Pasos} nombre="Mazo" lista=${J.REINOS.map(r => ({ n: r, nombre: LETRA[r] }))} valor=${c.mazo} cambia=${v => pone({ mazo: v })}/><h3>Pregunta</h3>${area('pregunta', 'Lo que hay que contestar', 'pregunta')}<h3>Reto</h3>${area('reto', 'Lo que hay que hacer', 'reto')}<div class="fichas"><button class="fi" onClick=${toca(() => pone({ [lado]: (c[lado] + ' {j}').trimStart() }))}>${I.mas}Nombre al azar en ${lado === 'reto' ? 'el reto' : 'la pregunta'}</button></div><h3>El reto incluye</h3><div class="fichas">${[['b', 'Besos'], ['c', 'Contacto'], ['q', 'Coqueteo'], ['r', 'Ropa'], ['f', 'Celular']].map(([k, n]) => html`<button aria-pressed=${c.tags.includes(k)} class=${'fi' + (c.tags.includes(k) ? ' on' : '')} onClick=${toca(() => pone({ tags: c.tags.includes(k) ? c.tags.replace(k, '') : c.tags + k }))}>${n}</button>`)}</div><p class="nota">Así se respetan los límites de cada persona.</p>` : html`<h3>${c.tipo === 'nunca' ? 'Yo nunca...' : '¿Quién es más capaz de...?'}</h3>${area('texto', c.tipo === 'nunca' ? 'he cantado en un karaoke' : 'terminar cantando en la calle')}`}
      <h3>Desde qué nivel sale</h3><${Pasos} nombre="Nivel" lista=${NIVELES} valor=${c.nivel} cambia=${v => pone({ nivel: v })}/><//>`; }
  if (pega != null) return html`<${Hoja} titulo="Recibir cartas" atras=${() => sP(null)} pie=${html`<${Boton} disabled=${!pega.trim()} onClick=${() => { let n; cambia(x => { n = J.importar(x, pega); }); if (n < 0) return avisar('Ese texto no trae cartas de Purgatorio'); sP(null); avisar(n ? `Entraron ${n} ${n === 1 ? 'carta' : 'cartas'}` : 'Ya tenías todas esas cartas'); }}>Agregar a mis cartas<//>`}><p class="nota">Pega aquí el mensaje completo que te mandaron.</p><textarea id="pega" aria-label="Mensaje con las cartas" rows="6" value=${pega} onInput=${ev => sP(ev.target.value)}/><//>`;
  const n = e.propias.length, NT = { nunca: 'Yo nunca', quien: '¿Quién?' };
  return html`<${Hoja} titulo="Mis cartas" atras=${() => ir('inicio')} pie=${html`<${Boton} icono="mas" onClick=${() => { sL('pregunta'); sC({ ...VACIA }); }}>Crear carta<//>`}>
    <p class="nota">${n ? `Tienes ${n} ${n === 1 ? 'carta propia, que se mezcla' : 'cartas propias, que se mezclan'} con las de la app.` : `La app ya trae ${J.contar(e) + TOTAL} textos entre preguntas, retos y juegos. Las que crees aquí se mezclan con ellos.`}</p><div class="par">${n > 0 && html`<${Boton} tipo="hueco" icono="compartir" onClick=${() => compartir(`Mis cartas de Purgatorio. Ábrelas en Mis cartas, Recibir:\n${J.exportar(e)}`)}>Compartir<//>`}<${Boton} tipo="hueco" onClick=${() => sP('')}>Recibir<//></div>
    <ul class="lista propias">${e.propias.map(x => html`<li data-r=${x.tipo === 'carta' ? x.mazo : x.tipo === 'nunca' ? 'infierno' : 'tierra'}><button onClick=${toca(() => { sL('pregunta'); sC({ ...VACIA, ...x }); })}><b>${x.tipo === 'carta' ? LETRA[x.mazo] : NT[x.tipo]}</b><span>${(x.tipo === 'carta' ? [x.pregunta, x.reto].filter(Boolean).join(' / ') : x.texto).replace(/\{j\}/g, 'alguien')}</span>${I.editar}</button></li>`)}</ul>
    <h3>Casillas de la ruleta</h3><p class="nota">Agrega hasta seis casillas con tus propias órdenes.</p><form class="fila" onSubmit=${ev => { ev.preventDefault(); const t = rul.trim(); if (!t || e.ruleta.length >= 6) return; cambia(x => { x.ruleta.push(t); }); sR(''); sonar('cae'); }}><input id="casilla" aria-label="Casilla nueva" placeholder="Canta el himno" maxlength="28" value=${rul} disabled=${e.ruleta.length >= 6} onInput=${ev => sR(ev.target.value)}/><button class="b oro cuad" aria-label="Agregar casilla" type="submit">${I.mas}</button></form><div class="fichas">${e.ruleta.map((t, i) => html`<button class="fi on" aria-label=${`Quitar ${t}`} onClick=${toca(() => cambia(x => { x.ruleta.splice(i, 1); }))}>${t}${I.cerrar}</button>`)}</div><//>`;
}
const Reglas = () => html`<${Hoja} titulo="Cómo se juega" atras=${() => ir('inicio')}><dl class="reglas"><div><dt>Parqués del purgatorio</dt><dd>Se sale de la cárcel con pares, se da la vuelta y se sube al cielo. Con dos dados eliges si mueves uno, el otro o los dos. Cada casilla abre un juego distinto. Si caes donde hay otra ficha te la comes, y decides si paga con tragos o con una carta del Infierno. El tablero crece con el grupo: hay un puesto por persona, hasta 16.</dd></div><div><dt>En equipos</dt><dd>Desde 4 personas se arman equipos de 2, 3 o 4 que comparten color. Salen casillas solo para ellos: dilemas en los que deciden quién se sacrifica mientras los demás beben a cambio, tratos con el diablo y traiciones secretas. Y si a alguien le toca una carta que no quiere, otra persona de su equipo puede dar la cara.</dd></div>${N?.sala && html`<div><dt>Cada quien con su celular</dt><dd>Este celular muestra un código y los demás lo escanean, sin instalar nada. Hace falta que todos estén en el mismo WiFi o en la zona WiFi de este celular. No usa internet. Cada quien recibe además una misión secreta.</dd></div>`}${WEB && html`<${Ayuda}/>`}<div><dt>Elige un mazo</dt><dd>Cielo es ternura con veneno, Tierra son chismes y confesiones, Infierno es lo más atrevido.</dd></div><div><dt>Entre panas</dt><dd>Entre hombres y entre mujeres salen retos de amigos, para reírse y burlarse, sin nada de coqueteo.</dd></div><div><dt>La carta cae como quiere</dt><dd>Cada carta tiene una pregunta por un lado y un reto por el otro. Puedes voltearla deslizando el dedo, pero cuesta un trago y ya no hay vuelta atrás.</dd></div><div><dt>Cumple o paga</dt><dd>Pasar cuesta 1, 2 o 3 tragos base según el mazo, y suben con la fuerza elegida. Si alguien no bebe, la app le pone un castigo.</dd></div><div><dt>Sorpresas</dt><dd>Las maldiciones duran tres turnos. Los mandamientos son reglas para toda la mesa. Los escudos perdonan una carta.</dd></div><div><dt>Juicio final</dt><dd>Lo que juegas te sube o te baja. Al terminar, cada alma se va a su lugar.</dd></div><div><dt>Lo que no se discute</dt><dd>Un «no» es un no y no se castiga: en los retos de besos, contacto o ropa el botón «Otra gratis» cambia la carta. La app recuerda tomar agua. Quien tomó no maneja, y si alguien se siente mal, no se queda a solas.</dd></div></dl><//>`;

const termina = () => { cambia(x => { x.partida = null; }); ir('inicio'); };
const JuegoParques = () => html`<${Parques} m=${mesa} menu=${() => pon({ hoja: 'menu' })} sobre=${() => pon({ hoja: 'mision' })} otra=${revancha} salir=${termina} compartir=${compartir}/>`;
const REINO = () => { if (U.pantalla === 'parques') return mesa?.vista === 'carta' ? mesa.esc.reino : 'infierno'; if (U.pantalla === 'partida') return U.f.carta && ['carta', 'anim'].includes(U.f.paso) ? U.f.carta.mazo : { ruleta: 'infierno', botella: 'tierra', bomba: 'infierno', girando: U.f.modo === 'botella' ? 'tierra' : 'infierno' }[U.f.paso] || 'infierno'; return { gente: 'tierra', reglas: 'tierra', cartas: 'cielo', juicio: 'infierno', preparar: REINO_NIVEL[e.ajustes.atrevido] }[U.pantalla] || 'infierno'; };
function App() {
  const [, s] = useState(0); pinta = () => s(n => n + 1); document.documentElement.dataset.reino = REINO();
  const P = { inicio: Inicio, gente: Gente, preparar: Preparar, partida: Partida, parques: JuegoParques, juicio: Juicio, cartas: Cartas, reglas: Reglas }[U.pantalla];
  return html`${!e.edad ? html`<${Puerta}/>` : WEB && U.hoja === 'instalar' ? html`<${Instalar} avisar=${avisar} sigue=${() => pon({ hoja: null })}/>` : html`<${P}/>`}${U.hoja === 'menu' && html`<${Menu}/>`}${U.hoja === 'sala' && sala && html`<${HojaSala}/>`}${U.hoja === 'mision' && mesa && html`<${Mision} m=${mesa} cierra=${() => pon({ hoja: null })}/>`}${U.aviso && html`<div class="aviso" role="status">${U.aviso.texto}${U.aviso.accion && html`<button onClick=${toca(() => { U.aviso.accion(); pon({ aviso: null }); })}>Deshacer</button>`}</div>`}`;
}

// ───── Arranque
window.PG = {
  insets(a, b) { document.documentElement.style.setProperty('--ia', a + 'px'); document.documentElement.style.setProperty('--ib', b + 'px'); if (esc) { esc.borde = { a, b }; if (mesa) mesa.sitio(esc.margen.abajo - (this.b || 0)); else margenes(U.f.carta); this.b = b; esc.medir(); } else this.pend = [a, b]; },
  atras() { if (U.hoja) { pon({ hoja: null }); return true; } if (!e.edad || U.pantalla === 'inicio') return false; if (U.pantalla === 'partida' || (U.pantalla === 'parques' && e.partida.tab.fase !== 'fin')) pon({ hoja: 'menu' }); else if (U.pantalla === 'juicio') continuar(); else if (U.pantalla === 'parques') termina(); else { const v = document.querySelector('.hoja header .red'); v ? v.click() : ir('inicio'); } return true; },
  pausa(si) { callar(si); },
  /** Lo que pasa en la red: «abre», «msg» o «cierra», con el número de la conexión. */
  red(que, c, texto) { if (!sala) return; if (que === 'abre') sala.abre(c); else if (que === 'msg') sala.mensaje(c, texto); else sala.cierra(c); },
};
let x0 = null; const arrastra = () => U.pantalla === 'partida' && U.f.paso === 'carta' && !U.ocupado && !U.panel;
lienzo.addEventListener('pointerdown', ev => { if (U.pantalla === 'parques') return mesa.baja(ev); if (arrastra()) { x0 = ev.clientX; lienzo.setPointerCapture(ev.pointerId); } else if (U.pantalla === 'partida' && U.f.paso === 'ruleta') girar(); else if (U.pantalla === 'partida' && U.f.paso === 'botella') girarBotella(); });
lienzo.addEventListener('pointermove', ev => { if (U.pantalla === 'parques') return mesa.mueve(ev); if (x0 != null) esc.tiron = Math.max(-1.35, Math.min(1.35, (ev.clientX - x0) / 120)); });
const suelta = ev => { if (U.pantalla === 'parques') return mesa.sube(ev); if (x0 == null) return; x0 = null; const c = U.f.carta, puede = c?.clase === 'carta' && (!c.volteada || e.ajustes.cara !== 'destino'); Math.abs(esc.tiron) > .95 && puede ? voltear() : esc.soltar(); };
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
abrirEscena(x => {
  esc = x; esc.alMedir = () => pinta(); if (PG.pend) PG.insets(...PG.pend); else PG.insets(0, 0); render(html`<${App}/>`, document.getElementById('app')); esc.donde = 'portada'; esc.medir(); ir('inicio'); if (WEB) arrancaWeb({ avisar, callar, insets: (a, b) => PG.insets(a, b) });
  // Android deja ver la app cuando los fondos ya están, o al segundo y medio
  Promise.race([x.fondo.listo, new Promise(k => setTimeout(k, 1500))]).then(() => { x.fondo.muestra(); requestAnimationFrame(() => requestAnimationFrame(() => N?.listo())); });
}, () => { document.body.textContent = WEB ? 'Este celular no pudo abrir los gráficos 3D. En iPhone hace falta iOS 15 o más nuevo.' : 'Este teléfono no pudo abrir los gráficos 3D. Actualiza «Android System WebView» en Play Store y vuelve a entrar.'; N?.listo(); });
if (location.hash === '#prueba') window.T3 = { U, J, Q, jugada, tras, volver, get e() { return e; }, get mesa() { return mesa; }, get sala() { return sala; }, invitar, cambia, ir, comenzar, continuar, turno, sacar, especial, con, juzgar, pon };
