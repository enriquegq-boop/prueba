from grada import *
L = [capas(O + f'suelo_{k}.exr')['Combined'] for k in 'sl']; a = L[0][..., 3:]; h, w = a.shape[:2]; Y = np.linspace(1, -11.6, h)[:, None, None]; dia = paso(-9.4, -6.2, Y)
c = L[0][..., :3] * (.05 + .95 * dia) * 1.45 + L[1][..., :3] * (.04 + .30 * paso(-6.4, -9.5, Y)); c = tono(c / np.maximum(a, 1e-3)) * a; np.save(O + 'suelo_g.npy', np.dstack([c, a]).astype('f4')); y, x = np.mgrid[0:h, 0:w]; f = np.where(((x // 16 + y // 16) % 2)[..., None], .32, .24); guarda('suelo.png', srgb(c + f * (1 - a)))
