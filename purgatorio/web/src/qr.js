import { html } from 'htm/preact'; import { useMemo } from 'preact/hooks'; import { encode } from 'uqr';
/** Código QR dibujado en la página. Cada fila une sus cuadros seguidos para que no queden rayas entre ellos. */
export function Qr({ texto }) {
  const { d, l } = useMemo(() => { const { data, size } = encode(texto, { ecc: 'M', border: 3 }); let d = ''; data.forEach((f, y) => { for (let x = 0; x < size; x++) if (f[x]) { let n = 1; while (f[x + n]) n++; d += `M${x} ${y}h${n}v1h-${n}z`; x += n; } }); return { d, l: size }; }, [texto]);
  return html`<svg class="qr" viewBox=${`0 0 ${l} ${l}`} role="img" aria-label="Código QR para entrar a la partida"><path d=${d} fill="#2a0a08" shape-rendering="crispEdges"/></svg>`;
}
