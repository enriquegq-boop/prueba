// Celular invitado: entra desde el navegador a la partida que lleva otro celular. Aquí no hay reglas:
// pinta lo que le mandan y pide cada jugada. Todo viaja por la red local, sin internet.
import { render } from 'preact'; import { useState } from 'preact/hooks'; import { html } from 'htm/preact';
import { MODOS } from './datos.js'; import { estado as SON, sonar, callar, prepara } from './sonido.js'; import { I } from './iconos.js'; import { FIGURAS } from './casillas.js';
import { Boton, Redondo, Interruptor, Pasos, Moneda, Hoja, Peon, toca } from './piezas.js'; import { Mesa, Parques, Tabla, Leyenda, Vigor, Mision } from './mesa.js';
import { abrirEscena, lienzo } from './arranque.js'; import { despierta } from './despierto.js';

// ───── Lo que recuerda este navegador: el código de la sala y la llave que le guarda su lugar
const CLAVE = 'purgatorio-sala', PRUEBA = location.hash.includes('prueba'); const g = { codigo: '', llave: null, edad: false, sonido: true };
try { Object.assign(g, JSON.parse(localStorage.getItem(CLAVE))); } catch { /* datos dañados: se entra de cero */ }
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(g)); } catch { /* modo privado */ } };
const limpio = x => x.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
{ const c = limpio(location.hash.slice(1, 5)); if (c.length === 4 && c !== g.codigo) { g.codigo = c; g.llave = null; guarda(); } }
SON.sonido = g.sonido; prepara();
const U = { s: null, yo: null, mesa: null, nuevo: false, hoja: null, aviso: null, fin: null, lejos: false, fallos: 0, mal: false }; let esc, pinta = () => {};
const pon = o => { Object.assign(U, o); decora(); pinta(); };
let tA; const avisar = texto => { clearTimeout(tA); pon({ aviso: texto }); tA = setTimeout(() => pon({ aviso: null }), 2800); };

// ───── Conexión. Si se corta, vuelve sola: la llave le devuelve su lugar
let ws = null, ult = 0, vez = 0, reloj, corte;
const di = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const espera = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, Error('tarda')))]);
async function conecta() {
  clearTimeout(reloj); const n = ++vez, viejo = ws; ws = null; viejo?.close(); if (U.fin || !g.codigo || !g.edad) return;
  // Un WebSocket no dice por qué falla: antes se pregunta si el código sirve
  let r = null; try { r = (await espera(fetch(`/sala?c=${g.codigo}`, { cache: 'no-store' }), 5000)).status; } catch { /* no hay camino */ } if (n !== vez) return;
  if (r === 403) { g.codigo = ''; g.llave = null; guarda(); quitaMesa(); return pon({ s: null, mal: true }); } if (r !== 200) return reintenta();
  const w = ws = new WebSocket(`ws://${location.host}/ws?c=${g.codigo}`), abre = setTimeout(() => w.close(), 6000);
  w.onopen = () => { clearTimeout(abre); ult = Date.now(); if (w === ws) di({ t: 'hola', k: g.llave }); };
  w.onmessage = ev => { if (w !== ws) return; ult = Date.now(); clearTimeout(corte); corte = 0; if (U.lejos || U.fallos) pon({ lejos: false, fallos: 0 }); recibe(JSON.parse(ev.data)); };
  w.onclose = () => { clearTimeout(abre); if (w === ws) { ws = null; reintenta(); } };
}
function reintenta() { if (U.fin) return; corte ||= setTimeout(() => pon({ lejos: true }), 1500); clearTimeout(reloj); reloj = setTimeout(conecta, Math.min(3500, 500 * (U.fallos + 1))); pon({ fallos: U.fallos + 1 }); }
setInterval(() => { if (ws?.readyState !== 1) return; if (Date.now() - ult > 11000) conecta(); else di({ t: 'p' }); }, 4000);
document.addEventListener('visibilitychange', () => { callar(document.hidden); if (document.hidden) return; despierta(); if (ws?.readyState === 1) { ult = Math.min(ult, Date.now() - 7000); di({ t: 'p' }); } else conecta(); });

const quitaMesa = () => { U.mesa?.cerrar(); U.mesa = null; fondo = ''; if (U.hoja) U.hoja = null; };
function recibe(m) {
  if (m.k && m.k !== g.llave) { g.llave = m.k; guarda(); } if (m.yo) U.yo = m.yo;
  if (m.t === 'e') { const id = m.v.yo; if (U.mesa?.yo === id) { U.mesa.llega(m.fx, m.v); return; } quitaMesa(); U.mesa = new Mesa({ esc, yo: id, manda: a => di(a.cara != null ? { t: 'r', cara: a.cara } : { t: 'a', a }), pinta: () => pinta(), avisar }); U.mesa.abrir(m.v); pon({ hoja: U.estrena ? 'limites' : null, estrena: false }); }
  if (m.t === 'sala') { quitaMesa(); if (m.tu && !U.s?.tu) sonar('sube'); pon({ s: m, nuevo: m.tu ? false : U.nuevo, estrena: !m.tu }); }
  if (m.t === 'r') U.mesa?.cara(m.cara, m.id); if (m.t === 'no') avisar(m.x);
  if (m.t === 'fuera') { g.llave = null; guarda(); avisar('Te sacaron de la partida'); di({ t: 'hola' }); }
  if (m.t === 'fin' || m.t === 'otra') { quitaMesa(); pon({ fin: m.t, s: null }); }
}
/** El mundo 3D que se ve detrás mientras no hay tablero. */
let fondo = ''; function decora() { if (!esc || U.mesa) return; const d = !g.edad || !U.s ? 'portada' : U.s.tu ? 'asoma-cielo' : 'asoma-tierra'; if (d === fondo) return; fondo = d; esc.esconder(); esc.quitarAlmas(); esc.mostrarMazos(true, d === 'portada' ? ['cielo', 'tierra'] : undefined); esc.ir(d, 1.2); }
/** Con el primer toque se puede todo: pantalla completa, sonido y que no se apague. */
function entra() { despierta(); if (PRUEBA) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('portrait')).catch(() => {}); } catch { /* sin pantalla completa */ } }

// ───── Pantallas
const Puerta = () => html`<div class="portada"><h1>Purgatorio</h1><div class="puerta"><h2>Solo para mayores de 18</h2><p>Hay alcohol, preguntas íntimas y retos atrevidos. Dos reglas valen más que cualquier carta:</p><ul><li>Pasar siempre se puede. Un «no» termina el reto, sin insistir.</li><li>Si vas a tomar, no manejes. Agua entre rondas.</li></ul><${Boton} onClick=${() => { g.edad = true; guarda(); entra(); sonar('gong'); pon({}); conecta(); }}>Tengo 18 años o más<//></div></div>`;
function Codigo() {
  const [t, sT] = useState(''), va = ev => { ev.preventDefault(); if (t.length < 4) return; g.codigo = t; guarda(); entra(); pon({ mal: false }); conecta(); };
  return html`<div class="portada"><h1>Purgatorio</h1><form class="puerta" onSubmit=${va}><h2>Código de la sala</h2><p>${U.mal ? 'Ese código ya no sirve. Mira el que sale ahora en el celular que creó la partida.' : 'Son las cuatro letras que salen en el celular que creó la partida.'}</p><input class="letras" aria-label="Código de cuatro letras" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" placeholder="ABCD" value=${t} onInput=${ev => { const x = limpio(ev.target.value); ev.target.value = x; sT(x); }}/><${Boton} type="submit" disabled=${t.length < 4}>Entrar<//></form></div>`;
}
const Pistas = () => html`<ul class="pistas"><li>Conéctate al mismo WiFi que el celular que creó la partida.</li><li>Si sale «esta red no tiene internet», elige seguir conectado. Si no, apaga tus datos.</li><li>Ese celular debe tener el juego abierto en la pantalla.</li></ul>`;
const Buscando = () => html`<div class="portada"><h1>Purgatorio</h1><div class="puerta"><div class="busca"/><h2>${U.fallos > 2 ? 'No encuentro la partida' : 'Entrando...'}</h2>${U.fallos > 2 && html`<${Pistas}/>`}</div></div>`;
const Fin = () => html`<div class="portada"><h1>Purgatorio</h1><div class="puerta"><h2>${U.fin === 'otra' ? 'La abriste en otra pestaña' : 'Se cerró la sala'}</h2><p>${U.fin === 'otra' ? 'Tu lugar solo puede estar en una a la vez.' : 'Gracias por jugar. Toma agua antes de dormir.'}</p><${Boton} onClick=${() => { entra(); pon({ fin: null, fallos: 0 }); conecta(); }}>${U.fin === 'otra' ? 'Seguir en esta' : 'Volver a entrar'}<//></div></div>`;
function Quien() {
  const l = U.s.gente.filter(p => !p.cel); return html`<${Hoja} titulo="¿Quién eres?" pie=${html`<${Boton} tipo="hueco" icono="mas" onClick=${() => pon({ nuevo: true })}>No estoy en la lista<//>`}><ul class="lista">${l.map(p => html`<li key=${p.id}><button onClick=${toca(() => { entra(); di({ t: 'soy', id: p.id }); })}><${Moneda} p=${p}/><b>${p.nombre}</b></button></li>`)}</ul><//>`;
}
function Nuevo() {
  const [t, sT] = useState(''), hay = U.s.gente.some(p => !p.cel), va = sexo => { if (!t.trim()) return avisar('Primero escribe tu nombre'); entra(); di({ t: 'nuevo', p: { nombre: t, sexo } }); };
  return html`<${Hoja} titulo="¿Cómo te llamas?" atras=${hay ? () => pon({ nuevo: false }) : null}><form class="alta-j" onSubmit=${ev => { ev.preventDefault(); if (t.trim()) avisar('Ahora toca Soy hombre o Soy mujer'); }}><input id="nombre" aria-label="Tu nombre" placeholder="Tu nombre" maxlength="16" autocomplete="off" enterkeyhint="done" value=${t} onInput=${ev => sT(ev.target.value)}/><div class="par"><${Boton} type="button" onClick=${() => va('h')}>Soy hombre<//><${Boton} type="button" onClick=${() => va('m')}>Soy mujer<//></div><${Boton} type="button" tipo="texto" onClick=${() => va('x')}>Prefiero no decirlo<//></form><p class="nota">Con eso se sabe entre quiénes salen besos y contacto. Enseguida puedes poner tus límites.</p><//>`;
}
function Limites() {
  const l = U.yo, pone = o => { U.yo = { ...l, ...o }; di({ t: 'yo', p: o }); pinta(); }; if (!l) return null;
  return html`<${Interruptor} id="l-con" si=${l.contacto} cambia=${v => pone({ contacto: v })} nota="Si lo apagas, nunca te tocará un reto con besos o contacto">Acepto retos de contacto<//><${Interruptor} id="l-beb" si=${l.bebe} cambia=${v => pone({ bebe: v })} nota="Si no, pagas con castigos en lugar de tragos">Tomo alcohol<//>
    <h3>Besos, contacto y coqueteo con</h3><${Pasos} nombre="Con quién" lista=${[{ n: 'm', nombre: 'Mujeres' }, { n: 'h', nombre: 'Hombres' }, { n: 't', nombre: 'Quien sea' }]} valor=${l.gusto} cambia=${v => pone({ gusto: v })}/>`;
}
const Gente = () => html`<div class="fichas">${U.s.gente.map(p => html`<span key=${p.id} class=${'fi' + (p.id === U.s.tu ? ' on' : '')}><${Moneda} p=${p}/>${p.nombre}${p.cel ? I.celular : ''}</span>`)}</div>`;
/** Deja libre su lugar y vuelve a preguntar quién es. */
const suelta = () => { di({ t: 'adios' }); g.llave = null; guarda(); };
function Espera() {
  const s = U.s, yo = s.gente.find(p => p.id === s.tu), eq = s.equipos?.find(c => c.ids.includes(s.tu)), otras = s.gente.filter(p => p.id !== s.tu).map(p => p.figura);
  return html`<${Hoja} titulo=${`Listo, ${yo.nombre}`} atras=${suelta} pie=${html`<p class="nota centro">El tablero sale aquí cuando empiece la partida. Deja esta página abierta.</p>`}>${eq ? html`<h3>Tu equipo</h3><div class="armar"><section><header><${Peon} c=${eq}/><b>${eq.nombre}</b></header><div class="fichas">${eq.ids.map(i => { const p = s.gente.find(x => x.id === i); return p && html`<span key=${i} class=${'fi' + (i === s.tu ? ' on' : '')}><${Moneda} p=${p}/>${p.nombre}</span>`; })}</div></section></div>` : html`<h3>Elige la figura de tu ficha</h3><div class="figuras">${FIGURAS.map((f, i) => html`<button aria-label=${f.nombre} aria-pressed=${U.yo?.figura === i} disabled=${otras.includes(i)} class=${U.yo?.figura === i ? 'on' : ''} onClick=${toca(() => { U.yo = { ...U.yo, figura: i }; di({ t: 'yo', p: { figura: i } }); pinta(); })}><${Peon} c=${{ color: yo.color, figura: i }} g/></button>`)}</div>`}<h3>Tus límites</h3><${Limites}/><h3>En la mesa</h3><${Gente}/><//>`;
}
const Otro = () => html`<${Hoja} baja titulo="Ahora se juega allá"><p class="deseo">Están en ${MODOS.find(m => m.id === U.s.juego)?.nombre || 'otro juego'}, en el celular que creó la partida.</p><p class="nota">Cuando vuelvan al parqués sigues aquí. Deja esta página abierta.</p><${Gente}/><//>`;
const Juego = () => html`<${Parques} m=${U.mesa} menu=${() => pon({ hoja: 'menu' })} sobre=${() => pon({ hoja: 'mision' })}/>`;
const cierra = () => pon({ hoja: null }), Encima = ({ titulo, children, pie, corta }) => html`<div class="velo" onClick=${ev => ev.target === ev.currentTarget && cierra()}><section class=${'hoja menu' + (corta ? ' corta' : '')}><header><h2>${titulo}</h2><${Redondo} icono="cerrar" nombre="Cerrar" onClick=${cierra}/></header><div class="cuerpo">${children}</div><footer>${pie}</footer></section></div>`;
function Menu() {
  const m = U.mesa; return html`<${Encima} titulo="La noche" pie=${html`<${Boton} tipo="hueco" onClick=${() => { suelta(); cierra(); }}>Dejar de jugar en este celular<//>`}><${Vigor} v=${m.v}/><h3>La carrera</h3><${Tabla} m=${m}/><h3>Tus límites</h3><${Limites}/><h3>Qué hace cada casilla</h3><${Leyenda} m=${m}/><${Interruptor} id="m-so" si=${g.sonido} cambia=${v => { g.sonido = SON.sonido = v; guarda(); pinta(); }}>Sonido<//><//>`;
}
function App() {
  const [, s] = useState(0); pinta = () => s(n => n + 1); const m = U.mesa, S = U.s; document.documentElement.dataset.reino = m ? m.vista === 'carta' ? esc.reino : 'infierno' : S ? S.tu ? 'cielo' : 'tierra' : 'infierno';
  const P = !g.edad ? Puerta : U.fin ? Fin : !g.codigo ? Codigo : m ? Juego : !S ? Buscando : !S.tu ? U.nuevo || !S.gente.some(p => !p.cel) ? Nuevo : Quien : S.fase === 'otro' ? Otro : Espera;
  return html`<${P}/>${m && U.hoja === 'menu' && html`<${Menu}/>`}${m && U.hoja === 'mision' && html`<${Mision} m=${m} cierra=${cierra}/>`}${m && U.hoja === 'limites' && html`<${Encima} corta titulo="Tus límites" pie=${html`<${Boton} onClick=${cierra}>A jugar<//>`}><${Limites}/><//>`}
    ${U.lejos && (S || m) && html`<div class="velo corte"><div class="panel"><div class="busca"/><h2>Se cortó la señal</h2>${U.fallos > 3 ? html`<${Pistas}/>` : html`<p class="nota centro">Volviendo a la partida. Tu lugar sigue guardado.</p>`}</div></div>`}${U.aviso && html`<div class="aviso" role="status">${U.aviso}</div>`}`;
}

// ───── Arranque
abrirEscena(x => {
  esc = x; const sonda = document.createElement('div'); sonda.style.cssText = 'position:absolute;visibility:hidden;padding:var(--ia) 0 var(--ib)'; document.body.append(sonda);
  const bordes = () => { const c = getComputedStyle(sonda), b = { a: parseFloat(c.paddingTop) || 0, b: parseFloat(c.paddingBottom) || 0 }, d = b.b - esc.borde.b; esc.borde = b; if (d && U.mesa) { esc.margen.abajo += d; esc.medir(); } }; bordes(); addEventListener('resize', bordes); esc.alMedir = () => pinta();
  for (const [t, f] of [['pointerdown', 'baja'], ['pointermove', 'mueve'], ['pointerup', 'sube'], ['pointercancel', 'sube']]) lienzo.addEventListener(t, ev => U.mesa?.[f](ev));
  render(html`<${App}/>`, document.getElementById('app')); esc.donde = 'portada'; esc.medir(); decora(); conecta();
}, () => { document.body.textContent = 'Este navegador no pudo abrir los gráficos 3D. Prueba con Chrome actualizado, o juega desde el celular que creó la partida.'; });
addEventListener('click', () => { despierta(); if (!history.state) history.pushState(1, ''); }, true); addEventListener('popstate', () => { if (U.hoja) cierra(); else if (U.nuevo) pon({ nuevo: false }); else if (U.mesa) pon({ hoja: 'menu' }); });
if (PRUEBA) window.T3 = { U, g, di, conecta, get ws() { return ws; } };
