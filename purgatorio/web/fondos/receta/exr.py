import OpenEXR, numpy as np
def capas(f):
    d = {}
    for p in OpenEXR.File(f).parts:
        for k, v in p.channels.items(): d[k.split('ViewLayer.')[-1]] = v.pixels.astype('f4')
    return d
def lee(f):
    d = capas(f)
    for k in ('Combined', 'RGBA', 'RGB'):
        if k in d: return d[k].copy()
    return np.dstack([d[c] for c in ('R', 'G', 'B', 'A') if c in d])
