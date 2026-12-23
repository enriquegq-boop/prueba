# Uso: r_suelo.py <ancho> <muestras> [x0 x1]   Dos luces por separado: «sol» (de día, arriba) y «lava» (desde abajo)
import sys; from comun import *; from comun import _im
W, N = int(sys.argv[1]), int(sys.argv[2]); X0, X1 = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (-20, 20); random.seed(8); U = random.uniform; s = limpia(); t = time.time(); o = malla_npz(f'{R}/z/suelo.npz', 'suelo'); d = np.load(f'{R}/z/suelo.npz'); A = o.data.attributes.new('prof', 'FLOAT', 'POINT'); A.data.foreach_set('value', d['prof']); v = d['v']
# Material: pasto y tierra arriba, tierra con raíces en el borde, roca y basalto abajo
m = roca_mat('corte', 'rock_face_03', .25, (.62, .52, .46), .7, .9, (.4, 1.9)); n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); base = b.inputs['Base Color'].links[0].from_socket; at = n.new('ShaderNodeAttribute'); at.attribute_name = 'prof'; tc = n.new('ShaderNodeTexCoord')
def tx(i, e, col): mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (e,) * 3; l.new(tc.outputs['Object'], mp.inputs[0]); return mezcla(n, l, _im(n, f'{R}/tex/{i}/Diffuse.jpg', True, e, mp.outputs[0], l).outputs[0], col, 1.0, 'MULTIPLY')
no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 5; l.new(tc.outputs['Object'], no.inputs['Vector'])
def tramo(a, b_, r): # 0 encima de «a», 1 debajo de «b», con borde irregular
    q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = r; q.inputs[2].default_value = -r / 2; l.new(no.outputs[0], q.inputs[0]); w = n.new('ShaderNodeMath'); w.operation = 'ADD'; l.new(at.outputs['Fac'], w.inputs[0]); l.new(q.outputs[0], w.inputs[1]); k = n.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; k.inputs['From Min'].default_value = a; k.inputs['From Max'].default_value = b_; l.new(w.outputs[0], k.inputs['Value']); return k.outputs[0]
osc = mezcla(n, l, base, (.34, .28, .27), tramo(1.7, 3.0, .8), 'MULTIPLY'); c = mezcla(n, l, tx('brown_mud_rocks_01', .5, (.95, .72, .55)), osc, tramo(.75, 1.25, .9)); c = mezcla(n, l, tx('forest_ground_04', .4, (.34, .42, .16)), c, tramo(.07, .2, .1)); l.new(c, b.inputs['Base Color']); o.data.materials.append(m)
# Alturas del pasto para sembrar
g = np.full((400, 154), -99., 'f'); ix = np.clip(((v[:, 0] + 20) / .1).astype(int), 0, 399); iy = np.clip(((v[:, 1] + .4) / .1).astype(int), 0, 153); np.maximum.at(g, (ix, iy), v[:, 2])
def alt(x, y): return g[int(((x + 20) % 40) / .1) % 400, min(153, max(0, int((y + .4) / .1)))]
C = coleccion('plantas')
def siembra(ob, x, y, e, hunde=0, rx=0):
    z = alt(x, y)
    if z < -7: return
    for d_ in (-40, 0, 40):
        if X0 - 3 < x + d_ < X1 + 3: pon(ob, C, (x + d_, y, z - hunde), (U(-rx, rx), U(-rx, rx), U(0, 6.28)), e)
def trae(i, base=True): return [centra(q, base) for q in modelo(i)]
def alto(q): a, b_ = caja(q); return float(b_[2] - a[2])
pasto = trae('grass_medium_01') + trae('grass_bermuda_01'); seco = trae('grass_medium_02'); flor = trae('celandine_01') + trae('flower_gazania') + trae('dandelion_01'); musgo = trae('rock_moss_set_01') + trae('rock_moss_set_02'); hel = trae('fern_02'); mata = trae('searsia_lucida'); pino = trae('fir_sapling_medium'); print('modelos', round(time.time() - t, 1), len(pasto), len(seco), len(flor), len(musgo), [round(alto(q), 2) for q in pasto + seco], flush=True)
claro = lambda x: min(abs((x - c + 20) % 40 - 20) - r for c, r in ((0, 5.2), (20, 7.5)))  # > 0: fuera de los claros donde van los mazos y el tablero
verde = [q for q in pasto if alto(q) > .09]; amar = [q for q in seco if alto(q) > .09]
for i in range(int(26000 * (X1 - X0) / 40)):
    y = .62 + 14 * random.random() ** 1.35; x = U(X0 - 1, X1 + 1); q = random.choice(amar if random.random() < .07 else verde); h = U(.13, .27) * (1.1 - y * .035); siembra(q, x, y, (h / alto(q)) * U(.8, 1.1), .015, .12)
for i in range(1500): q = random.choice(flor); siembra(q, U(-20, 20), .7 + 12.5 * random.random() ** 1.3, U(.16, .30) / max(alto(q), .14), .02, .1)
for i in range(110): q = random.choice(musgo); siembra(q, U(-20, 20), U(.9, 14), U(.10, .34) / alto(q) * .8, .05, .3)
for i in range(120): q = random.choice(hel); siembra(q, U(-20, 20), U(.8, 13), U(.18, .34) / alto(q) * .7, .02, .1)
for i in range(150):
    x, y = U(-20, 20), U(4, 14.5)
    if claro(x) > -1.5 or y > 11: q = random.choice(mata); siembra(q, x, y, U(.35, .95) / alto(q), .04, .06)
for i in range(330):
    x, y = U(-20, 20), U(3, 14.6); k = claro(x)
    if k > .5 - (y > 12.6) * 9: q = random.choice(pino); siembra(q, x, y, (U(1.0, 2.0) if y > 12 or k < 1.5 else U(1.4, 3.3)) / alto(q), .06, .03)
# Raíces en el corte
ra = [centra(q) for q in modelo('root_cluster_01')]; un = [centra(q) for q in modelo('single_root')]
for i in range(15):
    x = -20 + i * 40 / 15 + U(-.7, .7); e = U(.42, .62)
    for d_ in (-40, 0, 40):
        if X0 - 3 < x + d_ < X1 + 3: pon(ra[0], C, (x + d_, 1.62, -6.55 + U(-.12, .1)), (U(.0, .25), U(-.25, .25), U(-.35, .35) + (math.pi if False else 0)), (e * random.choice((-1, 1)), e, e))
for i in range(46):
    x = U(-20, 20); e = U(.35, .8)
    for d_ in (-40, 0, 40):
        if X0 - 3 < x + d_ < X1 + 3: pon(un[0], C, (x + d_, 1.15 + U(-.1, .2), -6.5 - e * .5), (math.pi / 2 + U(-.2, .1), U(-.4, .4), U(-.5, .5)), (e * .8, e, e * .8))
# Dos pasadas: de día y a la luz de la lava. Se mezclan después, al dar color
P = sys.argv[5] if len(sys.argv) > 5 else 'sl'; camara(X0, X1, -11.6, 1, W, 11); so = sol((.78, .5, -.52), 4.6, (1, .80, .56), 1.2)
tapa = plano('tapa', [(-90, -20, -21.3), (90, -20, -21.3), (90, 40, -21.3), (-90, 40, -21.3)], emite('negro', (0, 0, 0), 0)); lago = plano('lago', [(-90, -20, -21.2), (90, -20, -21.2), (90, 40, -21.2), (-90, 40, -21.2)], emite('lago', (1, .27, .045), 6)); lago.visible_camera = tapa.visible_camera = False
if 's' in P: lago.hide_render = True; cielo('kloofendal_48d_partly_cloudy_puresky_2k', .6, 100); capas('suelo_s', N)
if 'l' in P: lago.hide_render = False; so.hide_render = True; cielo(None, 1, 0, (0, 0, 0)); capas('suelo_l', max(12, N * 2 // 3))
