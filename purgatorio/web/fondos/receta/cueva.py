# Volumen de la caverna. rock: f>0. Ejes de Blender: x ancho, y hondo, z alto
import sys; from vol import *
vox = float(sys.argv[1]) if len(sys.argv) > 1 else .1; rng = np.random.default_rng(7); t0 = time.time(); X0, Y0, Z0, Z1, YM = -20, 1, -23.5, -5, 31
nx = round(40 / vox); vox = 40 / nx; ny, nz = round((YM - Y0) / vox), round((Z1 - Z0) / vox); x = (X0 + np.arange(nx) * vox).astype('f4')[:, None, None]; y = (Y0 + np.arange(ny) * vox).astype('f4')[None, :, None]; z = (Z0 + np.arange(nz) * vox).astype('f4')[None, None, :]; F = (nx, ny, nz); print(F, flush=True)
gr = max(1, round(.24 / vox)); Fc = tuple(-(-n // gr) for n in F)
def ruido(lmax, lmin, b): q = fbm(Fc, 40 / Fc[0], lmax, lmin, b, rng); return zoom(q, [n / m for n, m in zip(F, Fc)], order=2, mode='grid-wrap', grid_mode=True)[:nx, :ny, :nz] if gr > 1 else q
wx, wy, big = ruido(14, 2.5, 2.2), ruido(14, 2.5, 2.2), ruido(9, 1.2, 2.3); print('ruido', round(time.time() - t0, 1), flush=True)
dx = lambda c: (x + wx * .55 - c + 20) % 40 - 20
techo = z + 7.7 + .8 * np.sin(x * np.pi / 10 + 1.3) + .45 * np.sin(x * np.pi / 4)
fondo = y - (25.5 + 2.2 * np.sin(x * np.pi / 10 - .6) + 1.4 * np.sin(x * np.pi / 4 + 2) - .14 * np.abs(z + 14) ** 1.2)
f = smax(techo, fondo, 3.5)
# Columnas: anchas arriba y abajo, delgadas en la mitad
COL = [(-11.6, 6.5, 1.5, .1), (-16.6, 12.5, 1.9, -.1), (-7.6, 14.5, 1.0, .12), (8.1, 12.5, 1.15, -.1), (12.4, 6.8, 1.55, .05), (15.8, 17, 1.4, .1), (3.2, 21.5, 1.2, -.05), (-2.8, 23, .8, .05), (-12.6, 19.5, 1.2, 0), (19.6, 22.5, 1.1, 0)]
for a, b, r, i in COL:
    u = (z + 15) / 7.5; R = r * (.62 + .5 * np.abs(u) ** 2.2 + .28 * np.clip(-u, 0, 2) ** 3); d = np.sqrt(np.square(dx(a) - i * (z + 15)) + np.square((y + wy * .5 - b) * .85)); f = smax(f, R - d, 1.3)
# Estalactitas: gruesas donde nacen, en racimos, y más largas lejos del centro
fina = np.zeros(F, 'f4')
def aguja(a, b, l, r, top):
    zz = (z - (top - l)) / l; R = np.where(zz > 0, r * (.12 + .88 * np.clip(zz, 0, 1.3) ** .8), .12 * r + zz * 2); w = max(2.6, r + 1.2); x_i = np.nonzero(np.abs((x[:, 0, 0] - a + 20) % 40 - 20) < w)[0]; y_i = np.nonzero(np.abs(y[0, :, 0] - b) < w)[0]; ix = np.ix_(x_i, y_i, range(nz)); d = np.sqrt(np.square(((x[x_i] + wx[ix] * .22 * (1 + zz * .5) - a + 20) % 40 - 20)) + np.square(y[:, y_i] + wy[ix] * .22 - b)); f[ix] = smax(f[ix], (R - d) * .9, .22); fina[ix] = np.maximum(fina[ix], np.clip(1.2 - (d - R) / .35, 0, 1) * np.clip(zz * 1.1 < 1, 0, 1) * np.clip((-8.2 - z) / 1.2, 0, 1))
for k in range(92):
    a, b = rng.uniform(-20, 20), rng.uniform(3, 24); c = min(abs((a + 20) % 40 - 20), 7) / 7 if b < 12 else .8; l = rng.uniform(1.8, 3.0 + 5.6 * c * rng.random()); r = l * rng.uniform(.075, .115) + .15; aguja(a, b, l, r, -7.6)
    for j in range(rng.integers(1, 5)): q = l * rng.uniform(.25, .7); aguja(a + rng.normal(0, .8), b + rng.normal(0, .8), q, q * .09 + .11, -7.7)
# Piso: islas y agujas de roca pegadas a paredes y columnas; en el resto manda la lava
isla = np.clip((y - 13) / 12, 0, 1) * .8 + .0 * x
for a, b, r, i in COL: isla = np.maximum(isla, np.clip(1.6 - np.sqrt(np.square((x - a + 20) % 40 - 20) + np.square(y - b)) / (r * 2.3), 0, 1.1))
f = smax(f, -(z + 23.1) + 2.1 * isla + .7 * big, .8)
f += big * (.26 - .18 * fina) * (1 - .5 * np.clip((z + 11) / 3, 0, 1)); band = np.abs(f) < .95; ix = np.nonzero(band); p = np.stack([X0 + ix[0] * vox, Y0 + ix[1] * vox, Z0 + ix[2] * vox], 1).astype('f4'); print('banda', len(p), round(time.time() - t0, 1), flush=True)
p += np.stack([wx[ix], wy[ix], big[ix]], 1) * .12; C = ((-20, Y0 - 2, Z0 - 2), (20, YM + 2, Z1 + 2)); D = 0
for tam, amp, ap in ((2.2, .40, (1, 1, 1.7)), (.95, .22, (1, 1, 1.5)), (.42, .10, (1, 1, 1.3))): q, _ = bloques(p, tam, rng, C, aplana=ap); D = D + amp * np.clip(q, -2, 2)
f[ix] += D * (1 - .72 * fina[ix]); f[:, -1] = 9
from scipy.ndimage import gaussian_filter, label; f = gaussian_filter(f, .38, mode='nearest'); l, n = label(f > 0); g = np.bincount(l.ravel()); g[0] = 0; f = np.where((l > 0) & (l != g.argmax()), -.5, f); print('sueltas', n - 1, flush=True); v, t = malla(f, vox, (X0, Y0, Z0), 40); print('malla', len(v), len(t), round(time.time() - t0, 1), flush=True); np.savez(os.environ.get('TALLER', 'taller') + '/z/cueva.npz', v=v, t=t)
