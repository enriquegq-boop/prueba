// La versión que se instala desde el navegador, pensada para iPhone. En la app de Android nada de esto entra (WEB es falso).
import { html } from 'htm/preact'; import { useState } from 'preact/hooks';
import { despierta, IPHONE } from './despierto.js'; import { Boton, Hoja } from './piezas.js'; import { I } from './iconos.js';

const UA = navigator.userAgent, IOS = +(UA.match(/ OS (\d+_\d+)/)?.[1] || '99').replace('_', '.').replace(/\.(\d)$/, '.0$1');
export const INSTALADA = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
/** Dentro de Instagram, TikTok o Facebook no existe «Agregar a inicio»: hay que abrirla en Safari. */
const ENCERRADA = IPHONE && (!/Safari\//.test(UA) || /Instagram|FBA[NV]|TikTok|musical_ly|Snapchat|Line\//.test(UA));
let ofrece = null; if (WEB) addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); ofrece = ev; });

/** Pantalla encendida mientras se juega. En iPhone ya instalada solo se puede pedir desde iOS 18.4; antes, con un video. */
let vela = null, pide = false; const VELA = navigator.wakeLock && !(IPHONE && INSTALADA && IOS < 18.04);
async function velar() {
  if (document.hidden || pide || vela && !vela.released) return; if (!VELA) return despierta();
  pide = true; try { vela = await navigator.wakeLock.request('screen'); } catch { /* sin permiso todavía: se pide en el próximo toque */ } pide = false;
}

/** Los bordes que tapan la cámara y la barra de abajo. */
function bordes(pone) {
  const s = document.createElement('div'); s.style.cssText = 'position:absolute;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(s); let ya = '';
  const mide = () => { const c = getComputedStyle(s), a = parseFloat(c.paddingTop) || 0, b = parseFloat(c.paddingBottom) || 0; if (ya !== a + '-' + b) { ya = a + '-' + b; pone(a, b); } }; mide(); addEventListener('resize', mide);
}

/** Guarda todo el juego para usarlo sin internet. Una versión nueva se baja sola y entra la próxima vez que se abra. */
async function guardarse(avisar) {
  if (!('serviceWorker' in navigator)) return; const antes = navigator.serviceWorker.controller; let cambio = false;
  try {
    const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    if (r.waiting && antes) { navigator.serviceWorker.addEventListener('controllerchange', () => { if (!cambio) { cambio = true; location.reload(); } }); r.waiting.postMessage('entra'); return; }
    await navigator.serviceWorker.ready; if (!antes && INSTALADA) avisar('Listo: ya se puede jugar sin internet'); if (INSTALADA) navigator.storage?.persist?.().catch(() => {});
    if (antes) { r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }
  } catch { /* sin guardar se juega igual, con internet */ }
}

export function arrancaWeb({ avisar, callar, insets }) {
  bordes(insets); guardarse(avisar); addEventListener('click', velar, true);
  document.addEventListener('visibilitychange', () => { callar(document.hidden); velar(); });
  // Al cerrar el teclado, iPhone a veces deja la página corrida hacia arriba
  addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60));
}

const LISTA = l => html`<ol class="como">${l.map(x => html`<li><span>${x}</span></li>`)}</ol>`;
export function Instalar({ sigue, avisar }) {
  const [, s] = useState(0), copia = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); avisar('Enlace copiado'); } catch { avisar('Mantén el dedo sobre la dirección para copiarla'); } };
  const pide = async () => { const o = ofrece; ofrece = null; o.prompt(); const r = await o.userChoice.catch(() => 0); s(n => n + 1); if (r?.outcome === 'accepted') avisar('Instalada: ábrela desde tu pantalla de inicio'); };
  return html`<${Hoja} titulo=${IPHONE ? 'Instálalo en tu iPhone' : 'Instálalo'} pie=${html`${ofrece && html`<${Boton} onClick=${pide}>Instalar<//>`}${ENCERRADA && html`<${Boton} onClick=${copia}>Copiar enlace<//>`}<${Boton} tipo=${ofrece || ENCERRADA ? 'hueco' : 'claro'} onClick=${sigue}>Jugar aquí sin instalar<//>`}>
    ${ENCERRADA ? html`<p>Estás dentro de otra app y desde aquí no se puede instalar.</p><h3>Ábrelo en Safari</h3>${LISTA(['Copia el enlace.', 'Abre Safari y pégalo arriba o abajo, donde va la dirección.', 'Vuelve a esta pantalla y sigue los pasos.'])}`
      : IPHONE ? html`${LISTA([html`En Safari, toca Compartir <i class="tecla">${I.compartir}</i>. Si no lo ves, toca antes <i class="tecla">•••</i>`, 'Baja y elige «Agregar a inicio».', 'Toca «Agregar» y abre Purgatorio desde su ícono.'])}<ul class="pistas"><li>Ábrelo la primera vez con internet. Después ya funciona sin conexión.</li><li>Ocupa unos 4 MB. Lo que juegues queda guardado en tu iPhone.</li></ul>`
      : ofrece ? html`<p>Queda en tu pantalla de inicio y funciona sin internet.</p>` : html`${LISTA(['Abre el menú del navegador.', 'Elige «Instalar» o «Agregar a la pantalla principal».'])}<p class="nota">Queda en tu pantalla de inicio y funciona sin internet.</p>`}<//>`;
}
/** Lo que cambia en esta versión, para «Cómo se juega». */
export const Ayuda = () => html`<div><dt>Cada quien con su celular</dt><dd>La partida la crea alguien con la app de Android. Los iPhone entran escaneando su código con la cámara, sin instalar nada.</dd></div>${IPHONE && html`<div><dt>¿No suena?</dt><dd>Quita el modo silencio del iPhone y sube el volumen con el juego abierto.</dd></div>`}`;
