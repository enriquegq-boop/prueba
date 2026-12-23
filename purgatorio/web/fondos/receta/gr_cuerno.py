from grada import *
c = lee(O + 'cuerno.exr'); a = c[..., 3:]; k = tono(c[..., :3] / np.maximum(a, 1e-3) * 1.3) * a; np.save(O + 'cuerno_g.npy', np.dstack([k, a]).astype('f4')); im = np.concatenate([k[:, ::-1], k], 1); A = np.concatenate([a[:, ::-1], a], 1); guarda('cuerno.png', srgb(im + (1 - A) * np.array([.10, .012, .008])))
