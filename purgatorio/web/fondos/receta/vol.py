# Volúmenes de roca: ruido periódico en x, bloques quebrados y malla
import numpy as np, os, time
from scipy.spatial import cKDTree
from scipy.ndimage import zoom
from skimage.measure import marching_cubes
def fbm(forma, vox, lam_max, lam_min, beta, rng):
    """Ruido fractal periódico (rms 1): longitudes de onda entre lam_min y lam_max, en unidades del juego."""
    q = np.fft.rfftn(rng.standard_normal(forma, dtype='f4')); k = np.sqrt(sum(np.square(f) for f in np.meshgrid(*[np.fft.fftfreq(n, vox) for n in forma[:-1]], np.fft.rfftfreq(forma[-1], vox), indexing='ij', sparse=True))); k[0, 0, 0] = 1e9; q *= np.where((k > 1 / lam_max) & (k < 1 / lam_min), k ** -beta, 0); r = np.fft.irfftn(q, forma).astype('f4'); return r / r.std()
def bloques(p, tam, rng, caja, P=40, aplana=(1, 1, 1), gira=.55):
    """Roca quebrada: cada celda es un bloque con su propio saliente e inclinación. Devuelve el desplazamiento en cada punto."""
    a, b = caja; ap = np.array(aplana); n = int(np.prod((np.array(b) - a) / (tam * ap))); c = (rng.random((n, 3)) * (np.array(b) - a) + a).astype('f4'); of = rng.normal(0, 1, n).astype('f4'); g = rng.normal(0, 1, (n, 3)).astype('f4')
    if P: c = np.concatenate([c, c - [P, 0, 0], c + [P, 0, 0]]).astype('f4'); of = np.tile(of, 3); g = np.tile(g, (3, 1))
    d, i = cKDTree(c / ap).query(p / ap, workers=4); q = (p - c[i]) / tam; return of[i] * (1 - gira) + (g[i] * q).sum(1) * gira * 1.6, d
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def malla(f, vox, org, P=None):
    if P: f = np.concatenate([f, f[:1]], 0)  # cierra el empate en x
    v, t, n, _ = marching_cubes(f, 0); v = v * vox + np.array(org); return v.astype('f4'), t.astype('i4')
