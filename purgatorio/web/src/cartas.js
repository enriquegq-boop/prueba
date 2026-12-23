// Dibuja las caras de las cartas en canvas: color y, aparte, el mapa de metal para que el dorado brille en 3D.
export const CW = 640, CH = 998;
export const TINTA = {
  cielo: { claro: '#f7ecd0', oscuro: '#0e3a78', tinta: '#173a6b', brillo: '#7fb9e6' },
  tierra: { claro: '#efe4c4', oscuro: '#0f4630', tinta: '#1c4633', brillo: '#7cb069' },
  infierno: { claro: '#f3dcc2', oscuro: '#8a0612', tinta: '#7d0d18', brillo: '#f0642a' },
};
export const ORO = '#dca63c';
const P = d => new Path2D(d);
const TAU = Math.PI * 2;
// Los visores web anteriores a 2022 no traen roundRect
const redondo = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

/** Emblemas en un cuadro de 200×200 centrado en 0,0. */
const EMBLEMA = {
  cielo(c) { // sol con ojo y alas de rayos
    for (let i = 0; i < 24; i++) { c.save(); c.rotate(i * TAU / 24); c.beginPath(); const l = i % 2 ? 78 : 96; c.moveTo(-5, -52); c.quadraticCurveTo(i % 2 ? 0 : 6, -l + 18, 0, -l); c.quadraticCurveTo(i % 2 ? 0 : 2, -l + 22, 5, -52); c.fill(); c.restore(); }
    c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(0, -31, 34, 0); c.quadraticCurveTo(0, 31, -34, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
  },
  tierra(c) { // árbol con raíces dentro de un aro
    c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.stroke(); c.lineCap = 'round';
    const rama = (x, y, a, l, g, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.lineWidth = g; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (!n) { if (Y < 0) { c.beginPath(); c.ellipse(X, Y, 8, 4.4, a, 0, TAU); c.fill(); } return; } rama(X, Y, a - .5, l * .76, g * .66, n - 1); rama(X, Y, a + .5, l * .76, g * .66, n - 1); };
    rama(0, 14, -Math.PI / 2, 27, 11, 4); rama(0, 14, -Math.PI / 2 - .62, 25, 6, 3); rama(0, 14, -Math.PI / 2 + .62, 25, 6, 3);
    for (const a of [.5, 1.05, Math.PI / 2, 2.1, 2.64]) rama(0, 14, a, 24, 6, 1);
    c.lineWidth = 4; c.beginPath(); c.moveTo(-66, 22); c.quadraticCurveTo(0, 6, 66, 22); c.stroke();
  },
  infierno(c) { // llama con cuernos
    c.fill(P('M0-96C10-62 46-46 46 0 46 34 24 56 0 56-24 56-46 34-46 0-46-22-34-34-26-52-22-38-14-34-10-36-14-58-10-78 0-96Z'), 'evenodd');
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(P('M2-44C6-22 26-12 24 14 22 34 10 42 0 42-14 42-25 30-24 12-23-2-14-6-12-18-4-14-2-10 0-12-4-24-2-36 2-44Z')); c.restore();
    c.fill(P('M1-14C4 0 13 6 12 20 11 30 5 35 0 35-7 35-12 28-11 19-10 8-1 2 1-14Z'));
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.fill(P('M44 38C82 34 98-4 80-62 80-28 68-2 46 6Z')); c.restore(); }
    c.fill(P('M-58 72 58 72 40 82-40 82Z')); c.beginPath(); c.arc(0, 77, 0, 0, TAU); c.fill();
  },
};
export function emblema(c, reino, x, y, esc, color) {
  const t = document.createElement('canvas'), r = Math.ceil(200 * esc * 1.02); t.width = t.height = r; const k = t.getContext('2d');
  k.translate(r / 2, r / 2); k.scale(esc, esc); k.fillStyle = k.strokeStyle = color; EMBLEMA[reino](k); c.drawImage(t, x - r / 2, y - r / 2);
}

/** Todo lo dorado: marcos, esquinas y emblema. Se dibuja igual en color y en metal. */
function dorado(c, reino, color, cara) {
  c.strokeStyle = c.fillStyle = color; c.lineJoin = 'round';
  const marco = (m, g, r) => { c.lineWidth = g; c.beginPath(); redondo(c, m, m, CW - 2 * m, CH - 2 * m, r); c.stroke(); };
  marco(24, 7, 30); marco(40, 2.5, 20);
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    c.save(); c.translate(sx > 0 ? 40 : CW - 40, sy > 0 ? 40 : CH - 40); c.scale(sx, sy);
    if (reino === 'cielo') { c.beginPath(); c.moveTo(0, 0); c.lineTo(58, 0); c.arc(0, 0, 58, 0, Math.PI / 2); c.closePath(); c.fill(); c.lineWidth = 3; for (let i = 1; i < 8; i++) { const a = i * Math.PI / 16; c.beginPath(); c.moveTo(Math.cos(a) * 66, Math.sin(a) * 66); c.lineTo(Math.cos(a) * (i % 2 ? 84 : 94), Math.sin(a) * (i % 2 ? 84 : 94)); c.stroke(); } }
    if (reino === 'tierra') { c.lineWidth = 4; c.beginPath(); c.moveTo(6, 92); c.bezierCurveTo(10, 44, 44, 10, 92, 6); c.stroke(); for (const [x, y, a] of [[14, 62, -.9], [27, 36, -.4], [36, 27, -1.2], [62, 14, -.65], [20, 82, .4], [82, 20, -2]]) { c.beginPath(); c.ellipse(x + 8, y + 8, 13, 5.5, a + 1.5, 0, TAU); c.fill(); } }
    if (reino === 'infierno') { c.fill(P('M0 0H88C64 6 60 18 66 32 50 22 44 28 46 46 28 44 22 50 32 66 18 60 6 64 0 88Z')); }
    c.restore();
  }
  if (cara === 'dorso') { emblema(c, reino, CW / 2, CH / 2, 2.15, color); c.lineWidth = 3; for (const y of [212, CH - 212]) { c.beginPath(); c.moveTo(CW / 2 - 120, y); c.lineTo(CW / 2 - 16, y); c.moveTo(CW / 2 + 16, y); c.lineTo(CW / 2 + 120, y); c.stroke(); c.save(); c.translate(CW / 2, y); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore(); } }
  else { emblema(c, reino, CW / 2, CH - 124, .66, color); c.lineWidth = 3; c.beginPath(); c.moveTo(96, CH - 124); c.lineTo(CW / 2 - 84, CH - 124); c.moveTo(CW / 2 + 84, CH - 124); c.lineTo(CW - 96, CH - 124); c.stroke(); }
}
const lienzo = () => { const t = document.createElement('canvas'); t.width = CW; t.height = CH; return [t, t.getContext('2d')]; };

/** Corta en renglones. Donde el texto trae un salto empieza otro párrafo, con un renglón vacío antes. */
const partir = (c, texto, ancho) => texto.split('\n').flatMap((x, i) => { const l = i ? [''] : []; let a = ''; for (const p of x.split(/\s+/)) { const b = a ? a + ' ' + p : p; if (a && c.measureText(b).width > ancho) { l.push(a); a = p; } else a = b; } if (a) l.push(a); return l; });
const AIRE = .5, filas = l => l.reduce((s, x) => s + (x ? 1 : AIRE), 0); // lo que ocupa el renglón vacío
/** Reparte el texto en renglones parecidos, para que no quede una palabra suelta al final. */
function ajustar(c, texto, ancho, alto) {
  for (let t = 72; t >= 26; t -= 2) { c.font = `600 ${t}px Grenze`; let l = partir(c, texto, ancho); if (filas(l) * t * 1.14 > alto || l.some(x => c.measureText(x).width > ancho)) continue; for (let a = ancho * .95; a > ancho * .6; a -= 12) { const m = partir(c, texto, a); if (m.length > l.length) break; l = m; } return [t, l]; }
  c.font = '600 26px Grenze'; return [26, partir(c, texto, ancho)];
}

/** cara: 'pregunta' | 'reto' | 'dorso' */
export function pintar(reino, cara, { titulo, texto, propia } = {}) {
  const [t, c] = lienzo(), k = TINTA[reino], claro = cara === 'pregunta', fondo = claro ? k.claro : k.oscuro, tinta = claro ? k.tinta : '#fff3dc';
  c.fillStyle = fondo; c.fillRect(0, 0, CW, CH);
  const g = c.createRadialGradient(CW / 2, CH * .42, 60, CW / 2, CH / 2, CH * .66); g.addColorStop(0, claro ? 'rgba(255,255,255,.35)' : k.brillo + '30'); g.addColorStop(1, claro ? k.brillo + '40' : 'rgba(0,0,0,.34)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
  c.save(); c.globalAlpha = claro ? .1 : .13; c.strokeStyle = claro ? k.tinta : '#fff3dc'; c.lineWidth = 2; // trama grabada de cada reino
  if (reino === 'cielo') for (let i = 0; i < 64; i++) { const a = i * TAU / 64; c.beginPath(); c.moveTo(CW / 2 + Math.cos(a) * 150, CH * .45 + Math.sin(a) * 150); c.lineTo(CW / 2 + Math.cos(a) * 900, CH * .45 + Math.sin(a) * 900); c.stroke(); }
  if (reino === 'tierra') for (let i = 0; i < 26; i++) { c.beginPath(); for (let x = 0; x <= CW; x += 16) { const y = 40 + i * 38 + Math.sin(x / 90 + i * .7) * 13 + Math.sin(x / 41 + i) * 4; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  if (reino === 'infierno') for (let i = 0; i < 17; i++) { c.beginPath(); for (let y = CH; y >= 0; y -= 16) { const x = 20 + i * 38 + Math.sin(y / 52 + i * 1.7) * 17 * (y / CH + .3); y === CH ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
  c.restore();
  dorado(c, reino, ORO, cara);
  if (cara === 'dorso') return t;
  c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let tt = 104; do c.font = `600 ${tt -= 4}px "Grenze Gotisch"`; while (c.measureText(titulo).width > CW - 170); c.fillText(titulo, CW / 2, 172);
  const [px, l] = ajustar(c, texto, CW - 136, 560), p = l.map((s, i) => l.slice(0, i + 1).filter(x => !x).length), oro = !p[p.length - 1] ? -1 : titulo === 'Duelo' ? 0 : 1; let y = 500 - (filas(l) - 1) * px * .57 + px * .3;
  c.font = `600 ${px}px Grenze`; l.forEach((s, i) => { c.fillStyle = p[i] === oro && !claro ? '#ffd77f' : tinta; c.fillText(s, CW / 2, y); y += px * 1.14 * (s ? 1 : AIRE); }); c.fillStyle = tinta; // va dorado lo que cuesta, o quiénes se enfrentan
  if (propia) { c.font = '500 26px Grenze'; c.globalAlpha = .8; c.fillText('carta de la casa', CW / 2, 218); }
  return t;
}
const metales = {};
export function metal(reino, cara) {
  const k = reino + (cara === 'dorso' ? 'd' : 'f'); if (metales[k]) return metales[k];
  const [t, c] = lienzo(); c.fillStyle = 'rgb(0,190,0)'; c.fillRect(0, 0, CW, CH); dorado(c, reino, 'rgb(0,72,235)', cara); return metales[k] = t;
}
