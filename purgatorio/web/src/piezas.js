// Piezas de interfaz que comparten todas las pantallas.
import { html } from 'htm/preact'; import { useState, useEffect, useRef } from 'preact/hooks';
import { sonar } from './sonido.js'; import { I } from './iconos.js'; import { CASILLA, figura } from './casillas.js';

export const toca = fn => ev => { sonar('toque'); fn(ev); };
export const Boton = ({ tipo = 'oro', icono, children, ...p }) => html`<button class=${'b ' + tipo} ...${p} onClick=${toca(p.onClick)}>${icono && I[icono]}<span>${children}</span></button>`;
export const Redondo = ({ icono, nombre, ...p }) => html`<button class="red" aria-label=${nombre} ...${p} onClick=${toca(p.onClick)}>${I[icono]}</button>`;
export const Interruptor = ({ si, cambia: c, children, nota, id }) => html`<label class="int" for=${id}><span>${children}${nota && html`<small>${nota}</small>`}</span><input id=${id} type="checkbox" role="switch" checked=${si} onChange=${toca(ev => c(ev.target.checked))}/><i/></label>`;
export const Pasos = ({ lista, valor, cambia: c, nombre }) => { const s = lista.find(x => x.n === valor) || lista[0]; return html`<div class="pasos" role="radiogroup" aria-label=${nombre}><div class="riel">${lista.map(x => html`<button role="radio" aria-checked=${x.n === valor} class=${x.n === valor ? 'on' : ''} onClick=${toca(() => c(x.n))}>${x.nombre}</button>`)}</div>${s?.nota && html`<p class="nota">${s.nota}</p>`}</div>`; };
export const Moneda = ({ p, g }) => html`<span class=${'mon' + (g ? ' g' : '')} style=${`background:${p.color}`}>${[...p.nombre][0]?.toUpperCase()}</span>`;
export const Hoja = ({ titulo, atras, children, pie, alta, baja }) => html`<section class=${'hoja' + (alta ? ' alta' : baja ? ' baja' : '')}><header>${atras && html`<${Redondo} icono="atras" nombre="Volver" onClick=${atras}/>`}<h2>${titulo}</h2></header><div class="cuerpo">${children}</div>${pie && html`<footer>${pie}</footer>`}</section>`;

export function Reloj({ s }) {
  const [q, sQ] = useState(null), fin = useRef(0), largo = s >= 120, ver = n => largo ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n;
  useEffect(() => { if (q == null || q <= 0) return; const id = setTimeout(() => { const r = Math.max(0, Math.min(q - 1, Math.ceil((fin.current - Date.now()) / 1000))); sQ(r); if (r === 0) sonar('gong'); else if (r <= 5) sonar('tic'); }, 1000); return () => clearTimeout(id); }, [q]);
  return html`<button aria-label=${`Cronómetro de ${largo ? `${s / 60} minutos` : `${s} segundos`}`} class=${'b liso reloj' + (q > 0 ? ' va' : '')} style=${`--u:${q == null ? 1 : q / s}`} onClick=${toca(() => { fin.current = Date.now() + s * 1000; sQ(q > 0 ? null : s); })}>${I.reloj}<span>${q == null ? (largo ? `${s / 60} min` : `${s} s`) : q > 0 ? ver(q) : 'Tiempo'}</span></button>`;
}

/** El mismo dibujo que lleva la casilla en el tablero. */
export const Casilla = ({ tipo, color }) => html`<svg class="casi" viewBox="0 0 64 64" aria-hidden="true" style=${`background:${CASILLA[tipo].fondo || color || '#7d3320'}`}><g transform="translate(7 7) scale(.78)">${CASILLA[tipo].t.map(([d, f, s, g, r]) => html`<path d=${d} fill=${f || 'none'} stroke=${s} stroke-width=${g} stroke-linecap="round" stroke-linejoin="round" transform=${r ? `translate(${r[1]} ${r[2]}) rotate(${r[0]})${r[1] === 32 && r[2] === 32 ? ' translate(-32 -32)' : ''}` : undefined}/>`)}</g></svg>`;
/** Moneda con la figura dorada de la ficha. */
export const Peon = ({ c, g }) => html`<span class=${'mon' + (g ? ' g' : '')} style=${`background:${c.color}`}><svg viewBox="0 0 64 64" aria-hidden="true"><path d=${figura(c.figura)} fill="#ffdc7a" fill-rule="evenodd"/></svg></span>`;
/** Une nombres como se dicen: «Ana, Luis y Mateo». */
export const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(l[l.length - 1]) ? 'e' : 'y'} ${l[l.length - 1]}`;
