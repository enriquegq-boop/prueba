# Caverna en dos planos: cerca (con transparencia) y lejos. Uso: inf3.py <ancho> <muestras> [cl]
import sys; from comun import *
W, N = int(sys.argv[1]), int(sys.argv[2]); Q = sys.argv[3] if len(sys.argv) > 3 else 'cl'; s = limpia(); o = malla_npz(f'{R}/z/cueva.npz', 'cueva'); o.data.materials.append(roca_mat('basalto', 'rock_face_03', .2, (.34, .29, .30), .35, 1.0, (.3, 2.1), .85, .5))
lago = plano('lago', [(-70, -12, -21.25), (70, -12, -21.25), (70, 40, -21.25), (-70, 40, -21.25)], emite('lago', (1, .22, .035), 4.2, .35)); lago.visible_camera = False
CAE = [(-5.2, 21.5, -10.2, .5), (6.0, 19.0, -11.5, .4), (17.8, 20, -10.5, .75), (-14.6, 17, -11, .45)]; lc = emite('cae', (1, .30, .05), 12)
for x, y, z, r in CAE:
    for d in (-40, 0, 40): q = plano('cae', [(x + d - r, y, z), (x + d + r, y, z), (x + d + r, y - .5, -21.2), (x + d - r, y - .5, -21.2)], lc); q.visible_camera = False; luz((x + d, y - 2.2, -19.8), 420 * r, (1, .34, .07), .8)
# Contraluz: la lava del fondo recorta las columnas; y un filo frío muy leve desde arriba para que no todo sea naranja
for d in (-40, 0, 40):
    for x, e in ((-1, 900), (17.5, 900), (-14, 500), (9.8, 500)): luz((x + d, 15.5, -17.5), e * .55, (1, .27, .05), 1.2)
    luz((d - 6, -9, -9), 260, (.45, .5, 1), 3); luz((d + 12, -9, -9), 260, (.45, .5, 1), 3)
cielo(None, 1, 0, (.010, .009, .016)); c = camara(-20, 20, -24, -5, W)
if 'c' in Q: c.data.clip_end = 76; capas('inf_c', N)
if 'l' in Q: c.data.clip_end = 500; c.data.clip_start = 76; capas('inf_l', N)
