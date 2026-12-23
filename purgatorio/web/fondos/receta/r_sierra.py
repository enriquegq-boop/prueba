# Uso: r_sierra.py <ancho> <muestras>
import sys; from comun import *; from comun import _im
W, N = int(sys.argv[1]), int(sys.argv[2]); s = limpia(); d = np.load(f'{R}/z/sierra.npz'); h, vox = d['h'], float(d['vox']); nx, ny = h.shape; h = np.concatenate([h[-nx // 8:], h, h[:nx // 8 + 1]]); mx = h.shape[0]; X, Y = np.meshgrid(-20 + (np.arange(mx) - nx // 8) * vox, np.arange(ny) * vox, indexing='ij'); v = np.stack([X, Y, h], -1).reshape(-1, 3).astype('f'); i = (np.arange(mx - 1)[:, None] * ny + np.arange(ny - 1)[None]).ravel(); q = np.stack([i, i + ny, i + ny + 1, i + 1], 1).astype('i4')
m = bpy.data.meshes.new('s'); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel()); m.loops.add(q.size); m.loops.foreach_set('vertex_index', q.ravel()); m.polygons.add(len(q)); m.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype='i4')); m.polygons.foreach_set('loop_total', np.full(len(q), 4, 'i4')); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(q), bool)); o = bpy.data.objects.new('s', m); s.collection.objects.link(o)
t = terreno_mat('sierra', 'cliff_side', 'aerial_grass_rock', .5, .4, (.95, .9, .88), (.30, .44, .22), .45, 1.0, (.66, .86), 1.0, 1.5); n = t.node_tree.nodes; l = t.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); base = b.inputs['Base Color'].links[0].from_socket
# Nieve: arriba y donde no es a plomo
tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sp.inputs[0]); g = n.new('ShaderNodeNewGeometry'); sn = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], sn.inputs[0]); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.1; no.inputs['Detail'].default_value = 6; l.new(tc.outputs['Object'], no.inputs['Vector'])
def ma(op, a, b_, c=None):
    k = n.new('ShaderNodeMath'); k.operation = op
    for i, w in enumerate((a, b_, c)):
        if w is None: continue
        if hasattr(w, 'is_output'): l.new(w, k.inputs[i])
        else: k.inputs[i].default_value = w
    return k.outputs[0]
def rg(x, a, b_): k = n.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; k.inputs['From Min'].default_value = a; k.inputs['From Max'].default_value = b_; l.new(x, k.inputs['Value']); return k.outputs[0]
al = ma('ADD', sp.outputs[2], ma('MULTIPLY_ADD', no.outputs[0], 1.6, -.8)); nieve = ma('MULTIPLY', rg(al, 2.0, 2.7), rg(sn.outputs[2], .55, .74)); l.new(mezcla(n, l, base, (.86, .89, .95), nieve), b.inputs['Base Color']); o.data.materials.append(t)
cielo('kloofendal_48d_partly_cloudy_puresky_2k', .5, 100); sol((.80, .42, -.42), 4.6, (1, .78, .54), .8); camara(-20, 20, 0, 9.4, W, 8); capas('sierra', N)
