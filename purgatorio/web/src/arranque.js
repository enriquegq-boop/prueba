// Arranque común: el celular que crea la partida y los que se unen abren la misma escena.
import { Escena } from './escena.js'; import { sonar, sigue } from './sonido.js';
export const lienzo = document.getElementById('mundo');
{ const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute'; d.append(document.createElement('i'), document.createElement('i')); document.body.append(d); if (!d.scrollHeight) document.documentElement.classList.add('sin-gap'); d.remove(); }
/** Espera las fuentes, que también se dibujan en las cartas, y abre el mundo 3D. */
export const abrirEscena = (listo, falla) => Promise.all(['600 60px Grenze', '700 60px Grenze', '500 26px Grenze', '600 60px "Grenze Gotisch"', '500 17px "Alegreya Sans"'].map(f => document.fonts.load(f, 'Añ¿'))).finally(() => { let esc; try { esc = new Escena(lienzo, sonar, sigue); } catch (x) { console.error(x); return falla(); } window.esc = esc; listo(esc); });
