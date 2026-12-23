# Del cielo de 16K saco la mitad de arriba y recortes en perspectiva para escoger nubes
import os, cv2, numpy as np, time, sys; t = time.time(); D = os.environ.get('TALLER', 'taller') + '/'
im = cv2.imread(D + 'hdri/kloofendal_48d_partly_cloudy_puresky_16k.hdr', cv2.IMREAD_UNCHANGED)[:4400, :, ::-1]; print(im.shape, im.dtype, round(time.time() - t, 1)); np.save(D + 'z/k48.npy', im.astype('f2')); print('guardado', round(time.time() - t, 1))
def vista(im, az, el, fov, w, h):
    f = w / 2 / np.tan(np.radians(fov / 2)); x, y = np.meshgrid(np.arange(w) - w / 2 + .5, -(np.arange(h) - h / 2 + .5)); d = np.stack([x, y, np.full_like(x, f)], -1).astype('f4'); d /= np.linalg.norm(d, axis=-1, keepdims=True); e = np.radians(el); Y = d[..., 1] * np.cos(e) + d[..., 2] * np.sin(e); Z = -d[..., 1] * np.sin(e) + d[..., 2] * np.cos(e); a = np.arctan2(d[..., 0], Z) + np.radians(az); b = np.arcsin(np.clip(Y, -1, 1)); W = im.shape[1]
    return cv2.remap(im, ((a / (2 * np.pi) % 1) * W - .5).astype('f4'), ((.5 - b / np.pi) * W / 2 - .5).astype('f4'), cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
V = [(20, 52, 60), (75, 45, 50), (75, 25, 36), (75, 10, 40), (140, 28, 40), (172, 20, 24), (195, 22, 24), (226, 26, 36), (260, 55, 60), (315, 52, 50), (300, 20, 44), (15, 12, 40), (35, 10, 30), (220, 8, 50), (305, 8, 40), (345, 15, 30)]; H = []
p = cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
for i, (a, e, f) in enumerate(V): q = vista(p, a, e, f, 480, 330); q = srgb(q * .55); q = (q * 255).astype('u1')[..., ::-1].copy(); cv2.putText(q, f'{i}: az{a} el{e} fov{f}', (6, 18), 0, .5, (0, 0, 255), 1); H.append(q)
cv2.imwrite(D + 'out/nubes.jpg', np.vstack([np.hstack(H[i:i + 4]) for i in range(0, 16, 4)]), [cv2.IMWRITE_JPEG_QUALITY, 88]); print('hoja', round(time.time() - t, 1))
