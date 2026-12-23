// Mundo 3D: una columna con el cielo arriba, la tierra en medio y el infierno abajo. La cámara viaja entre ellos.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { pintar, metal, emblema, CW, CH, ORO, TINTA } from './cartas.js'; import { Fondos } from './fondos.js';

export const FOV = 35, TAN = Math.tan(FOV * Math.PI / 360), TAU = Math.PI * 2;
const ANCHO = 5, ALTO = ANCHO * CH / CW;
export const Y = { cielo: 13, tierra: 0, infierno: -13 };
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const E = { io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out: t => 1 - (1 - t) ** 3, out5: t => 1 - (1 - t) ** 4, back: t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, lin: t => t };
let sem = 9; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, ent = (a, b) => a + az() * (b - a);
export const oro = new T.MeshStandardMaterial({ color: '#e0a83e', metalness: 1, roughness: .28 });
export const lam = (color, o) => new T.MeshLambertMaterial({ color, flatShading: true, ...o });
export const mat4 = (x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export const varios = (geo, mat, ms) => { const m = new T.InstancedMesh(geo, mat, ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); return m; };
/** Reparte la foto de un material sobre la pieza: cuántas veces a lo ancho y a lo alto; vira pone la veta a lo largo. */
export const forra = (geo, a, b, vira) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) { const x = u.getX(i), y = u.getY(i); u.setXY(i, (vira ? y : x) * a, (vira ? x : y) * b); } return geo; };
export const textura = (canvas, color = true) => { const t = new T.CanvasTexture(canvas); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; };
export const brillo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const blob = new T.MeshBasicMaterial({ map: brillo, color: '#000', transparent: true, opacity: .42, depthWrite: false });

const forma = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const plana = (w, h, r) => { const g = new T.ShapeGeometry(forma(w, h, r), 6), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
const gCara = plana(ANCHO, ALTO, .3), gCanto = new T.ExtrudeGeometry(forma(ANCHO, ALTO, .3), { depth: .07, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.035);
const canto = new T.MeshStandardMaterial({ color: '#e9cf93', roughness: .6, metalness: .2 });
const matCara = () => new T.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1 });

export class Escena {
  constructor(canvas, sonar = () => {}, sigue = () => {}) {
    this.sonar = sonar; this.sigue = sigue; this.calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.NoToneMapping;
    this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr);
    const s = this.s = new T.Scene(); const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .42;
    this.cam = new T.PerspectiveCamera(FOV, 1, 1, 220); this.vista = { x: 0, y: 0, z: 66 }; this.anims = new Set(); this.t = 0; this.inclina = { x: 0, y: 0, mx: 0, my: 0 }; this.sacude = 0; this.aparte = 0;
    this.luz = new T.DirectionalLight('#fff4e0', 1.4); this.luz.target = new T.Object3D(); s.add(this.luz, this.luz.target, this.hemi = new T.HemisphereLight('#fff', '#c9a27a', .62));
    this.fondo = new Fondos(r); s.add(this.fondo.malla); this.fuego = new T.PointLight('#ff6a1e', 60, 14, 1.6); this.fuego.position.set(0, -20, -2.5); s.add(this.fuego);
    this.custodia(); this.mazos(); this.cartaActiva(); this.particulas();
    this.salas = {}; this.margen = { arriba: 100, abajo: 200 }; this.borde = { a: 0, b: 0 }; this.medir();
    // Si va lento, baja la nitidez. Si ni al mínimo mejora, el freno es otro (como el ahorro de batería, que deja 30 cuadros): la devuelve y ya no la toca
    let ult = performance.now(), lento = 0, n = 0, media = .016, antes = null; const nitidez = d => { this.dpr = d; r.setPixelRatio(d); this.medir(); lento = 0; };
    const vuelta = ahora => { requestAnimationFrame(vuelta); if (document.hidden) { ult = ahora; return; } const tarda = (ahora - ult) / 1000, dt = Math.min(.1, tarda); ult = ahora; if (n++ > 30) { media += (Math.min(1, tarda) - media) * .06; lento = dt > .03 ? lento + 1 : Math.max(0, lento - .5); }
      if (lento > 45 && antes !== false) { if (this.dpr > .8) { antes ||= { d: this.dpr, m: media }; nitidez(Math.max(.8, this.dpr - .4)); } else if (antes) { if (media > antes.m * .85) nitidez(antes.d); antes = false; } }
      if (!this.manual) this.paso(dt); };
    requestAnimationFrame(vuelta); addEventListener('resize', () => this.medir());
    addEventListener('deviceorientation', e => { if (e.gamma == null || this.calma) return; const g = this.giro ||= { b: e.beta, g: e.gamma }; g.b += (e.beta - g.b) * .02; g.g += (e.gamma - g.g) * .02; this.inclina.mx = lim((e.gamma - g.g) / 25, -1, 1); this.inclina.my = lim((e.beta - g.b) / 25, -1, 1); });
  }

  // ───── Escenarios
  custodia() { // aro dorado con rayos tras el mazo del cielo
    const sol = this.sol = new T.Group(), pico = new T.ConeGeometry(.16, 1, 4).translate(0, .5, 0);
    sol.add(new T.Mesh(new T.TorusGeometry(4.55, .13, 10, 72), oro), new T.Mesh(new T.TorusGeometry(4.95, .05, 8, 72), oro));
    sol.add(varios(pico, oro, Array.from({ length: 36 }, (_, i) => { const a = i * TAU / 36; return mat4(Math.sin(a) * 5, Math.cos(a) * 5, 0, 1, i % 2 ? .9 : 1.9, .5, 0, 0, -a); }))); this.s.add(sol);
  }
  particulas() {
    const haz = (n, color, tam, op, add) => { const g = new T.BufferGeometry(), a = new Float32Array(n * 3), k = []; for (let i = 0; i < n; i++) k.push([ent(-9, 9), az(), ent(-3, 5), ent(.6, 1.5), az() * TAU]); g.setAttribute('position', new T.BufferAttribute(a, 3)); const m = new T.Points(g, new T.PointsMaterial({ color, size: tam, map: brillo, transparent: true, opacity: op, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.frustumCulled = false; m.k = k; this.s.add(m); return m; };
    this.motas = haz(46, '#fff', .42, .9); this.semillas = haz(26, '#ffe9a8', .3, .95); this.brasas = haz(90, '#ff8a2a', .36, 1, true);
    const n = 130, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); this.chispas = new T.Points(g, new T.PointsMaterial({ color: '#ffd27a', size: .5, map: brillo, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); this.chispas.frustumCulled = false; this.chispas.visible = false; this.s.add(this.chispas);
  }
  mazos() {
    this.mazo = {}; const placa = new T.ExtrudeGeometry(forma(ANCHO, ALTO, .3), { depth: .09, bevelEnabled: false, curveSegments: 5 });
    for (const [r, x] of [['cielo', 3.6], ['tierra', -3.6], ['infierno', 3.6]]) {
      const g = new T.Group(), pila = varios(placa, new T.MeshStandardMaterial({ color: r === 'cielo' ? '#f3e2b4' : r === 'tierra' ? '#dcc98f' : '#e8b98d', roughness: .7 }), Array.from({ length: 14 }, (_, i) => mat4(ent(-.05, .05), ent(-.05, .05), -i * .115, 1, 1, 1, 0, 0, ent(-.018, .018))));
      const m = matCara(); m.map = textura(pintar(r, 'dorso')); m.roughnessMap = m.metalnessMap = textura(metal(r, 'dorso'), false); const tapa = new T.Mesh(gCara, m); tapa.position.z = .1; g.add(pila, tapa); g.position.set(x, Y[r], 0); g.lado = x > 0 ? -1 : 1; g.base = new T.Vector3(x, Y[r], 0); this.mazo[r] = g; this.s.add(g);
    }
    this.sol.position.set(3.6, Y.cielo, -2.4);
  }
  cartaActiva() {
    const g = this.carta = new T.Group(), a = matCara(), b = matCara(); this.caraA = new T.Mesh(gCara, a); this.caraA.position.z = .04; this.caraB = new T.Mesh(gCara, b); this.caraB.position.z = -.04; this.caraB.rotation.y = Math.PI; g.add(this.caraA, this.caraB, new T.Mesh(gCanto, canto)); g.visible = false; this.pose = { x: 0, y: 0, z: 0, ry: 0, rz: 0, esc: 1 }; this.tiron = 0; this.s.add(g);
    this.sombra = new T.Mesh(new T.PlaneGeometry(8.4, 11.4), blob); this.sombra.visible = false; this.s.add(this.sombra);
    this.meta = {}; for (const r of ['cielo', 'tierra', 'infierno']) this.meta[r] = { f: textura(metal(r, 'frente'), false), d: textura(metal(r, 'dorso'), false), dorso: this.mazo[r].children[1].material.map };
    a.map = b.map = textura(pintar('cielo', 'reto', { titulo: 'Reto', texto: ' ' })); a.roughnessMap = a.metalnessMap = b.roughnessMap = b.metalnessMap = this.meta.cielo.f;
  }
  vestir(cara, reino, lado, datos) { const m = cara.material, vieja = m.map; m.map = lado === 'dorso' ? this.meta[reino].dorso : textura(pintar(reino, lado, datos)); if (vieja && !Object.values(this.meta).some(k => k.dorso === vieja)) vieja.dispose(); m.roughnessMap = m.metalnessMap = lado === 'dorso' ? this.meta[reino].d : this.meta[reino].f; }

  // ───── Tiempo y cámara
  anim(dur, fn, ease = E.io) { if (this.calma) dur = Math.min(dur, .25); return new Promise(ok => { const a = { t: 0, dur, fn, ease, ok }; fn(ease(0), 0); this.anims.add(a); }); }
  espera(s) { return this.anim(s, () => {}); }
  /** Pausa para leer: dura lo mismo aunque se hayan pedido menos animaciones. */
  pausa(dur) { return new Promise(ok => this.anims.add({ t: 0, dur, fn() {}, ease: E.lin, ok })); }
  medir() { const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.donde) { const v = this.encuadre(this.donde); Object.assign(this.vista, v); } this.alMedir?.(); }
  /** Coloca la cámara para que un rectángulo del mundo quepa entre los márgenes de la interfaz. */
  marco(cx, cy, an, al, arriba = this.margen.arriba, abajo = this.margen.abajo) { const u = Math.max(an / (this.w * .92), al / Math.max(120, this.h - arriba - abajo)); return { x: cx, y: cy + (arriba - abajo) / 2 * u, z: u * this.h / 2 / TAN }; }
  encuadre(d) {
    if (d === 'tablero') return this.tablero.encuadre();
    if (d === 'mesa') return this.marco(0, 0, 13.6, 38, 112 + this.borde.a, 112 + this.borde.b);
    if (d === 'portada') return this.marco(0, 5.6, 15.5, 52, 0, 0);
    if (d.startsWith('asoma-')) return this.marco(0, Y[d.slice(6)] ?? 0, 9.5, 9.6, 20, this.h * .6);
    if (d === 'ruleta') return this.marco(40, .3, 12.4, 13.4); if (d === 'botella') return this.marco(-40, 0, 13.4, 13.4); if (d === 'bomba') return this.marco(40, -13, 9.5, 11);
    if (d === 'juicio') return this.marco(0, 0, 13.6, 39.5, 24 + this.borde.a, this.h * .5);
    const k = this.marco(0, Y[d], ANCHO, ALTO); k.z += 2.6; return k;
  }
  ir(d, dur = 1.1, b = null) { if (this.tablero) this.tablero.sigue = null; if (this.donde === d && !b) return Promise.resolve(); this.donde = d; b ||= this.encuadre(d); const a = { ...this.vista }, v = this.vista, n = this.viaje = {}; return this.anim(dur, k => { if (this.viaje !== n) return; v.x = lerp(a.x, b.x, k); v.y = lerp(a.y, b.y, k); v.z = lerp(a.z, b.z, k); }); }
  /** Altura en pantalla (px) de un punto del mundo con la cámara ya colocada. */
  pantalla(y, d = this.donde) { const v = this.encuadre(d); return this.h / 2 - (y - v.y) / (v.z * TAN) * this.h / 2; }

  paso(dt) {
    const t = this.t += dt, q = this.calma ? 0 : 1;
    for (const a of [...this.anims]) { a.t += dt; const k = lim(a.t / a.dur); a.fn(a.ease(k), k); if (k >= 1) { this.anims.delete(a); a.ok(); } }
    const v = this.vista, i = this.inclina; i.x += (i.mx - i.x) * .08; i.y += (i.my - i.y) * .08; this.sacude *= .9; const sx = (Math.random() - .5) * this.sacude, sy = (Math.random() - .5) * this.sacude, am = Math.min(1.5, v.z * .03);
    this.cam.position.set(v.x + i.x * am + sx, v.y - i.y * am * .6 + sy, v.z); this.cam.lookAt(v.x + sx * .5, v.y + sy * .5, 0);
    this.luz.position.set(v.x - 5, v.y + 9, 14); this.luz.target.position.set(v.x, v.y, 0);
    const hondo = lim((-v.y - 4) / 9), alto = lim((v.y - 3) / 9); this.luz.color.setRGB(1, lerp(.97, .8, hondo), lerp(.9, .66, hondo)); this.hemi.groundColor.setRGB(lerp(.8, 1, hondo), lerp(.68, .36, hondo), lerp(.55, .22, hondo));
    const cx = 3.6 * (1 - this.aparte); this.fondo.paso(dt, t * q, v, this.h * this.dpr, TAN, cx); this.fuego.position.x = v.x; this.fuego.intensity = 60 + Math.sin(t * 9) * 9 + Math.sin(t * 23) * 5;
    this.sol.rotation.z = t * .05 * q; this.sol.position.x = cx;
    for (const [r, m] of Object.entries(this.mazo)) { const f = { cielo: 0, tierra: 2, infierno: 4 }[r]; m.position.x = m.base.x * (1 + this.aparte * 1.1); m.position.y = m.base.y + Math.sin(t * 1.1 + f) * .22 * q + (m.sube || 0); m.rotation.set(-.12 + Math.sin(t * .8 + f) * .03 * q, m.lado * .42 + Math.sin(t * .6 + f) * .08 * q + i.x * .16, m.lado * -.05); }
    const mueve = (o, y0, y1, vel) => { const a = o.geometry.attributes.position, s = Math.max(1, v.z / 26); o.k.forEach((k, j) => { const u = (k[1] + t * vel * k[3] * q) % 1; a.setXYZ(j, v.x + k[0] * s + Math.sin(t * .7 + k[4]) * .6, lerp(y0, y1, u), k[2]); }); a.needsUpdate = true; };
    mueve(this.motas, 23, 6, .03); mueve(this.semillas, -5, 6, .035); mueve(this.brasas, -22, -6.5, .09);
    const p = this.pose, c = this.carta; if (c.visible) { c.position.set(p.x, p.y + Math.sin(t * 1.3) * .05 * q, p.z); c.rotation.set(-i.y * .16 + Math.sin(t * .9) * .015 * q, p.ry + this.tiron + i.x * .22 + Math.sin(t * .7) * .03 * q, p.rz); c.scale.setScalar(p.esc); this.sombra.visible = p.sombra !== 0; this.sombra.position.set(p.x + .25, p.y - .45, p.z - 1.4); this.sombra.scale.set(Math.max(.12, Math.abs(Math.cos(p.ry + this.tiron))) * p.esc, p.esc, 1); } else this.sombra.visible = false;
    if (this.chispas.visible) { const g = this.chispas, a = g.geometry.attributes.position; g.v.forEach((w, j) => { w[4] -= dt * 11 * g.peso; a.setXYZ(j, w[0] += w[3] * dt, w[1] += w[4] * dt, w[2] += w[5] * dt); }); a.needsUpdate = true; g.material.opacity = Math.max(0, g.vida -= dt * .9); if (g.vida <= 0) g.visible = false; }
    this.tablero?.paso(dt, t); this.cada?.(dt, t); this.r.render(this.s, this.cam);
  }
  estallar(x, y, z, color, fuerza = 9, peso = 1, tam = .5) { const g = this.chispas; g.material.color.set(color); g.material.size = tam; g.peso = peso; g.vida = 1; g.visible = true; g.v = Array.from({ length: g.geometry.attributes.position.count }, () => { const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), f = fuerza * (.25 + Math.random()); return [x, y, z, Math.sin(b) * Math.cos(a) * f, Math.cos(b) * f + fuerza * .3, Math.sin(b) * Math.sin(a) * f]; }); }
  /** Oculta o muestra los mazos (en otras salas estorban). */
  mostrarMazos(si, quedan) { for (const [r, m] of Object.entries(this.mazo)) m.visible = si && (!quedan || quedan.includes(r)); }

  // ───── Carta
  async sacar(c) {
    const r = c.mazo, m = this.mazo[r], una = c.clase !== 'carta', p = this.pose; this.reino = r;
    if (una) { this.vestir(this.caraA, r, c.clase === 'especial' ? 'reto' : 'pregunta', c); this.vestir(this.caraB, r, 'dorso'); } else { this.vestir(this.caraA, r, 'pregunta', { titulo: 'Pregunta', ...c.pregunta }); this.vestir(this.caraB, r, 'reto', { titulo: 'Reto', ...c.reto }); }
    const fin = !una && c.lado === 'reto' ? Math.PI : 0, giros = fin + TAU * 3; this.carta.visible = true; this.tiron = 0; const x0 = m.visible ? m.position.x : 0, y0 = m.visible ? m.position.y : Y[r] - 12, ry0 = m.rotation.y + (una ? Math.PI : 0); this.sonar('carta');
    this.ir(r, 1.25); await this.anim(1.55, k => { p.x = lerp(x0, 0, E.io(lim(k * 1.3))); p.y = lerp(y0, Y[r], E.io(lim(k * 1.3))) + Math.sin(k * Math.PI) * 1.4; p.z = .6 + Math.sin(k * Math.PI) * 4 + 2 * k; p.ry = lerp(ry0, giros, k); p.rz = Math.sin(k * Math.PI) * .18; p.esc = 1; p.sombra = 1; this.aparte = E.io(lim(k * 1.6 - .5)); if (m.visible) m.sube = Math.sin(lim(k * 2.4) * Math.PI) * -.4; }, E.out);
    p.ry = fin; this.sonar('cae'); this.estallar(0, Y[r], 1.5, { cielo: '#fff3c4', tierra: '#ffe08a', infierno: '#ff7a2a' }[r], 7, .35, .34);
  }
  async voltear() { const p = this.pose, a = p.ry + this.tiron, s = this.tiron < 0 ? -1 : 1, b = p.ry + s * Math.PI; this.tiron = 0; this.sonar('voltea'); await this.anim(.75, k => { p.ry = lerp(a, b, k); p.z = 2.6 + Math.sin(k * Math.PI) * 2.6; }, E.back); }
  async soltar() { const a = this.tiron; if (a) await this.anim(.35, k => { this.tiron = a * (1 - k); }, E.back); }
  /** Se va la carta: sube si se cumplió, arde y cae si se pasó. */
  async guardar(bien = true) {
    if (!this.carta.visible) return; const p = this.pose, y = p.y, z = p.z, ry = p.ry; this.sonar(bien ? 'sube' : 'arde'); if (!bien) this.estallar(0, y, 2, '#ff6a1e', 8, -.5, .5);
    await this.anim(.6, k => { p.y = y + (bien ? 15 : -15) * k; p.z = z - 1 * k; p.ry = ry + (bien ? 1.1 : -.7) * k; p.rz = (bien ? .1 : -.35) * k; p.sombra = 0; }, t => t * t); this.carta.visible = false;
  }
  esconder() { this.carta.visible = false; const a = this.aparte; if (a) this.anim(.7, k => { this.aparte = a * (1 - k); }); }

  // ───── Ruleta
  ruleta(sectores) {
    const col = { cielo: ['#2f6fb5', '#fff3dc'], tierra: ['#23694b', '#fff3dc'], infierno: ['#a8141f', '#fff3dc'], oro: ['#e9b64b', '#4a1a0c'], crema: ['#fdf1d6', '#4a1a0c'], noche: ['#2a0a10', '#ffcf7a'], propia: ['#d9632f', '#fff3dc'] };
    const n = sectores.length, R = 512, c = document.createElement('canvas'); c.width = c.height = R * 2; const k = c.getContext('2d'); k.translate(R, R);
    sectores.forEach((s, i) => { const a = i / n * TAU - Math.PI / 2, b = a + TAU / n; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, R, a, b); k.closePath(); k.fillStyle = col[s.color][0]; k.fill(); k.strokeStyle = ORO; k.lineWidth = 5; k.stroke(); k.save(); k.rotate((a + b) / 2); k.fillStyle = col[s.color][1]; k.textAlign = 'right'; k.textBaseline = 'middle'; let t = Math.min(62, 780 / n); let txt = s.texto; do k.font = `600 ${t -= 1}px Grenze`; while (k.measureText(txt).width > 300 && t > 26); while (k.measureText(txt).width > 300) txt = txt.slice(0, -2).trimEnd() + '…'; k.fillText(txt, R - 44, 2); k.restore(); });
    let g = this.salas.ruleta; if (g) g.visible = true; else {
      g = this.salas.ruleta = new T.Group(); g.position.set(40, .3, 0); const rueda = g.rueda = new T.Group();
      const borde = new T.Mesh(new T.TorusGeometry(5.55, .36, 18, 96), oro), aro = new T.Mesh(new T.TorusGeometry(1.35, .16, 12, 48), oro); aro.position.z = .32; const disco = g.disco = new T.Mesh(new T.CircleGeometry(5.4, 96), new T.MeshStandardMaterial({ roughness: .55, metalness: .05 })); disco.position.z = .26; const atras = new T.Mesh(new T.CylinderGeometry(5.5, 5.5, .5, 64).rotateX(Math.PI / 2), lam('#4a1a0c')); atras.position.z = 0;
      const cubo = new T.Mesh(new T.SphereGeometry(1.25, 32, 16).scale(1, 1, .42), new T.MeshStandardMaterial({ color: '#a8141f', roughness: .25, metalness: .3 })); cubo.position.z = .3; const e = document.createElement('canvas'); e.width = e.height = 256; emblema(e.getContext('2d'), 'infierno', 128, 134, 1, '#f3c766'); const sello = new T.Mesh(new T.CircleGeometry(.85, 32), new T.MeshBasicMaterial({ map: textura(e), transparent: true })); sello.position.z = .86;
      rueda.add(borde, disco, atras, aro, cubo, sello); g.pivote = new T.Group(); const flecha = new T.Mesh(new T.ConeGeometry(.42, 1.5, 4).rotateZ(Math.PI), new T.MeshStandardMaterial({ color: '#fff1d0', roughness: .25, metalness: .5, emissive: '#5a1408', emissiveIntensity: .3 })); flecha.position.y = -.6; const perno = new T.Mesh(new T.SphereGeometry(.42, 20, 14), oro); g.pivote.add(flecha, perno); g.pivote.position.set(0, 6.25, .85);
      const pie = new T.Mesh(forra(new T.CylinderGeometry(.38, .52, 5, 24), .8, .5, true), this.fondo.viste(lam('#6a3018', { flatShading: false }), 'madera', '#c99b7c')); pie.position.set(0, -3.5, -1.2); const pisa = new T.Mesh(new T.PlaneGeometry(3.4, .9), blob); pisa.position.set(.15, -5.95, -1.7); g.add(rueda, g.pivote, pie, pisa); g.rotation.x = -.1; this.s.add(g);
    }
    g.disco.material.map?.dispose(); g.disco.material.map = textura(c); g.disco.material.needsUpdate = true; if (g.clavos) { g.rueda.remove(g.clavos); g.clavos.dispose(); } g.clavos = varios(new T.SphereGeometry(.15, 12, 8), oro, sectores.map((_, i) => { const a = i / n * TAU; return mat4(Math.sin(a) * 5.55, Math.cos(a) * 5.55, .42, 1); })); g.rueda.add(g.clavos); g.n = n; g.rueda.rotation.z = 0;
  }
  async girar(i, fuerza = 1) {
    const g = this.salas.ruleta, n = g.n, paso = TAU / n, a = g.rueda.rotation.z, dentro = (i + .5 + (Math.random() - .5) * .7) * paso; let b = dentro; while (b < a + TAU * (4 + 2 * fuerza)) b += TAU; let casilla = Math.floor(a / paso), golpe = 0;
    await this.anim(4.6 + fuerza, k => { const z = lerp(a, b, k); g.rueda.rotation.z = z; const q = Math.floor(z / paso); if (q !== casilla) { casilla = q; golpe = 1; this.sonar('tic'); } golpe *= .8; g.pivote.rotation.z = -golpe * .42; }, t => 1 - (1 - t) ** 3.4);
    g.rueda.rotation.z = b % TAU; g.pivote.rotation.z = 0; this.estallar(40, 5.5, 2, '#ffd98a', 8, 1, .4); this.sonar('campana');
  }

  // ───── Botella
  botella(gente) {
    let g = this.salas.botella; if (!g) {
      g = this.salas.botella = new T.Group(); g.position.set(-40, 0, 0); g.rotation.x = 1.0; const madera = (color, o) => this.fondo.viste(new T.MeshStandardMaterial({ color, roughness: .5, ...o }), 'madera');
      const mesa = new T.Mesh(new T.CylinderGeometry(6, 5.7, .5, 72), [lam('#6a3418'), madera('#a45a2c'), lam('#4a2010')]); mesa.position.y = -.25; const aro = new T.Mesh(new T.TorusGeometry(6, .16, 12, 90).rotateX(Math.PI / 2), oro);
      const perfil = [[0, 0], [.72, 0], [.8, .12], [.8, 2.3], [.74, 2.75], [.36, 3.4], [.27, 3.7], [.27, 4.7], [.34, 4.72], [.34, 4.95], [.2, 4.97]].map(p => new T.Vector2(p[0], p[1])); const b = g.b = new T.Group(), vidrio = new T.Mesh(new T.LatheGeometry(perfil, 40), new T.MeshStandardMaterial({ color: '#1f7a4a', roughness: .08, metalness: .25, envMapIntensity: 2.2, emissive: '#0a3a20', emissiveIntensity: .5 }));
      const e = document.createElement('canvas'); e.width = 512; e.height = 256; const x = e.getContext('2d'); x.fillStyle = '#fdf1d6'; x.fillRect(0, 0, 512, 256); x.fillStyle = ORO; x.fillRect(0, 12, 512, 8); x.fillRect(0, 236, 512, 8); x.fillStyle = '#7d0d18'; x.textAlign = 'center'; x.font = '600 74px "Grenze Gotisch"'; x.fillText('Purgatorio', 256, 150); const eti = new T.Mesh(new T.CylinderGeometry(.815, .815, 1.35, 40, 1, true), new T.MeshStandardMaterial({ map: textura(e), roughness: .7 })); eti.position.y = 1.35; eti.rotation.y = Math.PI;
      const inner = new T.Group(); inner.add(vidrio, eti); inner.position.y = -2.4; const ac = new T.Group(); ac.add(inner); ac.rotation.x = -Math.PI / 2; b.add(ac); b.position.y = .82; g.sombra = new T.Mesh(new T.PlaneGeometry(3, 7).rotateX(-Math.PI / 2), blob); g.sombra.position.y = -.78; b.add(g.sombra); g.add(mesa, aro, b); this.s.add(g);
    }
    if (g.fichas) { g.remove(g.fichas); g.fichas.traverse(o => { o.material?.map?.dispose(); }); } const f = g.fichas = new T.Group(); gente.forEach((p, i) => { const a = i / gente.length * TAU, m = this.ficha(p, 1); m.position.set(Math.sin(a) * 4.7, .75, -Math.cos(a) * 4.7); m.rotation.x = -1.0; f.add(m); }); g.add(f); g.gente = gente;
  }
  async apuntar(i, fuerza = 1) { const g = this.salas.botella, paso = TAU / g.gente.length, a = g.b.rotation.y, m = -i * paso + (Math.random() - .5) * paso * .3; let b = m; while (b > a - TAU * (3 + 2 * fuerza)) b -= TAU; await this.anim(3.8 + fuerza * .8, k => { const v = (1 - k) ** .667; g.b.rotation.y = lerp(a, b, k); this.sigue('roza', .15 + v * .85, .6 + v * .8); }, t => 1 - (1 - t) ** 3); g.b.rotation.y = b % TAU; const f = g.fichas.children[i]; this.sonar('campana'); await this.anim(.7, k => { f.position.y = .75 + Math.sin(k * Math.PI) * 1.3; f.scale.setScalar(1 + Math.sin(k * Math.PI) * .35); }, E.lin); }
  ficha(p, r = 1) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'); k.fillStyle = p.color; k.fillRect(0, 0, 256, 256); k.strokeStyle = 'rgba(255,243,220,.75)'; k.lineWidth = 6; k.beginPath(); k.arc(128, 128, 104, 0, TAU); k.stroke(); k.fillStyle = '#fff6e4'; k.textAlign = 'center'; k.textBaseline = 'middle'; const n = p.nombre.length > 9 ? p.nombre.slice(0, 8) + '.' : p.nombre; let t = 92; do k.font = `700 ${t -= 2}px Grenze`; while (k.measureText(n).width > 178); k.fillText(n, 128, 134);
    const g = new T.Group(), d = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshStandardMaterial({ map: textura(c), roughness: .5 })); d.position.z = .13; const b = new T.Mesh(new T.CylinderGeometry(r * 1.1, r * 1.1, .22, 40).rotateX(Math.PI / 2), oro); g.add(b, d); return g;
  }

  // ───── Bomba
  bomba() {
    if (this.salas.ruleta) this.salas.ruleta.visible = false; // comparten columna
    this.late = 0; if (this.salas.bomba) { this.salas.bomba.visible = true; return; } const g = this.salas.bomba = new T.Group(); g.position.set(40, -13, 0);
    const hierro = new T.MeshStandardMaterial({ color: '#2a2530', roughness: .3, metalness: .75 }), bola = new T.Mesh(new T.SphereGeometry(3, 48, 32), hierro), cuello = new T.Mesh(new T.CylinderGeometry(.85, .95, .9, 32), hierro); cuello.position.set(1.35, 2.85, 0); cuello.rotation.z = -.42; const aro = new T.Mesh(new T.TorusGeometry(.88, .12, 10, 32).rotateX(Math.PI / 2), oro); aro.position.set(1.52, 3.24, 0); aro.rotation.z = -.42;
    g.curva = new T.CatmullRomCurve3([[1.5, 3.2, 0], [2, 4.2, 0], [3, 4.5, .3], [3.6, 3.8, .4], [4.2, 4.2, .2]].map(p => new T.Vector3(...p))); g.cuerda = new T.Mesh(new T.TubeGeometry(g.curva, 60, .15, 8), new T.MeshStandardMaterial({ color: '#e3cf9d', roughness: .9 }));
    const e = document.createElement('canvas'); e.width = e.height = 512; emblema(e.getContext('2d'), 'infierno', 256, 262, 2.1, ORO); const sello = new T.Mesh(new T.SphereGeometry(3.02, 32, 24, Math.PI * .5 - .62, 1.24, Math.PI / 2 - .62, 1.24), new T.MeshStandardMaterial({ map: textura(e), transparent: true, metalness: .9, roughness: .35 })); sello.rotation.y = 0;
    g.chispa = new T.Sprite(new T.SpriteMaterial({ map: brillo, color: '#ffc14a', blending: T.AdditiveBlending, depthWrite: false })); g.luz = new T.PointLight('#ffa030', 60, 12); g.add(bola, cuello, aro, g.cuerda, sello, g.chispa, g.luz); this.s.add(g);
  }
  /** Un cuadro de la bomba encendida. q: de 0 a 1, cuánto tiempo ha pasado. El corazón late cada vez más seguido. */
  arder(q, suena = true) {
    const g = this.salas.bomba; if (!g) return; const u = Math.min(1, q * .8 + (q > .9 ? (q - .9) * 2 : 0)), nervio = q * q;
    if (suena && q) { this.sigue('mecha', .5 + nervio * .5, 1 + nervio * .25); if (this.t > this.late) { this.sonar(q > .6 ? 'latido' : 'pulso'); this.late = this.t + (q > .85 ? .24 : q > .6 ? .36 : q > .3 ? .66 : 1); } }
    const p = g.curva.getPoint(1 - u * .96), n = g.cuerda.geometry.index.count; g.cuerda.geometry.setDrawRange(0, Math.floor(n * (1 - u * .96) / 48) * 48); g.chispa.position.copy(p); g.luz.position.copy(p); g.chispa.scale.setScalar(1.6 + Math.random() * 1.4); g.luz.intensity = 40 + Math.random() * 60; g.rotation.z = Math.sin(this.t * 34) * .05 * nervio; g.scale.setScalar(1 + Math.max(0, Math.sin(this.t * (5 + nervio * 16))) * .05 * (.4 + nervio));
  }
  explotar() {
    const g = this.salas.bomba; g.visible = false; this.sacude = 2.8; this.estallar(40, -13, 1, '#ffb347', 19, .8, 1.9); this.sonar('explota');
    const f = this.llamas ||= Array.from({ length: 16 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: brillo, color: ['#fff2c0', '#ffb02e', '#ff6a1a', '#c2240e'][i % 4], transparent: true, depthWrite: false, blending: i % 4 < 3 ? T.AdditiveBlending : T.NormalBlending })); this.s.add(m); return m; });
    const v = f.map((_, i) => { const a = Math.random() * TAU, d = i % 4 * 1.7 + Math.random() * 1.5; return [Math.cos(a) * d, Math.sin(a) * d, 5 + Math.random() * 8]; });
    this.anim(1.15, (_, k) => f.forEach((m, i) => { m.visible = k < 1; const q = 1 - (1 - k) ** 4; m.position.set(40 + v[i][0] * q * 1.5, -13 + v[i][1] * q * 1.5 + k * 1.5, 2.500); m.scale.setScalar(v[i][2] * (.25 + q)); m.material.opacity = (1 - k) ** 1.4; }), E.lin);
  }

  // ───── Juicio final: cada alma va a su lugar
  async juicio(gente) {
    this.quitarAlmas(); const g = this.almas = new T.Group(), por = {}; gente.forEach(p => (por[p.reino] ||= []).push(p)); const cosas = [];
    for (const [r, l] of Object.entries(por)) l.forEach((p, i) => { const f = Math.floor(i / 5), m = this.ficha(p, 1.9), n = Math.min(5, l.length - f * 5); m.destino = [(i % 5 - (n - 1) / 2) * 5.1, Y[r] + { cielo: 1, tierra: 1.4, infierno: .6 }[r] - f * 4.7 + (l.length <= 5 ? 0 : 2.2)]; m.position.set((Math.random() - .5) * 6, 0, 3); g.add(m); cosas.push(m); }); this.s.add(g);
    await this.ir('juicio', 1); this.sonar('gloria'); await Promise.all(cosas.map((m, i) => { const x = m.position.x, [X, YY] = m.destino, atr = i * .16; return this.anim(1.9 + atr, k => { const q = E.back(lim((k * (1.9 + atr) - atr) / 1.9)); m.position.set(lerp(x, X, q), lerp(0, YY, q), 3); m.rotation.y = (1 - q) * TAU * 2; }, E.lin); })); this.sonar('fiesta');
  }
  quitarAlmas() { if (this.almas) { this.s.remove(this.almas); this.almas = null; } }
}
