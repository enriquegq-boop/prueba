# Arma las láminas del juego a partir de los renders y de las nubes. Uso: arma.py [cuáles] ; salen en arte/*.webp
from grada import *; from PIL import Image; from scipy.ndimage import gaussian_filter
A_ = os.environ.get('TALLER', 'taller') + '/'; Z = A_ + 'z/'; S = A_ + 'arte/'
def suelta(c, a): return c / np.maximum(a, 1e-3) * (a > 1e-3)
def tamano(c, w, h): return cv2.resize(c.astype('f4'), (w, h), interpolation=cv2.INTER_AREA if w <= c.shape[1] else cv2.INTER_CUBIC)
def sangra(c, a, n=7):
    """Extiende el color hacia lo transparente para que los bordes no salgan oscuros."""
    p, w = c * a, a.copy(); o = c.copy(); falta = a[..., 0] < .02
    for k in range(n): s = 1.5 * 2 ** k; P = cv2.GaussianBlur(p, (0, 0), s); W = cv2.GaussianBlur(w, (0, 0), s)[..., None]; ok = falta & (W[..., 0] > .004); o[ok] = (P / np.maximum(W, 1e-6))[ok]; falta &= ~ok
    return o
def graba(n, c, a=None, q=84):
    m = (np.clip(srgb(c), 0, 1) * 255 + .5).astype('u1')
    if a is not None: m = np.dstack([m, (np.clip(a, 0, 1) * 255 + .5).astype('u1')])
    Image.fromarray(m).save(S + n + '.webp', quality=q, method=6, alpha_quality=88, exact=True); print(n, m.shape, os.path.getsize(S + n + '.webp') // 1024, 'KB', flush=True)
def capa(n, c, w, h, q=84): c = tamano(c, w, h); a = np.clip(c[..., 3:], 0, 1); k = np.clip(suelta(c[..., :3], a), 0, 1); graba(n, sangra(k, a), a, q)
# ── Nubes ──
def luzca(c, a, p=(4, 97), sombra=(.47, .565, .735), claro=(1.0, .955, .865), mez=.8):
    lu = c.mean(-1); d = a[..., 0] > .55; p0, p1 = np.percentile(lu[d], p); t = np.clip((lu - p0) / (p1 - p0), 0, 1.2)[..., None]; return (np.array(sombra) * (1 - np.clip(t, 0, 1)) + np.array(claro) * np.clip(t, 0, 1) + np.clip(t - 1, 0, 1) * .5) * mez + np.clip(c / p1, 0, 1.3) * (1 - mez)
def encima(L, c, a, x, y):
    """Pega una nube (color sin multiplicar y alfa) en la capa periódica L (premultiplicada), con su esquina en x, y."""
    H, W = L.shape[:2]; h, w = a.shape[:2]; y0, y1 = max(0, y), min(H, y + h)
    if y1 <= y0: return
    X = (np.arange(w) + x) % W; c, a = c[y0 - y:y1 - y], a[y0 - y:y1 - y]; T = L[y0:y1][:, X]; r = np.concatenate([c * a + T[..., :3] * (1 - a), a + T[..., 3:] * (1 - a)], -1); L[y0:y1, X] = r
def franja(n, W, H, vuelta, corre=0):
    o = np.load(Z + f'f_{n}.npy').astype('f4'); c, a = o[..., :3], o[..., 3:]; c = luzca(c, a); p = np.dstack([c * a, a]); k = int(p.shape[1] * vuelta); f = paso(0, 1, np.linspace(0, 1, k))[None, :, None]; m = p[:, :-k].copy(); m[:, :k] = p[:, :k] * f + p[:, -k:] * (1 - f); m = np.roll(m, corre, 1); return tamano(m, W, H)
def suave(H, W, k0, b, sem):
    g = np.random.default_rng(sem); k = np.sqrt((np.fft.fftfreq(H)[:, None] * H / W) ** 2 * (W / H) ** 2 + np.fft.rfftfreq(W)[None] ** 2) * W; k[0, 0] = 1e9; q = np.fft.irfft2(np.fft.rfft2(g.standard_normal((H, W))) * np.where((k >= k0) & (k < 400), k ** -b, 0), (H, W)); return (q / q.std()).astype('f4')
def deshila(a, izq=.12, der=.12, arr=.0, aba=.0, sem=1):
    '''Donde la foto corta una nube en seco, el borde se deshilacha con ruido en vez de quedar recto.'''
    h, w = a.shape[:2]; X = np.linspace(0, 1, w)[None]; Y = np.linspace(0, 1, h)[:, None]; n = suave(h, w, 3 * max(1, w / h / 2), 1.7, sem); d = np.full((h, w), 9., 'f4')
    for t, e in ((X, izq), (1 - X, der), (Y, arr), (1 - Y, aba)):
        if e: d = np.minimum(d, np.broadcast_to(t / e, (h, w)))
    return a * paso(.30, .95, d + n * .22)[..., None]
def nubes(W=2048):
    u = W / 40
    # Banco: dos hileras del horizonte real, una detrás de otra, que abajo se vuelven un piso de bruma
    y0, y1 = 2.6, 12.2; H = round((y1 - y0) * u); L = np.zeros((H, W, 4), 'f4')
    for n, base, alto, corre, lejos in (('v', 5.0, 6.8, 900, .26), ('u', 3.0, 9.1, 300, 0)):
        h = round(alto * u); m = franja(n, W, h, .10, corre); a = np.clip(m[..., 3:], 0, 1); c = suelta(m[..., :3], a); g = np.linspace(1, 0, h)[:, None, None]; a = deshila(a, 0, 0, .34, 0, 5)
        c = c * (1 - lejos) + np.array([.80, .88, .97]) * lejos; a = a ** (1.35 - .35 * (1 - paso(.0, .4, g))); tib = (1 - paso(.0, .42, g)) * .55; c = c * (1 - tib) + (c.mean(-1, keepdims=True) * .55 + .42) * np.array([1.05, .965, .87]) * tib; a = a * paso(.02, .26, g); encima(L, np.clip(c, 0, 1), a, 0, H - round((base - y0) * u) - h)
    capa('banco', L, W, H, 82)
    # Nubes sueltas de arriba
    y0, y1 = 11.2, 28; H = round((y1 - y0) * u); L = np.zeros((H, W, 4), 'f4')
    PON = [('a', 21, 23.6, 9, 1, .9), ('k', -14, 24.6, 6.4, 0, .75), ('b', 11.6, 21.4, 8.2, 0, 1), ('h', -6.2, 21.2, 7.6, 0, 1), ('c', 5.6, 17.4, 6.6, 1, 1), ('j', 1.2, 25.0, 6.0, 0, .85), ('b', -4.9, 15.9, 6.0, 1, 1), ('i', 17.4, 15.9, 5.2, 0, 1), ('h', -16.4, 17.4, 8.0, 1, 1), ('j', 25.4, 19.2, 5.6, 1, .95), ('i', 10.8, 14.4, 2.8, 1, .85), ('c', -11.4, 13.6, 3.4, 1, .9)]
    for q, (n, x, y, an, esp, op) in enumerate(PON):
        o = np.load(Z + f'n_{n}.npy').astype('f4'); w = round(an * u); h = round(w * o.shape[0] / o.shape[1]); m = tamano(o, w, h); m = m[:, ::-1] if esp else m; a = np.clip(m[..., 3:], 0, 1); c = np.clip(suelta(m[..., :3], a), 0, 1); e = [float(v.max()) > .15 for v in (a[:, :3], a[:, -3:], a[:3], a[-3:])]; a = deshila(a, *[.16 * v for v in e], q + 3); encima(L, c, a * op, round((x + 20 - an / 2) * u) % W, round((y1 - y) * u - h / 2))
    print('bordes', [round(float(v.max()), 2) for v in (L[0, :, 3], L[-1, :, 3])]); capa('nubes', L, W, H, 82)
def copo():
    o = np.load(Z + 'n_i.npy').astype('f4'); w = 256; h = round(w * o.shape[0] / o.shape[1]); k = (w - h) // 2; capa('copo', np.pad(tamano(o, w - 8, h - 8), ((k + 4, w - h - k + 4), (4, 4), (0, 0))), w, w, 80)
def telas():
    for n, de, w, t in (('madera', 'wood_planks', 768, (1.10, .93, .80)), ('roca', 'rock_face_03', 512, (1, 1, 1))):
        i = cv2.imread(f'{A_}tex/{de}/Diffuse.jpg')[..., ::-1].astype('f4') / 255; i = tamano(i, w, w) * np.array(t); m = i.mean((0, 1)); i = np.clip((i - m) * 1.12 + m, 0, 1); im = (i * 255 + .5).astype('u1'); Image.fromarray(im).save(S + n + '.webp', quality=78, method=6); print(n, im.shape, os.path.getsize(S + n + '.webp') // 1024, 'KB')
def cose(c, n):
    '''La vuelta en x: unas pocas columnas se rehacen con las de los lados.'''
    r = np.roll(c, c.shape[1] // 2, 1); m = c.shape[1] // 2; a, b = r[:, m - n - 1].copy(), r[:, m + n].copy()
    for i in range(-n, n): k = (i + n + 1) / (2 * n + 1); r[:, m + i] = a * (1 - k) + b * k
    return np.roll(r, -m, 1)
def lava(W=768):
    # Rojo: lava viva; verde: costra con brasas; azul: ruido suave que da la vuelta
    r = []
    for l in ('Lava004', 'Lava001'): i = cv2.imread(f'{A_}tex/{l}/{l}_2K-JPG_Emission.jpg')[..., ::-1].astype('f4') / 255; i = cv2.resize(i, (W, W), interpolation=cv2.INTER_AREA); m = i[..., 0] * .5 + i[..., 1] * .9 + i[..., 2] * .3; a, b = np.percentile(m, [1, 99.6]); r.append(np.clip((m - a) / (b - a), 0, 1))
    g = np.random.default_rng(8); k = np.sqrt(np.fft.fftfreq(W)[:, None] ** 2 + np.fft.rfftfreq(W)[None] ** 2) * W; k[0, 0] = 1e9; q = np.fft.irfft2(np.fft.rfft2(g.standard_normal((W, W))) * np.where((k >= 2) & (k < 40), k ** -2.1, 0), (W, W)); q = np.clip(q / q.std() * .19 + .5, 0, 1); r.append(q)
    # Placas: celdas torcidas por el ruido; entre una y otra se abre una grieta encendida, a ratos ancha y a ratos cerrada
    from scipy.spatial import cKDTree
    v, u = np.mgrid[0:W, 0:W] / W; f = lambda k0, b, s: np.fft.irfft2(np.fft.rfft2(np.random.default_rng(s).standard_normal((W, W))) * np.where((k >= k0) & (k < 90), k ** -b, 0), (W, W)); nn = lambda q: q / q.std(); wx, wy = nn(f(3, 1.9, 21)) * .022 + nn(f(14, 1.4, 22)) * .0045, nn(f(3, 1.9, 23)) * .022 + nn(f(14, 1.4, 24)) * .0045; P = np.stack([(u + wx) % 1, (v + wy) % 1], -1).reshape(-1, 2)
    def grieta(n, s, ancho): d, _ = cKDTree(np.random.default_rng(s).random((n, 2)), boxsize=1).query(P, k=2, workers=-1); e = (d[:, 1] - d[:, 0]).reshape(W, W); return np.exp(-(e / ancho) ** .8)
    an = np.clip(.5 + nn(f(2, 1.8, 25)) * .45, .08, 1.6); g1 = grieta(34, 2, .017 * an); g2 = grieta(210, 3, .0035 * np.clip(an, .3, 1)); poro = r[1]; placa = .05 + .10 * nn(f(20, 1.0, 26)).clip(-1, 2) * .5; h = placa + g1 * 1.05 + g2 * .42 * an + poro * .22; r[1] = np.clip(h, 0, 1)
    im = (np.dstack(r) * 255 + .5).astype('u1'); Image.fromarray(im).save(S + 'lava.webp', quality=82, method=6); print('lava', im.shape, os.path.getsize(S + 'lava.webp') // 1024, 'KB')
if __name__ == '__main__':
    q = sys.argv[1] if len(sys.argv) > 1 else 'nsmpfcilot'; W = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
    if 'n' in q: nubes(W)
    if 's' in q: c = cose(np.load(O + 'sierra_g.npy'), 2); capa('sierra', c, W, round(W * c.shape[0] / c.shape[1]))
    if 'm' in q: c = np.load(O + 'monte_g.npy'); capa('monte', c, 1024, round(1024 * c.shape[0] / c.shape[1]))
    if 'p' in q: c = cose(np.load(O + 'suelo_g.npy'), 2); w = round(W * 1.5); capa('suelo', c, w, round(w * c.shape[0] / c.shape[1]), 82)
    if 'f' in q: c = cose(np.load(O + 'inf_l_g.npy'), 2); graba('hondo', np.clip(tamano(c, W, round(W * 19 / 40)), 0, 1), None, 82)
    if 'c' in q: c = cose(np.load(O + 'inf_c_g.npy'), 2); capa('cueva', c, W, round(W * 19 / 40), 82)
    if 'l' in q: lava()
    if 'o' in q: copo()
    if 't' in q: telas()
    if 'i' in q: c = np.load(O + 'cuerno_g.npy'); capa('cuerno', c, 512, round(512 * c.shape[0] / c.shape[1]), 86)
