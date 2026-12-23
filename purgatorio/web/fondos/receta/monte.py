# Montaña del purgatorio: siete terrazas con riscos quebrados y repisas. Volumen centrado en x=y=0, base en z=0, cima en z≈H
import sys; from vol import *; from scipy.ndimage import gaussian_filter
vox = float(sys.argv[1]) if len(sys.argv) > 1 else .06; rng = np.random.default_rng(21); t0 = time.time(); L, H = 6.6, 8.6; n = round(2 * L / vox); nz = round((H + 1.6) / vox); a = ((np.arange(n) + .5) * vox - L).astype('f4'); x, y, z = a[:, None, None], a[None, :, None], ((np.arange(nz)) * vox - 1).astype('f4')[None, None, :]; F = (n, n, nz); print(F, flush=True)
def ruido(lM, lm, b): g = 3; Fc = tuple(-(-k // g) for k in F); q = fbm(Fc, vox * g, lM, lm, b, rng); return zoom(q, [k / m for k, m in zip(F, Fc)], order=1, mode='grid-wrap', grid_mode=True)[:n, :n, :nz]
wx, wy, det = ruido(6, .7, 2.1), ruido(6, .7, 2.1), ruido(2.4, .3, 1.9); print('ruido', round(time.time() - t0, 1), flush=True)
m2 = lambda s: gaussian_filter(np.random.default_rng(s).standard_normal((n, n)).astype('f4'), 1.05 / vox, mode='wrap'); A2, B2, C2 = [(lambda q: (q / q.std())[:, :, None])(m2(s)) for s in (4, 5, 8)]; f2 = gaussian_filter(np.random.default_rng(6).standard_normal((n, n)).astype('f4'), .34 / vox, mode='wrap'); f2 = (f2 / f2.std())[:, :, None]
X, Y = x + .34 * A2 + .10 * f2 + .10 * wx, y + .34 * B2 + .10 * wy; r = np.sqrt(X * X + Y * Y); ang = np.arctan2(Y, X)
# Perfil: cada terraza es un risco casi a plomo y una repisa que baja en espiral suave
zz = z + .17 * np.sin(ang + .6) + .10 * C2 + .03 * wy; f = np.full(F, -9, 'f4'); alt = [0, 1.7, 2.95, 4.1, 5.15, 6.1, 6.95, 7.7]; rad = [5.0, 4.2, 3.47, 2.8, 2.2, 1.66, 1.18]
for i in range(7):
    z0, z1 = alt[i], alt[i + 1]; u = (zz - z0) / (z1 - z0); R = rad[i] - .26 * np.clip(u, -1, 1) + .16 * np.clip(.35 - u, 0, 2) ** 1.4 * 2.2; g = smin((R - r) * .95, (z1 - zz) + .10 * np.clip((R - r), 0, 1.2), .08); f = smax(f, g, .10)
f = smax(f, .9 * (.35 + .9 * np.clip(6.6 - r, 0, 6) / 6 - zz) + .12 * det, .5)  # falda que se pierde en el valle
plano = np.clip(1 - np.abs(np.gradient(f, axis=2)) * 0, 0, 1); f += det * .035
band = np.abs(f) < .6; ix = np.nonzero(band); p = np.stack([a[ix[0]], a[ix[1]], ix[2] * vox - 1], 1).astype('f4'); print('banda', len(p), round(time.time() - t0, 1), flush=True)
p += np.stack([wx[ix], wy[ix], det[ix]], 1) * .06; gz = np.gradient(f, vox, axis=2)[ix]; pared = np.clip(1.15 + gz * 1.25, 0, 1); C = ((-L - 1, -L - 1, -2), (L + 1, L + 1, H + 2)); D = 0
for tam, amp, ap in ((.8, .115, (1, 1, 2.4)), (.34, .07, (1, 1, 1.9)), (.15, .032, (1, 1, 1.5))): q, _ = bloques(p, tam, rng, C, P=0, aplana=ap); D = D + amp * np.clip(q, -2, 2)
f[ix] += D * (.12 + .88 * pared); f[:, :, 0] = -1; f[0] = f[-1] = -1; f[:, 0] = f[:, -1] = -1; from scipy.ndimage import label; f = gaussian_filter(f, .55); l, k = label(f > 0); g = np.bincount(l.ravel()); g[0] = 0; f = np.where((l > 0) & (l != g.argmax()), -.3, f); v, t = malla(f, vox, (a[0], a[0], -1)); print('malla', len(v), len(t), round(time.time() - t0, 1), flush=True); np.savez(os.environ.get('TALLER', 'taller') + '/z/monte.npz', v=v, t=t)
