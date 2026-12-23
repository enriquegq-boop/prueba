// Dibujos de las casillas y de las figuras de cada ficha. Un solo trazo sirve para el tablero 3D (canvas) y para los botones (SVG).
const O = '#4a1a0c', CREMA = '#fdf1d6', ORO = '#f0b83f', TAU = Math.PI * 2, red = x => Math.round(x * 100) / 100;
const circulo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const poli = l => 'M' + l.map(([x, y]) => `${red(x)} ${red(y)}`).join('L') + 'Z';
const estrella = (x, y, R, r, n, g = 0) => poli(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + g, q = i % 2 ? r : R; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }));
const gajo = (i, n, R) => { const p = a => `${red(32 + Math.sin(a) * R)} ${red(32 - Math.cos(a) * R)}`; return `M32 32L${p(i * TAU / n)}A${R} ${R} 0 0 1 ${p((i + 1) * TAU / n)}Z`; };
const VASO = 'M-10-15h20l-3.500 30h-13Z', ESPADA = [['M0-29l4.500 6v27h-9v-27Z', '#eef2f8', O, 2], ['M-11 4h22v5.500h-22Z', ORO, O, 2], ['M-3 9.500h6v11h-6Z', '#7a3a1a', O, 2], [circulo(0, 23, 3.600), ORO, O, 2]];

// Cada trazo: [camino, relleno, borde, grosor, [giro, x, y]]
export const CASILLA = {
  cielo: { fondo: '#2f6fb5', t: [[estrella(32, 26, 24, 14, 12), '#ffd35c'], [circulo(32, 26, 12), '#fff5cf'], ['M15 54a8.500 8.500 0 0 1 1-17 11 11 0 0 1 20.500-3.500A9.500 9.500 0 0 1 50 39a7.500 7.500 0 0 1 0 15Z', '#fff']] },
  tierra: { fondo: '#23694b', t: [['M28 36h8l3 22H25Z', '#7a4522'], [circulo(20, 31, 11), '#6fbf5a'], [circulo(44, 31, 11), '#6fbf5a'], [circulo(32, 22, 15), '#93d873']] },
  infierno: { fondo: '#a01019', t: [['M15 33C5 25 5 13 10 5c1 9 6 13 14 15Z', '#ffd9a0'], ['M49 33c10-8 10-20 5-28-1 9-6 13-14 15Z', '#ffd9a0'], ['M32 7c3 12 17 18 17 33a17 17 0 0 1-34 0c0-8 4-11 6-17 2 4 4 6 6 6 0-9 1-15 5-22Z', '#ff8420'], ['M33 32c2 6 8 9 8 16a9 9 0 0 1-18 0c0-5 3-7 4-10 1 2 3 3 3 3 0-3 1-6 3-9Z', '#ffd95a']] },
  nunca: { fondo: '#fbd48a', t: [['M44 25h6a6 6 0 0 1 6 6v8a8 8 0 0 1-8 8h-6', null, O, 5], ['M13 17h32l-4 41H17Z', CREMA, O, 2.500], ['M14.500 30h29L41 58H17Z', '#e9862b', O, 2.500], [circulo(19, 18, 7) + circulo(29, 14, 8) + circulo(39, 18, 7), '#fffaf0']] },
  quien: { fondo: '#f7b27a', t: [['M27 5c3.500 0 5.500 2.500 5.500 6v17l14 4c5 1 7 4 6 9l-2 12c-1 5-4 7-9 7H29c-4 0-6-1-8-4L10 39c-3-5 3-9 7-6l4.500 5V11c0-3.500 2-6 5.500-6Z', '#fbe0c2', O, 2.500]] },
  ruleta: { fondo: '#5b2a7a', t: [[circulo(32, 32, 26), ORO, O, 2.500], ...['#2f6fb5', CREMA, '#a8141f', ORO, '#23694b', CREMA, '#a8141f', ORO].map((c, i) => [gajo(i, 8, 21), c]), [circulo(32, 32, 5.500), O], ['M27 1h10l-5 12Z', CREMA, O, 2]] },
  botella: { fondo: '#bfe0b0', t: [['M28 3h8v13c0 4 7 6 7 13v28a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V29c0-7 7-9 7-13Z', '#2f9a62', O, 2.500, [38, 32, 32]], ['M21 34h22v15H21Z', CREMA, O, 2, [38, 32, 32]], ['M28 3h8v6h-8Z', ORO, O, 2, [38, 32, 32]]] },
  bomba: { fondo: '#ff9a2e', t: [['M40 21l6 6', null, '#2a2530', 11], [circulo(27, 38, 20), '#2a2530', O, 2], ['M45 20c4-6 8-4 10-9', null, '#fff0c4', 4], [estrella(56, 9, 9, 3.800, 6), '#fff6d0', '#c2300e', 1.500], ['M15 34a13 13 0 0 1 9-9', null, '#9a90a8', 4]] },
  duelo: { fondo: '#7c1f4c', t: [...ESPADA.map(x => [...x, [44, 32, 34]]), ...ESPADA.map(x => [...x, [-44, 32, 34]])] },
  todos: { fondo: '#17727c', t: [[VASO, CREMA, O, 2.500, [17, 19, 40]], ['M-8.700-4h17.400l-2.400 19h-12.600Z', '#e9862b', O, 2, [17, 19, 40]], [VASO, CREMA, O, 2.500, [-17, 45, 40]], ['M-8.700-4h17.400l-2.400 19h-12.600Z', '#e9862b', O, 2, [-17, 45, 40]], [estrella(32, 13, 11, 4, 8), '#ffe08a']] },
  reparte: { fondo: '#c2487f', t: [['M21 21h22l-4 32H25Z', CREMA, O, 2.500], ['M22.500 33h19l-2.500 20H25Z', '#e9862b', O, 2], ['M16 37H4M9.500 31L4 37l5.500 6M48 37h12M54.500 31L60 37l-5.500 6M32 15V5M26.500 10L32 4.500l5.500 5.500', null, '#fff3dc', 4.500]] },
  milagro: { fondo: '#79bdf0', t: [['M32 4l23 8.500V30c0 15-10 24-23 30C19 54 9 45 9 30V12.500Z', ORO, O, 2.500], ['M32 11.500l16 6V30c0 11-7 17-16 22-9-5-16-11-16-22V17.500Z', '#fffaf0'], ['M28.500 19h7v8h8v7h-8v11h-7V34h-8v-7h8Z', '#e0922a']] },
  maldicion: { fondo: '#2b1038', t: [['M32 6c14 0 24 9 24 22 0 8-4 13-8 16v9a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4v-9c-4-3-8-8-8-16C8 15 18 6 32 6Z', '#f1e6f7'], [circulo(22.500, 29, 7) + circulo(41.500, 29, 7), '#2b1038'], [circulo(23.500, 30, 2.600) + circulo(40.500, 30, 2.600), '#ff5a2a'], ['M32 36l4 7h-8Z', '#2b1038'], ['M26 48v9M32 48v9M38 48v9', null, '#2b1038', 2.500]] },
  mandamiento: { fondo: '#8d7a52', t: [['M7 22a12 12 0 0 1 23.500 0V57H7Z', '#efe6d0', O, 2.500], ['M33.500 22a12 12 0 0 1 23.500 0V57H33.500Z', '#efe6d0', O, 2.500], ['M13 26h11M13 33h11M13 40h11M13 47h8M40 26h11M40 33h11M40 40h11M40 47h8', null, '#8a6f3e', 3]] },
  dilema: { fondo: '#4b2d8f', t: [['M32 15v38M20 55h24', null, ORO, 5], ['M11 24L53 13', null, ORO, 4.500], ['M11 24L5 39M11 24l6 15M53 13l-6 15M53 13l6 15', null, CREMA, 2.200], ['M3 39h16a8 8 0 0 1-16 0ZM45 28h16a8 8 0 0 1-16 0Z', ORO, O, 1.500], ['M11 25c1 4 5 6 5 10a5 5 0 0 1-10 0c0-4 4-5 5-10Z', '#ff6a1e'], [estrella(53, 22, 6.500, 2.800, 5), '#fff6d0'], [circulo(32, 18, 4.500), CREMA, O, 1.500]] },
  juntos: { fondo: '#86a02a', t: [[circulo(15, 27, 7), CREMA, O, 2.500], ['M4 53c0-11 4-17 11-17s11 6 11 17Z', '#2f6fb5', O, 2.500], [circulo(49, 27, 7), CREMA, O, 2.500], ['M38 53c0-11 4-17 11-17s11 6 11 17Z', '#c2487f', O, 2.500], [circulo(32, 19, 9), CREMA, O, 2.500], ['M17 58c0-17 5-27 15-27s15 10 15 27Z', '#d6452b', O, 2.500]] },
  traicion: { fondo: '#101a26', t: [['M29 58C6 43 4 29 9 22c6-8 16-5 20 4 4-9 14-12 20-4 5 7 3 21-20 36Z', '#d6202c', '#6d0510', 2.500], ['M14 27c1-3 4-5 7-4', null, '#ff8f86', 3.500], ...ESPADA.map(x => [...x, [225, 45, 20]]), ['M22 46c3 5 4 7 4 9a4 4 0 0 1-8 0c0-2 1-4 4-9Z', '#ff3b3b', '#6d0510', 1.500]] },
  mente: { fondo: '#b7a3e8', t: [['M18 49h28l5 10H13Z', '#7a4522', O, 2.500], [circulo(32, 29, 23), '#33257e', O, 2.500], ['M14 29c8-12 28-12 36 0-8 12-28 12-36 0Z', '#fdf1d6'], [circulo(32, 29, 7.500), '#ff8420'], [circulo(32, 29, 3.500), '#2b1038'], ['M18 17a18 18 0 0 1 8-6', null, '#fff', 3.500]] },
  escalera: { fondo: '#9fd8f7', t: [['M13 23a7 7 0 0 1 1-14 10 10 0 0 1 19-3 9 9 0 0 1 14 4.500A6.500 6.500 0 0 1 48 23Z', '#fff'], ['M18 61l7-43M46 61l-7-43', null, '#b4701c', 5.500], ['M20 51h24M21.500 41h21M23 31h18M24.500 22h15', null, '#e9a93a', 4.500]] },
  foso: { fondo: '#8a4a22', t: [['M29 6h6.500l1.500 15c11 3 21 15 23 31-9-3-16-9-21-17 0 11-3 20-8 26-6-7-8-16-8-26-4 8-11 14-19 17 2-16 13-28 23-31Z', '#ffdc4e', O, 2.500], ['M29 6h6.500l.500 5h-7.500Z', '#8a5a1a'], ['M31 26c-1 10-1 20 0 29', null, '#d9a51f', 2.500]] },
  boca: { fondo: '#1d0508', t: [['M12 22C5 15 6 8 9 3c2 7 6 10 13 12ZM52 22c7-7 6-14 3-19-2 7-6 10-13 12Z', '#f3c766'], ['M4 34C13 14 51 14 60 34 51 60 13 60 4 34Z', '#d6202c'], ['M10 34C18 21 46 21 54 34 46 51 18 51 10 34Z', '#30030a'], ['M15 29l4 11 5-14ZM49 29l-4 11-5-14ZM28 25l4 8 4-8ZM22 47l4-9 4 10.500ZM42 47l-4-9-4 10.500Z', '#fff6e2'], ['M24 45c3-5 13-5 16 0-4 3-12 3-16 0Z', '#ff7a2a']] },
  seguro: { fondo: '#fff4d6', t: [[estrella(32, 34, 28, 12.500, 5), ORO, '#b87512', 2.500], [estrella(32, 34, 15, 7, 5), '#ffe9a6']] },
  salida: { t: [['M32 6l22 24H41v28H23V30H10Z', '#fff', 'rgba(40,10,5,.55)', 2.500]] },
  subida: { t: [['M32 9l20 20-7 7-13-13-13 13-7-7ZM32 30l20 20-7 7-13-13-13 13-7-7Z', 'rgba(255,255,255,.92)']] },
  meta: { fondo: '#e9a93a', t: [['M8 52V18l13 11L32 8l11 21 13-11v34Z', '#fff6d8', O, 2.500], ['M8 52h48v6H8Z', '#fff6d8', O, 2.500], [circulo(32, 42, 5), '#a8141f']] },
  carcel: { fondo: '#5c0912', t: [['M8 8h48v48H8Z', '#ff7a1e'], ['M8 8h48v48H8Z', null, '#e8c88a', 6], ['M20 8v48M32 8v48M44 8v48', null, '#e8c88a', 5]] },
  comida: { fondo: '#a01019', t: [['M9 26a23 22 0 0 1 46 0v5H9Z', '#ffd35c', O, 2.500], ['M9 40h46v3a20 15 0 0 1-46 0Z', '#ffd35c', O, 2.500], ['M13 31l4.500 8 4.500-8ZM22 31l5 8 5-8ZM32 31l5 8 5-8ZM42 31l4.500 8 4.500-8Z', '#fff6e2', O, 1.500], [circulo(24, 17, 3.500), O]] },
};

/** Pinta el dibujo en un canvas, dentro de un cuadro de lado l. */
export function enLienzo(c, tipo, x, y, l) {
  c.save(); c.translate(x, y); c.scale(l / 64, l / 64); c.lineCap = c.lineJoin = 'round';
  for (const [d, f, s, g, r] of CASILLA[tipo].t) { c.save(); if (r) { c.translate(r[1], r[2]); c.rotate(r[0] * Math.PI / 180); if (r[1] === 32 && r[2] === 32) c.translate(-32, -32); } const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = g; c.stroke(p); } c.restore(); }
  c.restore();
}

// ───── Figuras: puntos (p) y huecos (h) en un cuadro de -1 a 1, con la Y hacia arriba. La aureola es un aro y se dibuja aparte.
const curva = (n, f) => Array.from({ length: n }, (_, i) => f(i / n)), ojo = (x, y, r) => curva(14, u => [x + Math.cos(u * TAU) * r, y + Math.sin(u * TAU) * r]);
const espejo = l => [...l, ...l.filter(([x]) => x).reverse().map(([x, y]) => [-x, y])]; // de abajo hacia arriba por la derecha; el otro lado sale igual
export const FIGURAS = [
  { nombre: 'Aureola', aro: true },
  { nombre: 'Cuernos', p: [[-.95, .95], [-1, .35], [-.75, -.2], [-.3, -.55], [.3, -.55], [.75, -.2], [1, .35], [.95, .95], [.72, .45], [.42, .2], [0, .1], [-.42, .2], [-.72, .45]] },
  { nombre: 'Corona', p: [[-.9, -.6], [.9, -.6], [1, .75], [.5, .15], [0, .95], [-.5, .15], [-1, .75]] },
  { nombre: 'Llama', p: [[0, -.95], [.5, -.75], [.72, -.3], [.6, .15], [.35, .45], [.3, .1], [.1, .5], [.12, 1], [-.35, .55], [-.6, .05], [-.72, -.35], [-.5, -.75]] },
  { nombre: 'Corazón', p: curva(36, u => { const a = u * TAU; return [Math.sin(a) ** 3 * .98, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.500 + .12]; }) },
  { nombre: 'Estrella', p: curva(10, u => { const a = u * TAU, r = Math.round(u * 10) % 2 ? .44 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; }) },
  { nombre: 'Rayo', p: [[.15, 1], [-.65, -.1], [-.1, -.1], [-.3, -1], [.65, .25], [.08, .25], [.5, 1]] },
  { nombre: 'Luna', p: [...curva(24, u => { const a = .95 + u * 4.55; return [Math.cos(a) * .95 + .1, Math.sin(a) * .95]; }), ...curva(20, u => { const a = 4.84 - u * 3.4; return [.55 + Math.cos(a) * .78, Math.sin(a) * .78]; })] },
  { nombre: 'Tridente', p: espejo([[.1, -1], [.1, -.15], [.62, -.06], [.8, .25], [.8, .6], [.97, .6], [.7, 1], [.43, .6], [.58, .6], [.56, .3], [.42, .12], [.1, .1], [.1, .6], [.28, .6], [0, 1]]) },
  { nombre: 'Alas', p: espejo([[0, -.38], [.14, -.62], [.34, -.5], [.36, -.36], [.56, -.36], [.6, -.18], [.78, -.12], [.8, .1], [.95, .2], [1, .85], [.72, .62], [.36, .5], [.14, .22], [0, -.06]]) },
  { nombre: 'Copa', p: espejo([[0, -1], [.48, -1], [.48, -.84], [.1, -.7], [.1, -.26], [.32, -.12], [.56, .22], [.64, .95], [0, .95]]) },
  { nombre: 'Manzana', p: [[.05, .5], [.38, .66], [.74, .54], [.9, .14], [.76, -.42], [.44, -.88], [.18, -.92], [0, -.82], [-.18, -.92], [-.44, -.88], [-.76, -.42], [-.9, .14], [-.74, .54], [-.38, .66], [-.09, .5], [-.12, .82], [-.02, 1], [.1, .96], [.02, .8]] },
  { nombre: 'Murciélago', p: espejo([[0, -.7], [.18, -.36], [.36, -.14], [.52, -.4], [.7, -.08], [1, -.3], [.94, .18], [1, .58], [.52, .38], [.28, .24], [.2, .6], [.09, .32], [0, .3]]) },
  { nombre: 'Fantasma', p: [...curva(16, u => [Math.cos(u * TAU / 2) * .72, .22 + Math.sin(u * TAU / 2) * .74]), [-.72, .22], [-.72, -.92], [-.46, -.66], [-.23, -.94], [0, -.66], [.23, -.94], [.46, -.66], [.72, -.92]], h: [ojo(-.26, .28, .14), ojo(.26, .28, .14)] },
  { nombre: 'Reloj de arena', p: espejo([[0, -1], [.66, -1], [.66, -.8], [.5, -.8], [.42, -.42], [.1, 0], [.42, .42], [.5, .8], [.66, .8], [.66, 1], [0, 1]]) },
  { nombre: 'Calavera', p: espejo([[0, -.95], [.42, -.95], [.46, -.5], [.72, -.34], [.86, .1], [.8, .48], [.56, .82], [.24, .97], [0, 1]]), h: [ojo(-.36, .1, .22), ojo(.36, .1, .22), [[0, -.12], [-.13, -.4], [.13, -.4]]] },
];
export const figura = i => { const f = FIGURAS[i] || FIGURAS[0]; return f.aro ? 'M32 18c14 0 25 6 25 14S46 46 32 46 7 40 7 32s11-14 25-14Zm0 8c-10 0-16 3-16 6s6 6 16 6 16-3 16-6-6-6-16-6Z' : [f.p, ...(f.h || [])].map(l => poli(l.map(([x, y]) => [32 + x * 26, 32 - y * 26]))).join(''); };
