# Recorta nubes con transparencia: pixel = a·nube + (1-a)·cielo. El cielo se ajusta con los puntos despejados y «a» sale de cuánto azul falta.
import os, cv2, numpy as np, sys, time; from scipy.ndimage import label, binary_dilation, gaussian_filter
D = os.environ.get('TALLER', 'taller') + '/'; IM = np.load(D + 'z/k48.npy', mmap_mode='r')
def vista(az, el, fov, w, h, giro=0):
    W = IM.shape[1]; f = w / 2 / np.tan(np.radians(fov / 2)); x, y = np.meshgrid(np.arange(w) - w / 2 + .5, -(np.arange(h) - h / 2 + .5)); d = np.stack([x, y, np.full_like(x, f)], -1).astype('f4'); d /= np.linalg.norm(d, axis=-1, keepdims=True); e = np.radians(el); Y = d[..., 1] * np.cos(e) + d[..., 2] * np.sin(e); Z = -d[..., 1] * np.sin(e) + d[..., 2] * np.cos(e); a = np.unwrap(np.arctan2(d[..., 0], Z), axis=1) + np.radians(az); b = np.arcsin(np.clip(Y, -1, 1)); X = a / (2 * np.pi) * W - .5; V = (.5 - b / np.pi) * W / 2 - .5; x0, y0 = int(np.floor(X.min())) - 3, max(0, int(V.min()) - 3); x1, y1 = int(X.max()) + 4, min(IM.shape[0], int(V.max()) + 4)
    r = np.take(IM[y0:y1], np.arange(x0, x1) % W, axis=1).astype('f4'); r = np.minimum(np.nan_to_num(r, posinf=60), 60); return cv2.remap(r, (X - x0).astype('f4'), (V - y0).astype('f4'), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0)
def recorta(n, az, el, fov, w, h, sem, corte=None, dur=1.12):
    """sem: puntos (en fracción de ancho y alto) dentro de la nube que se quiere."""
    c = vista(az, el, fov, w, h); R, G, B = c[..., 0], c[..., 1], c[..., 2]; x, y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); P = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1); q = (B - R) / (B + R + 1e-6); L = gaussian_filter(q, 3); ok = L > np.percentile(L, 78)
    for _ in range(5):
        A = P[ok][::7]; S = np.stack([P @ np.linalg.lstsq(A, c[..., k][ok][::7], rcond=None)[0] for k in range(3)], -1); a = 1 - (B - 1.03 * R) / np.maximum(S[..., 2] - 1.03 * S[..., 0], .02); s = gaussian_filter(a, 3); ok = (s < .06) & (s > -.25)
        if ok.sum() < 2000: ok = s < np.percentile(s, 15)
    lu0 = c.mean(-1); sl = np.maximum(S.mean(-1), .02); a = np.maximum(a, np.clip((gaussian_filter(lu0, 1) / sl - 1.35) / 1.1, 0, 1)); a = np.clip((a - .05) / .95, 0, 1); g = gaussian_filter(a, 5) > .10; l, _ = label(g); m = np.zeros_like(g)
    for u, v in sem: # la mancha más cercana al punto
        i, j = int(v * h), int(u * w); r = w // 8; z = l[max(0, i - r):i + r, max(0, j - r):j + r]; yy, xx = np.nonzero(z)
        if len(yy): k = z[(lambda t: (yy[t], xx[t]))(np.argmin((yy - min(i, r)) ** 2 + (xx - min(j, r)) ** 2))]; m |= l == k
    if corte: # deja fuera lo que está por encima o por debajo de una línea
        for (u0, v0, u1, v1) in corte: m &= ((x + 1) / 2 - u0) * (v1 - v0) - ((y + 1) / 2 - v0) * (u1 - u0) < 0
    m = gaussian_filter(binary_dilation(m, iterations=7).astype('f4'), 4); a = a * m; q_ = max(1, w // 600); ref = gaussian_filter(cv2.dilate(a[::q_, ::q_].astype('f4'), np.ones((25, 25), 'u1')), 9); ref = cv2.resize(ref, (w, h), interpolation=cv2.INTER_LINEAR); a = np.clip(a / np.maximum(ref * .82, .42), 0, 1); a = a * a * (3 - 2 * a) * .5 + a * .5; pre = np.clip(c - (1 - a[..., None]) * S, 0, None) * (a[..., None] > .003); lu = pre.mean(-1) / np.maximum(a, .02); den = a > .5; p0, p1 = np.percentile(lu[den], [4, 96]); t_ = np.clip((lu - p0) / (p1 - p0), 0, 1.25)[..., None]; tin = np.array([.50, .585, .74]) * (1 - np.clip(t_, 0, 1)) + np.array([1.0, .955, .87]) * np.clip(t_, 0, 1) + np.clip(t_ - 1, 0, 1) * 1.2; org = pre / np.maximum(a[..., None], .02) / p1; col = tin * .78 + np.clip(org, 0, 1.6) * .22; pre = col * a[..., None]; o = np.dstack([pre, a]).astype('f4'); ys, xs = np.nonzero(a > .01); o = o[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]; np.save(D + f'z/n_{n}.npy', o.astype('f2')); print(n, o.shape, 'alfa medio', round(float(a[m > .5].mean()), 2), 'borde', round(float(max(a[0].max(), a[-1].max(), a[:, 0].max(), a[:, -1].max())), 2), flush=True); return o
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
L = dict(a=(75, 48, 62, 2400, 1700, [(.62, .45), (.45, .5)]), b=(76, 27, 46, 1800, 1200, [(.5, .5), (.3, .5)]), c=(140, 28, 34, 1500, 1000, [(.5, .5)]), d=(172, 20, 20, 900, 700, [(.6, .6)]), e=(195, 23, 22, 900, 800, [(.5, .65), (.5, .25)]), f=(226, 26, 32, 1300, 900, [(.6, .55)]), g=(316, 50, 58, 2200, 1600, [(.55, .4)]), h=(300, 24, 40, 1700, 900, [(.6, .4), (.2, .7)]), i=(347, 13, 22, 1000, 700, [(.45, .55)]), j=(15, 13, 30, 1300, 700, [(.35, .5), (.6, .5)]), k=(20, 55, 64, 2400, 1700, [(.6, .3), (.45, .45)]))
def franja(n, az0, az1, el0, el1, esc=1.):
    """Trozo del horizonte tal como está en la foto (sin cambiar de perspectiva)."""
    W = IM.shape[1]; g = W / 360; x = np.arange(int(az0 * g), int(az1 * g)) % W; y0, y1 = int((90 - el1) * g), int((90 - el0) * g); c = np.take(IM[y0:y1], x, axis=1).astype('f4'); c = np.minimum(np.nan_to_num(c, posinf=60), 60)
    if esc != 1: c = cv2.resize(c, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA)
    h, w = c.shape[:2]; R, B = c[..., 0], c[..., 2]; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); P = np.stack([np.ones_like(X), X, Y, X * Y, X * X, Y * Y, X ** 3, X * X * Y], -1); q = (B - R) / (B + R + 1e-6); L = gaussian_filter(q, 4); ok = L > np.percentile(L, 72)
    for _ in range(6):
        S = np.stack([P @ np.linalg.lstsq(P[ok][::23], c[..., k][ok][::23], rcond=None)[0] for k in range(3)], -1); a = 1 - (B - 1.03 * R) / np.maximum(S[..., 2] - 1.03 * S[..., 0], .02); s = gaussian_filter(a, 4); ok = (s < .06) & (s > -.3)
        if ok.sum() < 5000: ok = s < np.percentile(s, 12)
    a = np.clip((a - .05) / .95, 0, 1); ref = gaussian_filter(cv2.dilate(a[::4, ::4], np.ones((21, 21), 'u1')), 8); ref = cv2.resize(ref, (w, h), interpolation=cv2.INTER_LINEAR); a = np.clip(a / np.maximum(ref * .85, .4), 0, 1); a = a * a * (3 - 2 * a) * .5 + a * .5; pre = np.clip(c - (1 - a[..., None]) * S, 0, None); o = np.dstack([pre / np.maximum(a[..., None], .02), a]).astype('f4'); np.save(D + f'z/f_{n}.npy', o.astype('f2')); print(n, o.shape, flush=True); return o
if __name__ == '__main__':
    from multiprocessing import Pool
    def uno(n):
        o = recorta(n, *L[n]); k = min(470 / o.shape[1], 320 / o.shape[0]); q = cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); t = np.zeros((330, 480, 3), 'f4') + np.array([.07, .23, .55], 'f4'); t[:, 240:] = [.95, .62, .36]; t[4:4 + q.shape[0], 4:4 + q.shape[1]] = t[4:4 + q.shape[0], 4:4 + q.shape[1]] * (1 - q[..., 3:]) + q[..., :3]; t = (srgb(t) * 255).astype('u1')[..., ::-1].copy(); cv2.putText(t, n, (8, 26), 0, .9, (0, 0, 255), 2); return t
    cv2.setNumThreads(1)
    with Pool(4) as P_: H = P_.map(uno, sys.argv[1] if len(sys.argv) > 1 else ''.join(L), 1)
    while len(H) % 4: H.append(np.zeros_like(H[0]))
    cv2.imwrite(D + 'out/recortes.jpg', np.vstack([np.hstack(H[i:i + 4]) for i in range(0, len(H), 4)]), [cv2.IMWRITE_JPEG_QUALITY, 90])
