# Uso: r_monte.py <ancho> <muestras>
import sys; from comun import *
W, N = int(sys.argv[1]), int(sys.argv[2]); random.seed(3); s = limpia(); o = malla_npz(f'{R}/z/monte.npz', 'monte'); o.data.materials.append(terreno_mat('monte', 'cliff_side', 'aerial_grass_rock', .8, .55, (1.05, .93, .82), (.62, .80, .42), .75, 1.1, (.62, .84), .9, 2.6)); c = coleccion('arboles'); t = time.time()
pinos = [centra(p, True) for p in modelo('fir_sapling_medium')]; mata = [centra(p, True) for p in modelo('searsia_lucida')]; jac = modelo('jacaranda_tree'); print('modelos', [(p.name, len(p.data.polygons)) for p in pinos + mata + jac], round(time.time() - t, 1), flush=True)
hp = [(caja(p)[1] - caja(p)[0])[2] for p in pinos]; hm = [(caja(p)[1] - caja(p)[0])[2] for p in mata]
P, _ = puntos(o, 3800, lambda c, n: (n[:, 2] > .78) & (c[:, 2] > .25) & (c[:, 2] < 7.7) & (c[:, 1] < 2.5))
for i, q in enumerate(P):
    if i % 5 < 3: k = random.randrange(len(pinos)); pon(pinos[k], c, q, (0, 0, random.uniform(0, 6)), random.uniform(.16, .40) / hp[k])
    else: k = random.randrange(len(mata)); pon(mata[k], c, q, (0, 0, random.uniform(0, 6)), random.uniform(.08, .2) / hm[k])
P, _ = puntos(o, 60, lambda c, n: (n[:, 2] > .7) & (c[:, 2] > 7.55) & (c[:, 1] < 1.2), 5)
for q in P: k = random.randrange(len(mata)); pon(mata[k], c, q, (0, 0, random.uniform(0, 6)), random.uniform(.25, .5) / hm[k])
a = np.min([caja(p)[0] for p in jac], 0); b = np.max([caja(p)[1] for p in jac], 0); e = 1.75 / (b - a)[2]
for p in jac: pon(p, c, (-(a + b)[0] / 2 * e, -(a + b)[1] / 2 * e - .2, 7.72 - a[2] * e), (0, 0, 0), e)
cielo('kloofendal_48d_partly_cloudy_puresky_2k', .55, 100); sol((.78, .5, -.52), 4.2, (1, .80, .58), 1.2); camara(-6, 6, -.6, 9.9, W, 11); capas('monte', N)
