// El tablero del parqués en 3D: una isla que flota entre el cielo y el infierno. Las reglas viven en parques.js; aquí solo se ve y se mueve.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { medida, lugar } from './parques.js'; import { CASILLA, FIGURAS, enLienzo } from './casillas.js';
import { E, TAU, lerp, lim, oro, lam, varios, mat4, textura, forra, brillo, blob } from './escena.js'; import { LAVA, lavas } from './fondos.js';

const CX = 20, PISO = .2, LADO = .47; // dónde flota, altura de las casillas y mitad de su lado
const V = (x, y, z) => new T.Vector3(x, y, z), lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const VERTJ = 'varying vec2 p; uniform vec2 o; void main(){p=position.xy*1.7+o; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
let sem = 77; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, ent = (a, b) => a + az() * (b - a);

const gPeon = new T.LatheGeometry([[0, 0], [.35, 0], [.37, .07], [.33, .15], [.19, .27], [.14, .46], [.15, .54], [.24, .58], [.24, .63], [.13, .67], [.2, .76], [.215, .85], [.18, .95], [.1, 1.01], [0, 1.03]].map(p => new T.Vector2(...p)), 28);
const gAro = new T.TorusGeometry(.345, .035, 8, 32).rotateX(Math.PI / 2), gSombra = new T.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
const gFigura = FIGURAS.map(f => { if (f.aro) return new T.TorusGeometry(.27, .062, 10, 32).rotateX(1.2).translate(0, .3, 0); const v = l => l.map(([x, y]) => new T.Vector2(x * .3, y * .3)), s = new T.Shape(v(f.p)); s.holes = (f.h || []).map(l => new T.Path(v(l))); return new T.ExtrudeGeometry(s, { depth: .09, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 4 }).translate(0, .32, -.045); });
const vivo = new T.MeshStandardMaterial({ color: '#ffc94a', metalness: .55, roughness: .3, emissive: '#8a5208', emissiveIntensity: .75 }); // el oro liso se ve negro cuando refleja sombra
const mLlama = (() => {
  const [c, x] = lienzo(128, 192); for (const [k, col] of [[1, 'rgba(255,92,16,.55)'], [.72, 'rgba(255,150,30,.85)'], [.44, 'rgba(255,240,170,1)']]) { x.save(); x.translate(64, 176); x.scale(k, k); x.shadowBlur = 16; x.shadowColor = x.fillStyle = col; x.fill(new Path2D('M0 0C-38 0-48-34-34-66-28-84-14-92-14-116-14-134-6-150 4-160 4-136 30-116 38-86 48-48 36 0 0 0Z')); x.restore(); }
  return new T.SpriteMaterial({ map: textura(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
})(), mResplandor = new T.MeshBasicMaterial({ map: brillo, color: '#ff7a1e', transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending });
const brinco = t => Math.sin(t * Math.PI);

export class Tablero {
  constructor(esc) {
    this.esc = esc; esc.tablero = this; this.g = new T.Group(); this.g.position.set(CX, 0, 0); this.base = new T.Group(); this.giro = new T.Group(); this.base.add(this.giro); this.g.add(this.base); this.g.visible = false; esc.s.add(this.g);
    this.incl = 1.1; this.vuelta = 0; this.fichas = new Map(); this.jaulas = new Map(); this.fuegos = []; this.marcas = []; this.mira = null; this.sigue = null; this.firma = ''; this.lava = { value: 0 }; this.hacerDados(); this.hacerMarcas(); this.hacerConfeti();
  }
  // ───── Medidas
  /** Según cuántos brazos haya: centro (ap), largo (R), isla (Ra a los lados, Rb de frente), cielo (rc) y cárceles (de radio rj, a Rj del centro). */
  medidas(N) {
    const m = this.m = medida(N), a = Math.PI / N, s = Math.sin(a), q = Math.tan(a), ap = this.ap = 1.5 / Math.tan(m.E ? a / 2 : a), R = this.R = ap + m.L; this.Ra = this.Rb = R + .95; this.rc = ap; this.alto = .5;
    if (m.E) { this.rj = N < 3 ? 1.6 : 2.3; this.Rj = ap + 1.4 + this.rj; if (N < 3) this.Ra = this.Rj + this.rj + .75; } // donde faltaría un brazo
    else if (N < 9) { this.Rj = (this.Rb + 1.5) / (1 + s); this.rj = Math.min(2.05, this.Rj * s - 1.8); } // por fuera, entre brazo y brazo
    else { this.rj = (1.25 - .3 * q) / (1 + q); this.Rj = (ap - this.rj - .3) / Math.cos(a); this.rc = this.Rj - this.rj - .35; } // ya no caben: van por dentro, rodeando el cielo
    this.dado = Math.min(1.9, .58 + this.rc * .32);
  }
  /** Puntos del borde de la isla. */
  orilla(n, f = 1, y = 0) { return Array.from({ length: n }, (_, i) => V(Math.sin(i / n * TAU) * this.Ra * f, y, Math.cos(i / n * TAU) * this.Rb * f)); }
  sitio(fila, carril, k) { const m = this.m, a = k * TAU / m.N, r = this.ap + .5 + fila; return { x: Math.sin(a) * r + Math.cos(a) * carril, z: Math.cos(a) * r - Math.sin(a) * carril, a }; }
  losa(i) { const { A, L } = this.m, k = Math.floor(i / A), j = i % A; return j < L ? this.sitio(j, -1, k) : j === L ? this.sitio(L - 1, 0, k) : j <= 2 * L ? this.sitio(2 * L - j, 1, k) : this.sitio(0, j - 2 * L - 2, k + .5); }
  carcel(k) { const a = (k + .5) * TAU / this.m.N; return { x: Math.sin(a) * this.Rj, z: Math.cos(a) * this.Rj, a }; }
  /** Dónde se para una ficha: la n de las que comparten ese sitio. */
  punto(k, p, n = 0, de = 1) {
    const m = this.m, junto = r => de < 2 ? [0, 0] : [Math.cos(n / de * TAU + .6) * r, Math.sin(n / de * TAU + .6) * r];
    if (p < 0) { const c = this.carcel(k), [x, z] = junto(this.rj * .46); return V(c.x + x, .1, c.z + z); }
    if (p >= m.meta) { const a = k * TAU / m.N, r = this.rc * .8, l = (n - (de - 1) / 2) * .5; return V(Math.sin(a) * r + Math.cos(a) * l, this.alto, Math.cos(a) * r - Math.sin(a) * l); }
    const s = p >= m.T ? this.sitio(m.L - 2 - (p - m.T), 0, k) : this.losa(lugar(m, k, p)), [x, z] = junto(.25); return V(s.x + x, PISO, s.z + z);
  }
  /** Qué fichas comparten cada sitio. */
  corros(fichas) { const m = this.m, g = {}; for (const f of fichas) { const l = lugar(m, f.k, f.p); (g[l >= 0 ? 'l' + l : `${f.k}·${f.p < 0 ? 'c' : f.p}`] ||= []).push(f); } return Object.values(g); }

  // ───── Construcción
  montar(v) {
    const t = v.tab, nombres = t.casas.map(c => c.nombre || v.gente.find(p => p.id === c.ids[0])?.nombre || ''), firma = JSON.stringify([t.N, t.casillas, t.casas.map(c => [c.k, c.color, c.figura]), t.fichas.map(f => f.i), nombres]);
    this.g.visible = true; if (firma === this.firma) return; this.firma = firma; this.giro.traverse(o => { if (o.userData.propio) { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (!m.map?.fija) m.map?.dispose(); m.dispose(); } } }); this.giro.clear(); this.fichas.clear(); this.jaulas.clear(); this.fuegos = [];
    this.medidas(t.N); const m = this.m; sem = 77;
    this.isla(t); this.casillas(t); this.paraiso(); if (m.E) this.braseros(); for (let k = 0; k < m.N; k++) this.calabozo(k, t.casas.findIndex(c => c.k === k), t, nombres);
    for (const f of t.fichas) { const c = t.casas.find(x => x.k === f.k), o = this.hacerFicha(c.color, c.figura); this.fichas.set(f.i, o); this.giro.add(o); }
  }
  suya(o) { o.userData.propio = true; return o; }
  isla(t) {
    const { m, ap, Ra, Rb } = this, f = Ra / Rb, [c, x] = lienzo(1024), e = 512 / Rb; x.translate(512, 512); x.scale(e / f, e);
    const g = x.createRadialGradient(0, 0, ap * .6, 0, 0, Rb); [[0, '#ffe6a0'], [.12, '#d98a3c'], [.34, '#7d3320'], [.7, '#431511'], [1, '#22090b']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(-Rb, -Rb, Rb * 2, Rb * 2);
    x.lineCap = 'round'; for (const [w, col] of [[.16, 'rgba(255,90,20,.28)'], [.05, 'rgba(255,170,70,.85)']]) { sem = 31; x.strokeStyle = col; x.lineWidth = w; for (let i = 0; i < 26; i++) { let a = ent(0, TAU), r = Rb; x.beginPath(); x.moveTo(Math.sin(a) * r * f, Math.cos(a) * r); for (let j = 0; j < 5; j++) { a += ent(-.09, .09); r -= ent(.15, .5); x.lineTo(Math.sin(a) * r * f, Math.cos(a) * r); } x.stroke(); } }
    for (let k = 0; k < m.N; k++) { x.save(); x.rotate(-k * TAU / m.N); x.fillStyle = '#2a0c0c'; x.strokeStyle = '#d9a441'; x.lineWidth = .09; x.beginPath(); x.rect(-1.56, ap - .3, 3.12, m.L + .37); x.fill(); x.stroke(); if (m.E) { x.rotate(-Math.PI / m.N); x.beginPath(); x.rect(-1.56, ap - .3, 3.12, 1.37); x.fill(); x.stroke(); } x.restore(); const j = this.carcel(k); x.fillStyle = 'rgba(10,0,2,.6)'; x.beginPath(); x.arc(j.x, j.z, this.rj + .34, 0, TAU); x.fill(); x.lineWidth = .06; x.stroke(); }
    x.lineWidth = .07; x.strokeStyle = '#d9a441'; for (const [w, q] of [[.07, .972], [.03, .945]]) { x.lineWidth = w; x.beginPath(); x.ellipse(0, 0, Ra * q, Rb * q, 0, 0, TAU); x.stroke(); }
    const roca = c => this.esc.fondo.viste(lam(c), 'roca', '#a8705c');
    const suelo = this.suya(new T.Mesh(new T.CircleGeometry(Rb, 72).rotateX(-Math.PI / 2).scale(f, 1, 1), new T.MeshLambertMaterial({ map: textura(c) }))), borde = this.suya(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(this.orilla(36), true), 96, .19, 10, true), oro.clone())), canto = this.suya(new T.Mesh(new T.CylinderGeometry(Rb, Rb - .55, 1, 60, 1, true).translate(0, -.5, 0).scale(f, 1, 1), roca('#5a2016')));
    forra(canto.geometry, 9, .5); const gr = new T.ConeGeometry(Rb - .5, 7.5, 26, 5).rotateX(Math.PI).translate(0, -4.7, 0), p = gr.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = Math.sin(X * 2.1 + Y * 3.3) * Math.cos(Z * 2.7 - Y); if (Y < -1) p.setXYZ(i, X * (1 + n * .2), Y + n * .5, Z * (1 + n * .2)); } gr.scale(f, 1, 1).computeVertexNormals();
    const picos = []; for (let i = 0; i < 54; i++) { const a = i / 54 * TAU + ent(-.05, .05), r = ent(Rb * .7, Rb - .7), l = ent(1, 3.2); picos.push(mat4(Math.sin(a) * r * f, -.8 - l / 2, Math.cos(a) * r, ent(.28, .62), l, ent(.28, .62), Math.PI, 0, 0)); }
    this.giro.add(suelo, borde, canto, this.suya(new T.Mesh(forra(gr, 5, 1.6), roca('#43140f'))), this.suya(varios(forra(new T.ConeGeometry(1, 1, 7), .5, .6), roca('#5b2016'), picos)));
  }
  casillas(t) {
    const m = this.m, claves = [...new Set(t.casillas.filter(x => x !== 'salida'))], celdas = new Map(), l = 256, q = Math.ceil(Math.sqrt(claves.length + 2 * m.N)), [c, x] = lienzo(l * q), de = k => t.casas.find(q => q.k === k)?.color || '#5b3a2c';
    const celda = (clave, tipo, fondo) => { const n = celdas.size, X = n % q * l, Y = Math.floor(n / q) * l; celdas.set(clave, [X / (l * q), 1 - (Y + l) / (l * q)]); x.fillStyle = fondo; x.fillRect(X, Y, l, l); const g = x.createLinearGradient(X, Y, X, Y + l); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = g; x.fillRect(X, Y, l, l); x.strokeStyle = 'rgba(255,240,205,.5)'; x.lineWidth = 7; x.strokeRect(X + 12, Y + 12, l - 24, l - 24); enLienzo(x, tipo, X + l * .115, Y + l * .115, l * .77); };
    for (const k of claves) celda(k, k, CASILLA[k].fondo); for (let k = 0; k < m.N; k++) { celda('salida' + k, 'salida', de(k)); celda('subida' + k, 'subida', de(k)); }
    const pos = [], nor = [], uv = [], col = [], idx = [], w = 1 / q, b = w * .024, H = LADO, abajo = -.04; this.losas = [];
    const pon = (s, clave) => {
      const [u0, v0] = celdas.get(clave), C = Math.cos(s.a), S = Math.sin(s.a), cara = (pts, n, uvs, tono) => { const o = pos.length / 3; pts.forEach(([X, Y, Z], i) => { pos.push(s.x + C * X + S * Z, Y, s.z - S * X + C * Z); nor.push(C * n[0] + S * n[2], n[1], -S * n[0] + C * n[2]); uv.push(...uvs[i]); col.push(tono, tono, tono); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      this.losas.push({ ...s, v: pos.length / 3 }); const q = [u0 + w * .1, v0 + w * .1], lados = [q, q, q, q]; cara([[-H, PISO, H], [H, PISO, H], [H, PISO, -H], [-H, PISO, -H]], [0, 1, 0], [[u0 + b, v0 + b], [u0 + w - b, v0 + b], [u0 + w - b, v0 + w - b], [u0 + b, v0 + w - b]], 1);
      cara([[-H, abajo, H], [H, abajo, H], [H, PISO, H], [-H, PISO, H]], [0, 0, 1], lados, .5); cara([[H, abajo, -H], [-H, abajo, -H], [-H, PISO, -H], [H, PISO, -H]], [0, 0, -1], lados, .5); cara([[H, abajo, H], [H, abajo, -H], [H, PISO, -H], [H, PISO, H]], [1, 0, 0], lados, .42); cara([[-H, abajo, -H], [-H, abajo, H], [-H, PISO, H], [-H, PISO, -H]], [-1, 0, 0], lados, .42);
    };
    t.casillas.forEach((k, i) => pon(this.losa(i), k === 'salida' ? 'salida' + Math.floor(i / m.A) : k)); for (let k = 0; k < m.N; k++) for (let i = 0; i < m.L - 1; i++) pon(this.sitio(m.L - 2 - i, 0, k), 'subida' + k);
    const g = new T.BufferGeometry(); for (const [n, a, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, q)); g.setIndex(idx); this.piso = this.suya(new T.Mesh(g, new T.MeshLambertMaterial({ map: textura(c), vertexColors: true }))); this.piso.frustumCulled = false; this.giro.add(this.piso);
  }
  /** Sube o baja una casilla. */
  alza(i, y) { const q = this.losas[i]; if (!q) return; const a = this.piso.geometry.attributes.position; for (let j = 0; j < 20; j++) a.setY(q.v + j, ([0, 1, 2, 3, 6, 7, 10, 11, 14, 15, 18, 19].includes(j) ? PISO : -.04) + y); a.needsUpdate = true; }
  indice(k, p) { const m = this.m; return p < 0 || p >= m.meta ? -1 : p >= m.T ? m.T + k * (m.L - 1) + p - m.T : lugar(m, k, p); }
  paraiso() {
    const { rc } = this, n = this.m.E ? 2 * this.m.N : this.m.N, r = rc / Math.cos(Math.PI / n), capa = (f, y, h, mat) => { const o = this.suya(new T.Mesh(new T.CylinderGeometry(r * f, r * f * 1.02, h, n).rotateY(Math.PI / n), mat)); o.position.y = y; return o; };
    const [c, x] = lienzo(512); x.translate(256, 256); const g = x.createRadialGradient(0, 0, 20, 0, 0, 256); g.addColorStop(0, '#fffdf2'); g.addColorStop(.55, '#ffe9ad'); g.addColorStop(1, '#efb94a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 256, 0, TAU); x.fill(); x.fillStyle = 'rgba(214,140,34,.55)'; for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * TAU / 24); x.beginPath(); x.moveTo(-9, -96); x.lineTo(0, i % 2 ? -168 : -224); x.lineTo(9, -96); x.fill(); x.restore(); } x.strokeStyle = '#c98a22'; x.lineWidth = 7; for (const q of [84, 238]) { x.beginPath(); x.arc(0, 0, q, 0, TAU); x.stroke(); }
    const sol = this.suya(new T.Mesh(new T.CircleGeometry(rc * .93, 48).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: textura(c) }))); sol.position.y = this.alto; this.sol = sol;
    // Nubes de la foto alrededor de la meta
    const copos = [[], []]; for (let k = 0; k < n; k++) { const a = (k + .5) * TAU / n, q = r * .99; for (const d of [-.3, .3]) copos[(d > 0) ^ (k & 1)].push(Math.sin(a) * q + Math.cos(a) * d, .5 + d * .2, Math.cos(a) * q - Math.sin(a) * d); }
    const copo = copos.map((l, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l, 3)); const m = new T.PointsMaterial({ size: i ? 4.5 : 3.7, transparent: true, depthWrite: false, visible: false }); this.esc.fondo.viste(m, 'copo'); const o = this.suya(new T.Points(g, m)); o.frustumCulled = false; o.renderOrder = 2; return o; });
    const [h, y] = lienzo(4, 128), gr = y.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,236,170,0)'); gr.addColorStop(1, 'rgba(255,236,170,1)'); y.fillStyle = gr; y.fillRect(0, 0, 4, 128); this.haz = this.suya(new T.Mesh(new T.CylinderGeometry(rc * 1.05, rc * .82, 9, 40, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ map: textura(h), transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))); this.haz.position.y = this.alto;
    this.haz.material.onBeforeCompile = q => { // la luz se desvanece hacia los lados, sin borde de tubo
      q.vertexShader = 'varying vec3 vN, vO;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalMatrix * normal; vO = mvPosition.xyz;');
      q.fragmentShader = 'varying vec3 vN, vO;\n' + q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat ca = dot(normalize(vN), normalize(vO)); diffuseColor.a *= ca * ca * 1.25;');
    };
    this.giro.add(capa(1, .12, .28, lam('#c98a22')), capa(.965, .36, .26, lam('#fff3d2', { emissive: '#6b4a12', emissiveIntensity: .35 })), sol, this.haz, ...copo);
  }
  /** Con dos o tres brazos queda mucha roca libre: ahí arden unos braseros. */
  braseros() {
    const { m } = this, l = Array.from({ length: m.N * 2 }, (_, i) => this.sitio(m.N < 3 ? 3.5 : 3.9, (i % 2 * 2 - 1) * (m.N < 3 ? 3.35 : 4), i >> 1)), copa = new T.LatheGeometry([[0, 0], [.6, 0], [.62, .12], [.34, .22], [.24, .62], [.3, .74], [.62, .92], [.7, 1.12], [.58, 1.12], [.46, 1], [0, .98]].map(p => new T.Vector2(...p)), 9);
    this.giro.add(this.suya(varios(copa, lam('#7a3a22'), l.map((q, i) => mat4(q.x, 0, q.z, 1.05, 1, 1.05, 0, i, 0)))), this.suya(varios(new T.TorusGeometry(.67, .06, 6, 20).rotateX(Math.PI / 2).translate(0, 1.12, 0), oro.clone(), l.map(q => mat4(q.x, 0, q.z, 1.05)))));
    this.fuegos = l.map((q, i) => { const luz = new T.Mesh(gSombra, mResplandor), s = new T.Sprite(mLlama); luz.position.set(q.x, .03, q.z); luz.scale.setScalar(4.2); s.center.set(.5, .1); s.position.set(q.x, 1.02, q.z); s.renderOrder = 3; s.fase = i * 2.4; this.giro.add(luz, s); return s; });
  }
  calabozo(k, i, t, nombres) {
    const c = this.carcel(k), g = new T.Group(), r = this.rj; g.position.set(c.x, 0, c.z); g.rotation.y = c.a; this.giro.add(g); const usada = i >= 0, color = usada ? t.casas[i].color : '#4a2a20';
    const fondo = this.suya(new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), usada ? new T.ShaderMaterial({ vertexShader: VERTJ.replace('position.xy', 'position.xz'), fragmentShader: LAVA, uniforms: { ...lavas, t: this.lava, o: { value: new T.Vector2(k * 7, k * 3) } } }) : lam('#1a0708'))); fondo.position.y = .04;
    const aro = this.suya(new T.Mesh(new T.TorusGeometry(r + .1, .15, 10, 48).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color, roughness: .35, metalness: .1, emissive: color, emissiveIntensity: usada ? .25 : 0 }))); aro.position.y = .1; g.add(fondo, aro); if (!usada) return;
    const jaula = new T.Group(), n = Math.round(4 + r * 6), h = 1.55; jaula.add(this.suya(varios(new T.CylinderGeometry(.04, .05, h, 6), oro.clone(), Array.from({ length: n }, (_, j) => mat4(Math.sin(j / n * TAU) * r * .96, h / 2, Math.cos(j / n * TAU) * r * .96, 1)))), this.suya(new T.Mesh(new T.TorusGeometry(r * .96, .065, 8, 40).rotateX(Math.PI / 2).translate(0, h, 0), oro.clone()))); g.add(jaula);
    const [e, x] = lienzo(512, 128); let txt = nombres[i], q = 78; x.textAlign = 'center'; x.textBaseline = 'middle'; do x.font = `700 ${q -= 2}px Grenze`; while (x.measureText(txt).width > 420 && q > 44); while (x.measureText(txt).width > 420) txt = txt.slice(0, -2) + '…'; const w = x.measureText(txt).width + 64; x.fillStyle = color; x.strokeStyle = '#ffe3a0'; x.lineWidth = 6; x.beginPath(); x.moveTo(256 - w / 2 + 50, 14); x.arc(256 + w / 2 - 50, 64, 50, -Math.PI / 2, Math.PI / 2); x.arc(256 - w / 2 + 50, 64, 50, Math.PI / 2, Math.PI * 1.5); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff8e8'; x.fillText(txt, 256, 68);
    const cartel = this.suya(new T.Sprite(new T.SpriteMaterial({ map: textura(e), depthTest: false, transparent: true }))); cartel.renderOrder = 6; cartel.position.set(0, .2, r + .1); g.add(cartel); this.jaulas.set(k, { g, jaula, aro, cartel });
  }
  hacerFicha(color, fig) {
    const o = new T.Group(), c = new T.Color(color), cuerpo = this.suya(new T.Mesh(gPeon.clone(), new T.MeshStandardMaterial({ color: c, roughness: .3, metalness: .1, envMapIntensity: 1.5, emissive: c.clone().multiplyScalar(.28) }))), aro = new T.Mesh(gAro, vivo), s = new T.Mesh(gFigura[fig] || gFigura[0], vivo), som = new T.Mesh(gSombra, blob); aro.position.y = .07; s.position.y = 1; s.rotation.order = 'YXZ'; som.position.y = .015; som.renderOrder = 1; o.add(cuerpo, aro, s, som); o.simbolo = s; o.cuerpo = cuerpo; o.sombra = som; return o;
  }
  hacerDados() {
    const puntos = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    const cara = n => { const [c, x] = lienzo(128); x.fillStyle = '#fff6e0'; x.fillRect(0, 0, 128, 128); if (n === 1) enLienzo(x, 'infierno', 30, 28, 68); else for (const [a, b] of puntos[n]) { x.fillStyle = '#a8141f'; x.beginPath(); x.arc(64 + a * 31, 64 + b * 31, 13, 0, TAU); x.fill(); } return new T.MeshStandardMaterial({ map: textura(c), roughness: .28, metalness: .02, envMapIntensity: 1.2, emissive: '#5a4a30', emissiveIntensity: .35 }); };
    const mats = [3, 4, 1, 6, 2, 5].map(cara), geo = new RoundedBoxGeometry(1, 1, 1, 3, .15), normal = { 1: V(0, 1, 0), 6: V(0, -1, 0), 3: V(1, 0, 0), 4: V(-1, 0, 0), 2: V(0, 0, 1), 5: V(0, 0, -1) };
    this.dados = [0, 1].map(() => { const o = new T.Mesh(geo, mats), s = new T.Mesh(new T.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), blob); o.visible = s.visible = false; o.sombra = s; this.base.add(o, s); return o; }); this.caraArriba = (n, giro) => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), giro).multiply(new T.Quaternion().setFromUnitVectors(normal[n], V(0, 1, 0)));
  }
  hacerMarcas() {
    const [a, x] = lienzo(128); const g = x.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(.62, 'rgba(255,226,130,.95)'); g.addColorStop(1, 'rgba(255,200,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.texAro = textura(a); this.texNum = {};
    for (let i = 0; i < 12; i++) { const o = new T.Group(), aro = new T.Mesh(new T.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.texAro, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), n = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); aro.position.y = PISO + .16; aro.renderOrder = 2; n.renderOrder = 7; o.add(aro, n); o.aro = aro; o.num = n; o.visible = false; this.marcas.push(o); }
    this.turnos = Array.from({ length: 4 }, () => { const o = new T.Mesh(new T.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.texAro, color: '#fff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.visible = false; o.renderOrder = 2; return o; });
  }
  numero(n) { return this.texNum[n] ||= (() => { const [c, x] = lienzo(128); x.fillStyle = '#ffd35c'; x.strokeStyle = '#7d1a10'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 56, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#5a1008'; x.font = '700 78px Grenze'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 69); return textura(c); })(); }
  hacerConfeti() { const n = 150, m = this.confeti = new T.InstancedMesh(new T.PlaneGeometry(.34, .2), new T.MeshBasicMaterial({ side: T.DoubleSide }), n); const c = new T.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#ffd35c', '#d6452b', '#2f6fb5', '#fff3dc', '#2f8a5b', '#c2487f'][i % 6])); m.frustumCulled = false; m.visible = false; m.v = []; this.esc.s.add(m); }

  // ───── Cámara
  /** Rectángulo en pantalla de unos puntos del tablero, con la inclinación y el giro que se pidan. */
  caja(pts, incl, vuelta) { const c = Math.cos(vuelta), s = Math.sin(vuelta), a = Math.cos(incl), b = Math.sin(incl); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = -1e9; for (const p of pts) { const x = p.x * c + p.z * s, z = -p.x * s + p.z * c, y = p.y * a - z * b, Z = p.y * b + z * a; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z1 = Math.max(z1, Z); } return { x: CX + (x0 + x1) / 2, y: (y0 + y1) / 2, an: x1 - x0, al: y1 - y0, z: z1 }; }
  encuadre() { return this.mira ? this.mira() : this.esc.marco(CX, 0, 18, 17); }
  /** Lleva la cámara a mirar unos puntos, inclinando y girando el tablero a la vez. */
  mirar(pts, { incl = 1.1, vuelta = this.vuelta, aire = 1.6, min = 7, dur = .9 } = {}) {
    let b = vuelta; while (b - this.vuelta > Math.PI) b -= TAU; while (b - this.vuelta < -Math.PI) b += TAU; const c = this.caja(pts, incl, b), i0 = this.incl, v0 = this.vuelta, n = this.vira = {}; this.sigue = null;
    this.mira = () => { const v = this.esc.marco(c.x, c.y, Math.max(min, c.an + aire), Math.max(min * .8, c.al + aire)); v.z += c.z * .8; return v; }; const f = this.mira(), v = this.esc.vista; if (this.esc.donde === 'tablero' && Math.abs(i0 - incl) + Math.abs(v0 - b) + Math.abs(v.x - f.x) + Math.abs(v.y - f.y) + Math.abs(v.z - f.z) < .05) return Promise.resolve();
    this.esc.anim(dur, q => { if (this.vira !== n) return; this.incl = lerp(i0, incl, q); this.vuelta = lerp(v0, b, q); }); return this.esc.ir('tablero', dur, f);
  }
  de(k) { return -k * TAU / this.m.N; }
  todo(k, dur = 1.1, incl = 1.12) { return this.mirar(this.orilla(24), { vuelta: k == null ? this.vuelta : this.de(k), incl, aire: .35, dur }); }
  /** Sigue de cerca a una ficha mientras camina. */
  seguir(i, ancho = 8.5, incl = .9) { const n = this.vira = {}, a = this.incl; this.esc.viaje = n; this.esc.donde = 'tablero'; this.sigue = { i, ancho }; this.esc.anim(.6, q => { if (this.vira === n) this.incl = lerp(a, incl, q); }); }
  /** El dedo gira e inclina el tablero. */
  arrastrar(dx, dy) { this.vira = {}; this.vuelta += dx * .007; this.incl = lim(this.incl + dy * .005, .45, 1.5); }
  mundo(p) { this.g.updateMatrixWorld(true); return this.giro.localToWorld(p.clone()); }
  enPantalla(p) { const e = this.esc, v = this.mundo(p).project(e.cam); return [(v.x + 1) / 2 * e.w, (1 - v.y) / 2 * e.h]; }
  /** Qué hay bajo el dedo: una opción marcada, o la casilla más cercana. */
  tocar(x, y) {
    let mejor = null, d0 = 46; for (const o of this.marcas) if (o.visible) for (const h of [PISO, 1.3]) { const [a, b] = this.enPantalla(V(o.position.x, h, o.position.z)), d = Math.hypot(a - x, b - y); if (d < d0) { d0 = d; mejor = { opcion: o.opcion }; } } if (mejor) return mejor;
    d0 = 26; this.losas.forEach((q, i) => { const [a, b] = this.enPantalla(V(q.x, PISO, q.z)), d = Math.hypot(a - x, b - y); if (d < d0) { d0 = d; mejor = { losa: i }; } }); return mejor;
  }

  // ───── Estado y movimiento
  /** Deja todo donde dice el estado, sin animar. */
  poner(v) {
    this.montar(v); for (const l of this.corros(v.tab.fichas)) l.forEach((f, n) => { const o = this.fichas.get(f.i); o.position.copy(this.punto(f.k, f.p, n, l.length)); o.rotation.set(0, 0, 0); o.scale.setScalar(this.talla(l.length, f.p)); o.visible = true; }); for (const j of this.jaulas.values()) j.jaula.position.y = 0;
    const d = v.tab.dados; this.dados.forEach((o, i) => { o.visible = o.sombra.visible = !!d; if (d) { o.scale.setScalar(this.dado); o.position.set((i ? 1 : -1) * this.dado * .62, this.alto + this.dado / 2, .05 - i * .12); o.quaternion.copy(this.caraArriba(d[i], .25 - i * .6)); o.sombra.position.set(o.position.x, this.alto + .02, o.position.z); o.sombra.scale.setScalar(this.dado); } }); this.vio = v;
  }
  talla(de, p) { return (p < 0 ? Math.min(1.25, .67 + this.rj * .285) : p >= this.m.meta ? .85 : 1) * (de > 2 ? .74 : de > 1 ? .84 : 1); }
  /** Ilumina las fichas de quien juega y las casillas donde puede caer. */
  marcar(v, elegida) {
    const t = v.tab; this.marcas.forEach((o, i) => { const q = t.fase === 'mover' && t.ops[i], si = q && (elegida == null || q.i === elegida); o.visible = !!si; if (!si) return; const f = t.fichas.find(x => x.i === q.i), p = this.punto(f.k, q.p); o.position.set(p.x, 0, p.z); o.opcion = i; o.num.material.map = this.numero(q.d); o.num.material.needsUpdate = true; o.meta = q.p >= this.m.meta; if (o.parent !== this.giro) this.giro.add(o); });
    const mias = t.fase === 'tirar' || t.fase === 'mover' ? t.fichas.filter(f => f.k === t.turno && f.p < this.m.meta && (elegida == null || f.i === elegida)) : []; this.turnos.forEach((o, i) => { const f = mias[i]; o.visible = !!f; if (f) { o.ficha = this.fichas.get(f.i); if (o.parent !== this.giro) this.giro.add(o); } });
  }
  desmarcar() { for (const o of [...this.marcas, ...this.turnos]) o.visible = false; }
  chispa(p, color, f = 7, peso = .6, tam = .5) { const w = this.mundo(p); this.esc.estallar(w.x, w.y, w.z + .5, color, f, peso, tam); }

  async tirar(d) {
    const e = this.esc, s = this.dado; e.sonar('dados'); const v = this.dados.map((o, i) => { const l = i ? 1 : -1; return { o, x0: l * 1.2 + (Math.random() - .5) * 2, z0: this.Rb + 2, x1: l * s * .62, z1: .05 - i * .12, q: this.caraArriba(d[i], .25 - i * .6), eje: V(-1, (Math.random() - .5) * .9, (Math.random() - .5) * 1.2).normalize(), giros: 15 + Math.random() * 6, atr: i * .05 }; });
    const botes = [[0, .36, 0, 4.4], [.36, .64, 1.9, 0], [.64, .84, .8, 0], [.84, 1, .22, 0]]; for (const { o } of v) { o.visible = o.sombra.visible = true; o.scale.setScalar(s); }
    await e.anim(1.4, (_, k) => { for (const w of v) { const t = lim((k - w.atr) / (1 - w.atr)), z = lerp(w.z0, w.z1, 1 - (1 - t) ** 2.4), x = lerp(w.x0, w.x1, 1 - (1 - t) ** 2); let y = 0; for (const [a, b, alto, cae] of botes) if (t >= a && t <= b) { const q = (t - a) / (b - a); y = cae ? cae * (1 - q * q) : alto * 4 * q * (1 - q); } w.o.position.set(x, this.alto + s / 2 + y, z); w.o.quaternion.setFromAxisAngle(w.eje, w.giros * (1 - t) ** 1.7).premultiply(new T.Quaternion()).multiply(w.q); w.o.sombra.position.set(x, this.alto + .02, z); w.o.sombra.scale.setScalar(s * (1 - y * .09)); } }, E.lin); e.sacude = .3; if (d[0] === d[1]) { this.chispa(V(0, 1.4, 0), '#ffe08a', 8, .5, .45); e.sonar('campana'); }
  }
  /** Camina paso a paso, con un brinco por casilla. */
  async andar(i, de, a) {
    const o = this.fichas.get(i), k = Math.floor(i / 10), n = a - de, dur = lim(2.3 / n, .15, .27); this.desmarcar(); this.seguir(i); o.scale.setScalar(1); await this.esc.espera(.35);
    for (let p = de + 1; p <= a; p++) { const x = o.position.clone(), y = this.punto(k, p), h = this.indice(k, p); await this.esc.anim(dur, q => { o.position.lerpVectors(x, y, q); o.position.y = lerp(x.y, y.y, q) + brinco(q) * .75; o.scale.set(1 - brinco(q) * .07, 1 + brinco(q) * .14, 1 - brinco(q) * .07); }, E.lin); this.esc.sonar('paso', p - de); if (h >= 0) this.hundir(h); }
    await this.esc.anim(.16, q => o.scale.set(1 + brinco(q) * .2, 1 - brinco(q) * .26, 1 + brinco(q) * .2), E.lin);
  }
  hundir(i) { this.esc.anim(.3, q => this.alza(i, -.1 * brinco(q)), E.lin); }
  async abrirJaula(k, si) { const j = this.jaulas.get(k); if (!j) return; this.esc.sonar(si ? 'abre' : 'celda'); const a = j.jaula.position.y, b = si ? 2.6 : 0; await this.esc.anim(.45, q => { j.jaula.position.y = lerp(a, b, q); }, si ? E.back : E.io); }
  async vuelo(o, b, { dur = .9, alto = 4, giros = 2, talla = 1 } = {}) { const a = o.position.clone(), s = o.scale.x; await this.esc.anim(dur, (_, q) => { o.position.lerpVectors(a, b, q); o.position.y = lerp(a.y, b.y, q) + brinco(q) * alto; o.rotation.x = q * TAU * giros; o.scale.setScalar(lerp(s, talla, q)); }, E.lin); o.rotation.set(0, 0, 0); }
  async salir(i) { const o = this.fichas.get(i), k = Math.floor(i / 10); this.desmarcar(); this.mirar([this.punto(k, -1), this.punto(k, 0)], { incl: .95, vuelta: this.de(k), min: 8 }); await this.esc.espera(.5); await this.abrirJaula(k, true); await this.vuelo(o, this.punto(k, 0), { dur: .7, alto: 2.4, giros: 1 }); this.esc.sonar('cae'); this.chispa(this.punto(k, 0), '#ffe08a', 6); await this.abrirJaula(k, false); }
  async aLaCarcel(i, modo) {
    const o = this.fichas.get(i), k = Math.floor(i / 10), j = this.punto(k, -1), t = this.talla(1, -1), p = o.position.clone(); this.desmarcar();
    if (modo === 'traga') { this.esc.sonar('arde'); this.chispa(p, '#ff5a1e', 9, -.4, .6); await this.esc.anim(.7, q => { o.position.y = p.y - q * 1.6; o.scale.setScalar(1 - q); o.rotation.y = q * 9; }, t2 => t2 * t2); this.mirar([j, p], { incl: 1, min: 9 }); await this.esc.espera(.7); o.position.copy(j).setY(3.4); o.rotation.set(0, 0, 0); this.esc.sonar('celda'); await this.esc.anim(.6, q => { o.position.y = lerp(3.4, j.y, q); o.scale.setScalar(t * Math.min(1, q * 2)); }, E.back); return; }
    this.esc.sonar(modo === 'soplo' ? 'salta' : 'come'); this.esc.sacude = modo === 'soplo' ? .3 : 1.1; this.chispa(p, modo === 'soplo' ? '#dff1ff' : '#ff7a2a', 10, .7, .6); this.sigue = null; this.mirar([p, j], { incl: 1, min: 9.5, dur: .7 }); await this.vuelo(o, j, { dur: 1.05, alto: 5, giros: 3, talla: t }); this.esc.sonar('celda'); this.chispa(j, '#ff7a2a', 5, .4, .4); await this.esc.espera(.25);
  }
  async saltar(i, a, sube) { const o = this.fichas.get(i), k = Math.floor(i / 10); this.sigue = { i, ancho: 9 }; this.esc.sonar(sube ? 'salta' : 'voltea'); if (sube) { this.chispa(o.position, '#cfeeff', 6, -.3); await this.vuelo(o, this.punto(k, a), { dur: .95, alto: 3.4, giros: 1 }); } else { const x = o.position.clone(), y = this.punto(k, a); await this.esc.anim(.8, q => { o.position.lerpVectors(x, y, q); o.rotation.y = q * TAU * 3; o.rotation.z = brinco(q) * .7; }, E.io); o.rotation.set(0, 0, 0); } this.esc.sonar('cae'); }
  async coronar(i) {
    const o = this.fichas.get(i), k = Math.floor(i / 10), a = o.position.clone(), b = this.punto(k, this.m.meta), h = this.haz.material; this.desmarcar(); this.mirar([V(-this.rc, 0, -this.rc), V(this.rc, 5, this.rc)], { incl: .72, min: 9, dur: 1 }); this.esc.sonar('gloria'); this.dados.forEach(d => { d.visible = d.sombra.visible = false; });
    await this.esc.anim(2, (_, q) => { const r = brinco(q), g = q * TAU * 1.5; o.position.set(lerp(a.x, b.x, q) + Math.sin(g) * r * .9, lerp(a.y, b.y, q) + r * 4.2, lerp(a.z, b.z, q) + Math.cos(g) * r * .9); o.rotation.y = g * 2; h.opacity = .14 + r * .6; }, E.lin); o.rotation.set(0, 0, 0); h.opacity = .14; o.scale.setScalar(.85); this.chispa(b, '#ffe9a0', 10, .8, .55); this.esc.sonar('campana');
  }
  /** Lluvia de papelitos sobre el tablero. */
  fiesta() { const m = this.confeti; m.v = Array.from({ length: m.count }, () => ({ p: V(CX + (Math.random() - .5) * 16, 9 + Math.random() * 12, 4 + Math.random() * 6), v: V((Math.random() - .5) * 2, -2.2 - Math.random() * 2.6, 0), g: Math.random() * TAU, w: 3 + Math.random() * 7 })); m.visible = true; m.vida = 7; this.esc.sonar('fiesta'); }

  paso(dt, t) {
    if (!this.g.visible || !this.m) return; const e = this.esc, q = e.calma ? 0 : 1; this.lava.value = t * q; this.base.rotation.x = this.incl; this.giro.rotation.y = this.vuelta; this.base.position.y = Math.sin(t * .9) * .07 * q; this.base.rotation.z = Math.sin(t * .6) * .006 * q + e.inclina.x * .03; this.sol.rotation.y = t * .1 * q;
    for (const o of this.fichas.values()) { o.simbolo.rotation.set(-this.incl * .72, -this.vuelta - o.rotation.y, 0); o.sombra.visible = o.position.y < 1.2; }
    const z = e.vista.z; for (const j of this.jaulas.values()) { const s = lim(z * .072, 1.4, 4.4); j.cartel.scale.set(s, s / 4, 1); if (this.m.E) { const a = -this.vuelta - j.g.rotation.y, r = this.rj + .15; j.cartel.position.set(Math.sin(a) * r, .2, Math.cos(a) * r); } } for (const f of this.fuegos) { const u = t * 7 * q + f.fase, h = 1.9 + Math.sin(u) * .16 + Math.sin(u * 2.3) * .1; f.scale.set(1.25 + Math.sin(u * 1.7) * .08, h, 1); }
    const pulso = .5 + .5 * Math.sin(t * 5 * q); for (const o of this.marcas) if (o.visible) { const s = lim(z * .026, .7, 1.5); o.num.scale.setScalar(s * (1 + pulso * .08)); o.num.position.y = (o.meta ? 1 : 0) + 1.15 + s * .3 + pulso * .14; o.aro.material.opacity = .55 + pulso * .45; } for (const o of this.turnos) if (o.visible) { o.position.set(o.ficha.position.x, o.ficha.position.y + .05, o.ficha.position.z); o.scale.setScalar(1 + pulso * .16); o.material.opacity = .35 + pulso * .5; }
    if (this.sigue) { const o = this.fichas.get(this.sigue.i); if (o) { const w = this.mundo(V(o.position.x, .4, o.position.z)), f = e.marco(w.x, w.y, this.sigue.ancho, this.sigue.ancho * .8), k = 1 - Math.exp(-dt * 5.5), v = e.vista; v.x = lerp(v.x, f.x, k); v.y = lerp(v.y, f.y, k); v.z = lerp(v.z, f.z + w.z, k); } }
    const m = this.confeti; if (m.visible) { m.vida -= dt; const M = new T.Matrix4(), R = new T.Quaternion(), S = V(1, 1, 1), eu = new T.Euler(); m.v.forEach((x, i) => { x.g += x.w * dt; x.p.x += (x.v.x + Math.sin(x.g) * .9) * dt; x.p.y += x.v.y * dt; if (x.p.y < -16 && m.vida > 2) x.p.y = 16; m.setMatrixAt(i, M.compose(x.p, R.setFromEuler(eu.set(x.g, x.g * .7, x.g * .3)), S)); }); m.instanceMatrix.needsUpdate = true; if (m.vida < 0) m.visible = false; }
  }
}
