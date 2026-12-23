# Cordillera lejana: ruido de crestas y erosión de lluvia sobre una altura periódica en x
import sys; from vol import *; from numba import njit; from scipy.ndimage import gaussian_filter
t0 = time.time(); N = int(sys.argv[1]) if len(sys.argv) > 1 else 1000; nx, ny = N, int(N * .8); vox = 40 / nx; rng = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 5); F = (nx, ny)
def ru(lM, lm, b): q = np.fft.rfft2(rng.standard_normal((nx, ny * 2))); k = np.sqrt(np.fft.fftfreq(nx, vox)[:, None] ** 2 + np.fft.rfftfreq(ny * 2, vox)[None] ** 2); k[0, 0] = 1e9; q *= np.where((k > 1 / lM) & (k < 1 / lm), k ** -b, 0); r = np.fft.irfft2(q, (nx, ny * 2))[:, :ny]; return r / r.std()
from scipy.ndimage import map_coordinates
wx, wy = ru(16, 2, 2.4) * 1.1, ru(16, 2, 2.4) * 1.1; I, J = np.meshgrid(np.arange(nx), np.arange(ny), indexing='ij'); W = lambda q: map_coordinates(q, [I + wx / vox, np.clip(J + wy / vox, 0, ny - 1)], order=1, mode='grid-wrap')
h = np.zeros(F); amp = 1; peso = 1
for lM in (13, 6.5, 3.2, 1.6, .8): n = W(ru(lM, lM * .55, 1.0)); c = (1 - np.minimum(np.abs(n) * .62, 1)) ** 1.45; h += c * amp * peso; peso = np.clip(c * 1.5, 0, 1); amp *= .5
x = -20 + np.arange(nx) * vox; y = np.arange(ny) * vox; env = np.interp(y, [0, 5, 12, 20, 27, 32], [.10, .28, .55, .95, 1.1, .6]); h = h * env[None] * 1.95 * (1 + .22 * ru(18, 9, 1)); h = gaussian_filter(h, 1, mode=('wrap', 'nearest')) / vox
@njit(cache=True)
def lluvia(h, n, sem):
    np.random.seed(sem); X, Y = h.shape; R = 2
    for g in range(n):
        px = np.random.random() * X; py = np.random.random() * (Y - 3) + 1; dx = dy = 0.; v = 1.; ag = 1.; se = 0.
        for _ in range(64):
            i, j = int(px), int(py); u, w = px - i, py - j; i1 = (i + 1) % X; a, b, c, d = h[i, j], h[i1, j], h[i, j + 1], h[i1, j + 1]; gx = (b - a) * (1 - w) + (d - c) * w; gy = (c - a) * (1 - u) + (d - b) * u; z = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + d * u * w
            dx = dx * .08 - gx * .92; dy = dy * .08 - gy * .92; l = (dx * dx + dy * dy) ** .5
            if l < 1e-6: break
            dx /= l; dy /= l; nxp = (px + dx) % X; nyp = py + dy
            if nyp < 1 or nyp > Y - 3: break
            i2, j2 = int(nxp), int(nyp); u2, w2 = nxp - i2, nyp - j2; i3 = (i2 + 1) % X; z2 = h[i2, j2] * (1 - u2) * (1 - w2) + h[i3, j2] * u2 * (1 - w2) + h[i2, j2 + 1] * (1 - u2) * w2 + h[i3, j2 + 1] * u2 * w2; dz = z2 - z; cap = max(-dz, .01) * v * ag * 5
            if se > cap or dz > 0:
                q = min(dz, se) if dz > 0 else (se - cap) * .3; se -= q; h[i, j] += q * (1 - u) * (1 - w); h[i1, j] += q * u * (1 - w); h[i, j + 1] += q * (1 - u) * w; h[i1, j + 1] += q * u * w
            else:
                q = min((cap - se) * .3, -dz); s = 0.
                for A in range(-R, R + 1):
                    for B in range(-R, R + 1): s += max(0., R + .5 - (A * A + B * B) ** .5)
                for A in range(-R, R + 1):
                    for B in range(-R, R + 1):
                        jj = j + B
                        if 0 <= jj < Y: h[(i + A) % X, jj] -= q * max(0., R + .5 - (A * A + B * B) ** .5) / s
                se += q
            v = (max(0., v * v - dz * 4)) ** .5; ag *= .985; px, py = nxp, nyp
    return h
@njit(cache=True)
def talud(h, T, n):
    # Derrumbes: ninguna ladera queda más parada que T
    X, Y = h.shape
    for _ in range(n):
        g = np.zeros_like(h)
        for i in range(X):
            for j in range(1, Y - 1):
                m = 0.; a = b = 0
                for A, B in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = h[i, j] - h[(i + A) % X, j + B]
                    if q > m: m = q; a, b = A, B
                if m > T: k = (m - T) * .3; g[i, j] -= k; g[(i + a) % X, j + b] += k
        h += g
    return h
h = talud(h, .95, 60); h = lluvia(h, int(nx * ny * .32), 3); h = talud(h, 1.05, 40) * vox; print('erosión', round(time.time() - t0, 1), h.min().round(2), h.max().round(2), flush=True); h = gaussian_filter(h, .6, mode=('wrap', 'nearest'))
np.savez(os.environ.get('TALLER', 'taller') + '/z/sierra.npz', h=h.astype('f4'), vox=vox)
