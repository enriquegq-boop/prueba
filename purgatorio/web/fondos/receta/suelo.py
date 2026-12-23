# La corteza: pradera arriba, corte de tierra al frente y roca con estalactitas abajo. Periódica en x
import sys; from vol import *; from scipy.ndimage import gaussian_filter, label
vox = float(sys.argv[1]) if len(sys.argv) > 1 else .08; rng = np.random.default_rng(12); t0 = time.time(); nx = round(40 / vox); vox = 40 / nx; Y0, YM, Z0, Z1 = -.4, 15, -12.2, -3.6; ny, nz = round((YM - Y0) / vox), round((Z1 - Z0) / vox); F = (nx, ny, nz); print(F, flush=True)
x = (-20 + np.arange(nx) * vox).astype('f4')[:, None, None]; y = (Y0 + np.arange(ny) * vox).astype('f4')[None, :, None]; z = (Z0 + np.arange(nz) * vox).astype('f4')[None, None, :]
def r2(l, s): q = np.random.default_rng(s).standard_normal((nx, ny)).astype('f4'); q = gaussian_filter(q, l / vox / 4, mode=('wrap', 'nearest')); return (q / q.std())[:, :, None]
gr = 3; Fc = tuple(-(-n // gr) for n in F)
def ruido(lM, lm, b): q = fbm(Fc, 40 / Fc[0], lM, lm, b, rng); return zoom(q, [n / m for n, m in zip(F, Fc)], order=1, mode='grid-wrap', grid_mode=True)[:nx, :ny, :nz]
wx, wy, det = ruido(8, .8, 2.1), ruido(8, .8, 2.1), ruido(3, .35, 1.8); print('ruido', round(time.time() - t0, 1), flush=True)
arriba = -5.75 + .092 * (y - 1) + .16 * r2(7, 1) + .055 * r2(1.8, 2) + .25 * np.clip((y - 9) / 5, 0, 1) * r2(9, 3); prof = arriba - z
frente = 1.15 + .42 * wy + .10 * det - .34 * np.clip(1 - prof / .45, 0, 1) + .55 * np.clip((prof - .5) / 2.2, 0, 1); abajo = -8.32 + .35 * np.sin(x * np.pi / 10 + .4) + .30 * np.sin(x * np.pi / 4 + 1) + .45 * wx + .02 * y
f = smin(smin(prof, z - abajo, .35), y - frente, .12); fina = np.zeros(F, 'f4')
for k in range(150):
    a, b = rng.uniform(-20, 20), rng.uniform(1.6, 9) if k % 3 else rng.uniform(1.5, 3.2); c = min(abs((a - 3.4 + 20) % 40 - 20), 9); l = rng.uniform(.5, 1.0 + 2.3 * np.clip((c - 2.5) / 5, 0, 1)); r = l * rng.uniform(.09, .14) + .1; top = -8.0
    zz = (z - (top - l)) / l; R = np.where(zz > 0, r * (.1 + .9 * np.clip(zz, 0, 1.4) ** .8), .1 * r + zz * 2); w = r + 1.1; xi = np.nonzero(np.abs((x[:, 0, 0] - a + 20) % 40 - 20) < w)[0]; yi = np.nonzero(np.abs(y[0, :, 0] - b) < w)[0]; ix = np.ix_(xi, yi, range(nz)); d = np.sqrt(np.square((x[xi] + wx[ix] * .14 - a + 20) % 40 - 20) + np.square(y[:, yi] + wy[ix] * .14 - b)); g = smin((R - d) * .9, prof[ix], .1); f[ix] = smax(f[ix], g, .2); fina[ix] = np.maximum(fina[ix], np.clip(1.2 - (d - R) / .3, 0, 1) * (zz < .95))
band = np.abs(f) < .7; ix = np.nonzero(band); p = np.stack([-20 + ix[0] * vox, Y0 + ix[1] * vox, Z0 + ix[2] * vox], 1).astype('f4'); pr = np.broadcast_to(prof, F)[ix]; print('banda', len(p), round(time.time() - t0, 1), flush=True); p += np.stack([wx[ix], wy[ix], det[ix]], 1) * .08; C = ((-20, Y0 - 1, Z0 - 1), (20, YM + 1, Z1 + 1)); D = 0; duro = np.clip((pr - .5) / .9, 0, 1)
for tam, amp, ap in ((1.3, .26, (1, 1, .8)), (.55, .14, (1, 1, .75)), (.24, .06, (1, 1, .8))): q, _ = bloques(p, tam, rng, C, aplana=ap); D = D + amp * np.clip(q, -2, 2)
f[ix] += D * (.10 + .90 * duro) * np.clip(pr / .25, 0, 1) * (1 - .9 * fina[ix]); f += det * .03 * np.clip(prof / .2, 0, 1); f[:, 0] = f[:, -1] = -1; f[:, :, 0] = f[:, :, -1] = -1
f = gaussian_filter(f, .4, mode='nearest'); l, k = label(f > 0); g = np.bincount(l.ravel()); g[0] = 0; f = np.where((l > 0) & (l != g.argmax()), -.3, f); v, t = malla(f, vox, (-20, Y0, Z0), 40); i = np.clip(((v - [-20, Y0, Z0]) / vox).round().astype(int), 0, np.array(F) - 1); print('malla', len(v), len(t), round(time.time() - t0, 1), flush=True); np.savez(os.environ.get('TALLER', 'taller') + '/z/suelo.npz', v=v, t=t, prof=(arriba[:, :, 0][i[:, 0], i[:, 1]] - v[:, 2]).astype('f4'))
