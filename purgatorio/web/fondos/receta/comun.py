# Utilidades de Blender para los fondos. Mundo del juego (x, y, z) = Blender (x, z, -y)
import bpy, math, os, random, time, numpy as np
from mathutils import Vector, Matrix, Euler
R = os.path.abspath(os.environ.get('TALLER', 'taller')); TAU = math.tau
def limpia(cpu=4):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = cpu
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transparent_max_bounces = 24; c.transmission_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; return s
def modelo(i):
    """Importa un escaneo y devuelve sus mallas (fuera de la escena, listas para repetir)."""
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{R}/mod/{i}/{i}.gltf'); n = [o for o in bpy.data.objects if o not in antes]; ms = [o for o in n if o.type == 'MESH']; bpy.context.view_layer.update()
    for o in ms: M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world = Matrix.Identity(4)
    for o in n:
        for c in list(o.users_collection): c.objects.unlink(o)
    return ms
def pon(o, col, loc, rot=(0, 0, 0), esc=1, nombre=None):
    q = bpy.data.objects.new(nombre or o.name, o.data); e = (esc,) * 3 if not hasattr(esc, '__len__') else esc; q.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(e)); col.objects.link(q); return q
def coleccion(n, s=None): c = bpy.data.collections.new(n); (s or bpy.context.scene).collection.children.link(c); return c
def caja(o): v = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); return v.min(0), v.max(0)
def centra(o, base=False):
    a, b = caja(o); c = (a + b) / 2; c[2] = a[2] if base else c[2]; o.data.transform(Matrix.Translation(-Vector(c.tolist()))); return o
def camara(x0, x1, y0, y1, ancho, incl=0, dist=60, orto=True):
    """Cámara de frente que encuadra el rectángulo [x0,x1]×[y0,y1] del juego. incl: grados que mira hacia abajo."""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.type = 'ORTHO'; c.ortho_scale = max(x1 - x0, y1 - y0); c.clip_end = 500
    a = math.radians(incl); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; o.location = (cx, -dist * math.cos(a), cy + dist * math.sin(a)); o.rotation_euler = (math.pi / 2 - a, 0, 0); s.render.resolution_x = ancho; s.render.resolution_y = round(ancho * (y1 - y0) / (x1 - x0)); s.render.resolution_percentage = 100; return o
def cielo(hdr=None, fuerza=1, giro=0, color=None):
    w = bpy.context.scene.world; n = w.node_tree.nodes; l = w.node_tree.links; n.clear(); b = n.new('ShaderNodeBackground'); o = n.new('ShaderNodeOutputWorld'); b.inputs[1].default_value = fuerza; l.new(b.outputs[0], o.inputs[0])
    if hdr: e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{R}/hdri/{hdr}.hdr'); m = n.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, math.radians(giro)); t = n.new('ShaderNodeTexCoord'); l.new(t.outputs['Generated'], m.inputs[0]); l.new(m.outputs[0], e.inputs[0]); l.new(e.outputs[0], b.inputs[0])
    else: b.inputs[0].default_value = (*color, 1)
def sol(dir_, fuerza, color, ang=1.5):
    d = bpy.data.lights.new('sol', 'SUN'); d.energy = fuerza; d.color = color; d.angle = math.radians(ang); o = bpy.data.objects.new('sol', d); o.rotation_euler = Vector(dir_).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def luz(loc, fuerza, color, r=.5, mira=None, area=None):
    d = bpy.data.lights.new('l', 'AREA' if area else 'POINT'); d.energy = fuerza; d.color = color
    if area: d.shape = 'RECTANGLE'; d.size, d.size_y = area
    else: d.shadow_soft_size = r
    o = bpy.data.objects.new('l', d); o.location = loc; bpy.context.scene.collection.objects.link(o)
    if mira: o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
def rinde(nombre, spp=64):
    s = bpy.context.scene; s.cycles.samples = spp; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; s.render.filepath = f'{R}/out/{nombre}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print('LISTO', nombre, s.render.resolution_x, s.render.resolution_y, spp, 'spp', round(time.time() - t, 1), 's', flush=True)
def oscura(o, color=(.3, .26, .26), sat=.5, aspero=None, brillo=None):
    """Tiñe el material de un escaneo: multiplica su color y le baja la saturación."""
    for m in o.data.materials:
        if not m or m.get('listo'): continue
        m['listo'] = 1; n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); e = b.inputs['Base Color']; f = e.links[0].from_socket if e.links else None
        h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = 1; x.inputs['B'].default_value = (*color, 1)
        if f: l.new(f, h.inputs['Color'])
        else: h.inputs['Color'].default_value = e.default_value
        l.new(h.outputs[0], x.inputs['A']); l.new(x.outputs['Result'], e)
        if aspero is not None:
            r = b.inputs['Roughness']
            for k in list(r.links): l.remove(k)
            r.default_value = aspero
        if brillo is not None: b.inputs['Specular IOR Level'].default_value = brillo
def emite(nombre, color, fuerza, ruido=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); e = n.new('ShaderNodeEmission'); o = n.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza; l.new(e.outputs[0], o.inputs[0])
    if ruido: # lava: grietas claras sobre costra oscura
        t = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = ruido; w.inputs['Detail'].default_value = 5; w.inputs['Distortion'].default_value = 1.2; r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[0].color = (.02, .002, 0, 1); r.color_ramp.elements[1].position = .68; r.color_ramp.elements[1].color = (1, .42, .07, 1); k = r.color_ramp.elements.new(.52); k.color = (.75, .1, .01, 1); l.new(t.outputs['Object'], w.inputs['Vector']); l.new(w.outputs[0], r.inputs[0]); l.new(r.outputs[0], e.inputs[0])
    return m
def plano(nombre, pts, mat, col=None):
    d = bpy.data.meshes.new(nombre); d.from_pydata(pts, [], [tuple(range(len(pts)))]); o = bpy.data.objects.new(nombre, d); d.materials.append(mat); (col or bpy.context.scene.collection).objects.link(o); return o
def repite(o, col, loc, rot=(0, 0, 0), esc=1, P=40, borde=8):
    """Lo pone y, si queda cerca del borde, lo repite al otro lado para que la lámina empate consigo misma."""
    r = [pon(o, col, loc, rot, esc)]
    for d in (-P, P):
        if -P / 2 - borde < loc[0] + d < P / 2 + borde: r.append(pon(o, col, (loc[0] + d, loc[1], loc[2]), rot, esc))
    return r
def capas(nombre, spp=64):
    """Guarda color, transparencia y profundidad en un solo EXR."""
    s = bpy.context.scene; bpy.context.view_layer.use_pass_z = True; s.cycles.samples = spp; f = s.render.image_settings
    try: f.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_depth = '32'; s.render.filepath = f'{R}/out/{nombre}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print('LISTO', nombre, s.render.resolution_x, s.render.resolution_y, spp, 'spp', round(time.time() - t, 1), 's', flush=True)
def malla_npz(f, nombre='malla', suave=False):
    d = np.load(f); v, t = d['v'], d['t']; m = bpy.data.meshes.new(nombre); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel()); m.loops.add(len(t) * 3); m.loops.foreach_set('vertex_index', t[:, ::-1].ravel()); m.polygons.add(len(t)); m.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype='i4')); m.polygons.foreach_set('loop_total', np.full(len(t), 3, 'i4')); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.full(len(t), suave)); o = bpy.data.objects.new(nombre, m); bpy.context.scene.collection.objects.link(o); return o
def _im(n, f, color, esc, vec, l):
    e = n.new('ShaderNodeTexImage'); e.image = bpy.data.images.load(f, check_existing=True); e.projection = 'BOX'; e.projection_blend = .45; e.interpolation = 'Cubic'
    if not color: e.image.colorspace_settings.name = 'Non-Color'
    l.new(vec, e.inputs[0]); return e
def mezcla(n, l, a, b, f, modo='MIX', clamp=False):
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = modo; x.clamp_result = clamp
    for s, v in ((x.inputs['Factor'], f), (x.inputs['A'], a), (x.inputs['B'], b)):
        if hasattr(v, 'is_output'): l.new(v, s)
        elif isinstance(v, tuple): s.default_value = (*v, 1) if len(v) == 3 else v
        else: s.default_value = v if s.type == 'VALUE' else (v, v, v, 1)
    return x.outputs['Result']
def roca_mat(nombre, tex, esc, color=(1, 1, 1), sat=.6, relieve=.6, borde=(.45, 1.9), aspero=1.0, brillo=.35):
    """Roca con textura escaneada proyectada por los tres lados. esc: baldosas por unidad (1/esc debe dividir a 40)."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); t = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (esc,) * 3; l.new(t.outputs['Object'], mp.inputs[0]); v = mp.outputs[0]; D = f'{R}/tex/{tex}/'
    h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; l.new(_im(n, D + 'Diffuse.jpg', True, esc, v, l).outputs[0], h.inputs['Color']); c = mezcla(n, l, h.outputs[0], color, 1.0, 'MULTIPLY')
    g = n.new('ShaderNodeNewGeometry'); r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .42; r.inputs['From Max'].default_value = .58; r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = borde; l.new(g.outputs['Pointiness'], r.inputs['Value']); cb = n.new('ShaderNodeCombineColor'); [l.new(r.outputs[0], cb.inputs[i]) for i in range(3)]; c = mezcla(n, l, c, cb.outputs[0], 1.0, 'MULTIPLY'); l.new(c, b.inputs['Base Color'])
    ro = n.new('ShaderNodeMath'); ro.operation = 'MULTIPLY'; ro.inputs[1].default_value = aspero; l.new(_im(n, D + 'Rough.jpg', False, esc, v, l).outputs[0], ro.inputs[0]); l.new(ro.outputs[0], b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value = brillo
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = relieve; bu.inputs['Distance'].default_value = .12 / esc * .25; l.new(_im(n, D + 'Displacement.jpg', False, esc, v, l).outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); return m
def terreno_mat(nombre, roca, pasto, er, ep, crr=(1, 1, 1), cpp=(1, 1, 1), sr=.8, sp=.9, corte=(.55, .8), relieve=.7, mancha=1.2):
    """Roca en lo empinado y pasto en lo plano, con el borde roto por manchas."""
    m = roca_mat(nombre, roca, er, crr, sr, relieve); n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); base = b.inputs['Base Color'].links[0].from_socket; t = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (ep,) * 3; l.new(t.outputs['Object'], mp.inputs[0]); h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sp; l.new(_im(n, f'{R}/tex/{pasto}/Diffuse.jpg', True, ep, mp.outputs[0], l).outputs[0], h.inputs['Color']); c = mezcla(n, l, h.outputs[0], cpp, 1.0, 'MULTIPLY')
    g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['True Normal'], s.inputs[0]); r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = mancha; r.inputs['Detail'].default_value = 4; l.new(t.outputs['Object'], r.inputs['Vector']); a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = -.25; l.new(r.outputs[0], a.inputs[0]); d = n.new('ShaderNodeMath'); d.operation = 'ADD'; l.new(s.outputs[2], d.inputs[0]); l.new(a.outputs[0], d.inputs[1]); q = n.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; q.inputs['From Min'].default_value, q.inputs['From Max'].default_value = corte; l.new(d.outputs[0], q.inputs['Value']); l.new(mezcla(n, l, base, c, q.outputs[0]), b.inputs['Base Color']); return m
def puntos(o, n, cond, semilla=1):
    """Puntos al azar sobre la malla, repartidos por área, que cumplan cond(posición, normal)."""
    m = o.data; k = len(m.polygons); a = np.empty(k, 'f'); c = np.empty(k * 3, 'f'); nn = np.empty(k * 3, 'f'); m.polygons.foreach_get('area', a); m.polygons.foreach_get('center', c); m.polygons.foreach_get('normal', nn); c = c.reshape(-1, 3); nn = nn.reshape(-1, 3); w = a * cond(c, nn).astype('f'); g = np.random.default_rng(semilla); i = g.choice(k, n, p=w / w.sum()); return c[i], nn[i]
