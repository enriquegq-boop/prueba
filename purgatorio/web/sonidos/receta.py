"""Hace los sonidos del juego a partir de grabaciones reales de dominio público (CC0).

Baja los originales a una carpeta aparte, los corta, los limpia, les da cuerpo para que se oigan en el parlante de un
celular, los empareja de volumen y deja aquí los .mp3 y ORIGEN.md. Solo hace falta para cambiar un sonido:
    pip install numpy scipy && python receta.py CARPETA_DE_ORIGINALES [sonido ...]     (necesita ffmpeg)
"""
import os, re, subprocess, sys, urllib.parse
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

SR = 48000; AQUI = os.path.dirname(os.path.abspath(__file__))
# clave: (número en Freesound, qué es, autor) o (colección de archive.org, archivo)
FUENTES = {
    'palo1': (406270, 'hit - wooden 04', 'Anthousai'), 'palo2': (406276, 'hit - wooden 06', 'Anthousai'), 'palo3': (406272, 'hit - wooden 02', 'Anthousai'), 'palo4': (406277, 'hit - wooden 05', 'Anthousai'), 'palo5': (406278, 'hit - wooden 09', 'Anthousai'), 'palo6': (406274, 'hit - wooden 08', 'Anthousai'), 'palo7': (406275, 'hit - wooden 07', 'Anthousai'),
    'mesa': (427393, 'Tap on Wooden Table', 'zembacraftworks'), 'ficha': (319154, 'Index Card Flips 02', 'cmorris035'), 'naipe1': (217501, 'Shuffling cards 02', 'VKProduktion'), 'naipe2': (217502, 'Shuffling cards 01', 'VKProduktion'), 'barajar': (256508, 'Riffle Card Shuffle', 'Kodack'),
    'arpa': (415438, 'Harp Up Run 1', 'luckylittleraven'), 'tubos': (399234, 'Bar chimes 01', 'ubik83'), 'coro': (392172, 'AHHHH', 'random_intruder'), 'tinieblas': (315852, 'cluster chord reverb', 'benjaminharveydesign'), 'gong': (375530, 'Gong (VSCO 2: CE)', 'Samulis'), 'tambor': (424927, 'Drum Roll, Please!', 'HoBoTrails'),
    'rodar1': (235605, 'Small_GlassBottle_Roll_WoodFloor', 'tcrocker68'), 'rodar2': (403578, 'Glass_Bottle_Fall_Roll', 'LamaMakesMusic'), 'copa1': (404477, 'Glass Clink', 'Trainscough5407'), 'copa2': (346697, 'Chink_03', 'Adam_N'), 'copa3': (104815, 'clinking glass', 'TheWah'), 'shot': (418883, 'Pour Shot Drink Slam', 'madcowzack'),
    'celda': (214232, 'Cell door 4', 'kd_jack'), 'peso1': (423337, 'Clad Quarter 6', 'greenvwbeetle'), 'peso2': (423335, 'Silver Quarter 1', 'greenvwbeetle'), 'peso3': (423339, 'Silver Quarter 3', 'greenvwbeetle'),
    'susto1': (324895, 'Crowd gasp', 'Adam_N'), 'susto2': (333412, 'Gasp 1 with surprise', 'jayfrosting'), 'teatro': (262983, 'Audience_laughing50', 'Alcappuccino'), 'malo1': (315923, 'evil laugh 1', 'benjaminharveydesign'), 'malo2': (315936, 'evil laugh 3', 'benjaminharveydesign'), 'malo3': (315933, 'evil laugh 5', 'benjaminharveydesign'),
    'gallina1': (396610, 'GàTre', 'SieuAmThanh'), 'gallina2': (233093, 'Chicken - Buck', 'JarredGibb'),
    'dado1': ('creative-dice-roll-sounds', 'dice1.mp3'), 'dado2': ('creative-dice-roll-sounds', 'dice2.mp3'), 'dado4': ('creative-dice-roll-sounds', 'dice4.mp3'),
    'rueda': ('SSE_Library_GAMES', 'CASINO/GAMECas_Wheel of fortune; lucky number wheel; bike_CS_USC.wav'), 'aire': ('SSE_Library_SWOOSHES', 'SWISH/SWSH_Processed swishes_CS_USC.wav'), 'timbre': ('GOLD_TAPE_19_20_Bells_Buzzers', 'G20-26-Pinball Bell.wav'), 'box': ('GOLD_TAPE_19_20_Bells_Buzzers', 'G20-22-Fight Bell.wav'),
    'antorcha': ('Red_Library_Fire', 'R27-33-Torch Pulled Back and Forth.wav'), 'mecha': ('SSE_Library_FIRE', 'SIZZLE/FIRESizz_Dynamic fuse burning_CS_USC.wav'), 'corazon': ('SSE_Library_HUMAN', 'HEARTBEAT/HMNHart_Human heartbeat; fast_CS_USC.wav'), 'boom1': ('SSE_Library_EXPLOSIONS', 'REAL/EXPLReal_Explosion with falling debris_CS_USC.wav'), 'boom2': ('SSE_Library_EXPLOSIONS', 'REAL/EXPLReal_Dynamite explosion_CS_USC.wav'),
    'puño1': ('SSE_Library_FIGHT', 'IMPACT/FGHTImpt_Fist crack; face punch_CS_USC.wav'), 'puño2': ('Red_Library_Fights', 'R19-27-Big Fight Punches.wav'), 'palmada': ('Red_Library_Fights', 'R15-16-One Slap.wav'), 'reja': ('SSE_Library_DOORS', 'PRISON/DOORPrisn_Jail door squeak; could be other large door_CS_USC.wav'), 'cadena': ('SSE_Library_CHAINS', 'MOVEMENT/CHAINMvmt_Rattling chains or spurs; high metal clinks_CS_USC.wav'),
    'gente': ('SSE_Library_CROWDS', 'REACTION/CRWDReac_Crowd reactions; oohs; ahh; cheering; laughing;_CS_USC.wav'), 'abucheo': ('Red_Library_Crowds_Indoor_2', 'R07-17-Up Close Boos.wav'), 'silbido': ('SSE_Library_WHISTLES', 'HUMAN/WHSTHmn_Wolf whistles_CS_USC.wav'), 'beso': ('Red_Library_Voices_Mixed', 'R15-78-A Couple of Kisses.wav'), 'espada': ('Red_Library_Weapons_Swords', 'R16-27-Sword Unsheathed.wav'),
}


def direccion(k):
    f = FUENTES[k]
    return [f'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{d}/{f[0]}.wav' for d in ('dev', 'eval')] if isinstance(f[0], int) else [f'https://archive.org/download/{f[0]}/{urllib.parse.quote(f[1])}']


_abiertos = {}
def original(k):
    if k not in _abiertos:
        p = os.path.join(ORIGINALES, re.sub(r'\W+', '_', '{} {}'.format(*FUENTES[k])))
        if not os.path.exists(p) and not any(subprocess.run(['curl', '-fsSL', '--retry', '3', '-o', p, u]).returncode == 0 for u in direccion(k)): sys.exit('No se pudo bajar ' + k)
        _abiertos[k] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    return _abiertos[k]


filtro = lambda x, tipo, f, orden=2: sosfiltfilt(butter(orden, f, tipo, fs=SR, output='sos'), x) if len(x) > 40 else x


def capa(k, desde, dura, en=0, db=0, tono=1, hp=70, lp=None, ent=.002, sale=.04, armon=0, aire=0):
    """Un trozo de grabación. en: cuándo entra; hp/lp: corta graves y agudos; armon: armónicos, para que un grave se oiga en un celular; aire: agudos."""
    x = filtro(original(k)[int(desde * SR):int((desde + dura) * SR)].copy(), 'high', hp)
    if lp: x = filtro(x, 'low', lp)
    if armon: s = x / (np.abs(x).max() + 1e-9); x = (s + filtro(np.tanh(armon * s), 'band', [110, 900]) * 1.2) / 2
    if aire: x = x + aire * filtro(x, 'high', 2500)
    if tono != 1: x = np.interp(np.arange(int(len(x) / tono)) * tono, np.arange(len(x)), x)
    n = int(ent * SR); x[:n] *= np.linspace(0, 1, n); n = min(len(x), int(sale * SR)); x[-n:] *= (1 + np.cos(np.linspace(0, np.pi, n))) / 2
    return int(en * SR), x * 10 ** (db / 20)


def eco(dura, hp, lp, espera):
    n = int(dura * 1.2 * SR); r = np.random.default_rng(7).normal(size=n) * np.exp(-6.9 * np.arange(n) / (dura * SR)); r = np.concatenate([np.zeros(int(espera * SR)), filtro(filtro(r, 'high', hp), 'low', lp)])
    return r / np.sqrt((r ** 2).sum())
SALA, NAVE = eco(.28, 250, 6000, .006), eco(1.5, 200, 5000, .018)


def fuerza(x):
    """Lo que se oye en el parlante de un celular, en la ventana de 50 ms más fuerte."""
    y = sosfilt(butter(2, [280, 9000], 'band', fs=SR, output='sos'), np.pad(x, (0, 2400))); m = len(y) // 600
    return 10 * np.log10(np.convolve((y[:m * 600].reshape(m, 600) ** 2).mean(1), np.ones(4) / 4, 'same').max() + 1e-12)


def mezcla(capas, sala=0, nave=0, cola=0, nivel=-13, lazo=0, sale=0, fijo=False):
    """Junta las capas. lazo: se repite sin costura; fijo: conserva el silencio del principio, porque va a la par de una animación."""
    l = [capa(*c[:3], **(c[3] if len(c) > 3 else {})) for c in capas]; n = max(i + len(x) for i, x in l) + int(cola * SR); y = np.zeros(n)
    for i, x in l: y[i:i + len(x)] += x
    y = y + (fftconvolve(y, SALA)[:n] * sala if sala else 0) + (fftconvolve(y, NAVE)[:n] * nave if nave else 0)
    if lazo: k = int(lazo * SR); w = np.linspace(0, np.pi / 2, k); y[:k] = y[:k] * np.sin(w) + y[-k:] * np.cos(w); y = y[:-k]
    y = y * 10 ** ((nivel - fuerza(y)) / 20); p = np.abs(y).max()
    if p > .89: # los picos se redondean hasta 5 dB; de ahí en adelante baja todo
        y = y * min(1, .89 * 10 ** .25 / p); s = np.abs(y); y = np.where(s > .6, np.sign(y) * (.6 + .29 * np.tanh((s - .6) / .29)), y)
    if not lazo:
        k = min(len(y), int(max(.02, sale) * SR)); y[-k:] *= (1 + np.cos(np.linspace(0, np.pi, k))) / 2; s = np.where(np.abs(y) > .0016)[0]; y = y[0 if fijo else max(0, s[0] - 60):s[-1] + 400]
    return y


# Los dados caen a los 0,50, 0,90 y 1,18 segundos: lo mismo que en el tablero
dado = lambda k, t: [(k, .06, .44, {'db': -5, 'tono': t, 'sale': .05}), (k, .843, .15, {'en': .5, 'tono': t, 'sale': .03}), (k, 1, .5, {'en': .893, 'db': -1, 'tono': t, 'sale': .2}), ('dado1', .262, .06, {'en': 1.172, 'db': -6, 'tono': t * 1.05, 'sale': .03}), ('dado1', .262, .05, {'en': 1.262, 'db': -13, 'tono': t * 1.12, 'sale': .03})]
RECETA = {
    'toque': [dict(capas=[(k, 0, .09, {'sale': .06, 'lp': 3800, 'tono': t})], sala=.1, nivel=-15) for k, t in (('palo4', 1.25), ('palo5', 1.12), ('palo6', 1))],
    'paso': [dict(capas=[(k, 0, .18, {'sale': .08})], sala=.22, cola=.12) for k in ('palo1', 'palo2', 'palo3')],
    'carta': [dict(capas=[(k, .7, .4, {'ent': .02, 'sale': .16, 'hp': 250})] + [('aire', p, .46, {'en': t, 'db': g, 'tono': z, 'ent': .16, 'sale': .24, 'hp': 350}) for t, g, z in ((.1, -9, 1), (.52, -12, .9), (.94, -15, .8))], sala=.1) for k, p in (('naipe1', 13.08), ('naipe2', 12.05))],
    'cae': [dict(capas=[('ficha', a, .16, {'sale': .05}), ('mesa', .17, .24, {'en': .012, 'db': -4, 'sale': .12})], sala=.2, cola=.1) for a in (12.86, 7.53)],
    'voltea': [dict(capas=[('aire', 12.95, .5, {'db': -7, 'ent': .12, 'sale': .2, 'hp': 250}), ('ficha', a, .33, {'en': .29, 'ent': .03, 'sale': .05})], sala=.14, cola=.08, fijo=True) for a in (14.56, 16.28)],
    'baraja': [dict(capas=[('barajar', .27, 1.52, {'sale': .08}), ('barajar', 3.12, .72, {'en': 1.5, 'db': -2, 'sale': .12})], sala=.12)],
    'sube': [dict(capas=[('arpa', .13, 2.7, {'sale': 1.3, 'aire': .6}), ('tubos', .5, 1.6, {'en': .35, 'db': -15, 'hp': 1500, 'ent': .4, 'sale': 1})], nave=.12)],
    'arde': [dict(capas=[('antorcha', a, d, {'ent': .025, 'sale': .4, 'aire': 1.2, 'hp': 120})]) for a, d in ((12.2, 1.25), (9.8, 1.1))],
    'tic': [dict(capas=[('rueda', a, .1, {'sale': .06, 'hp': 150})], nivel=-14) for a in (4.965, 4.6, 5.845, 6.865)],
    'roza': [dict(capas=[('rodar1', 1.05, 2.6, {'ent': 0, 'sale': .001, 'hp': 160, 'aire': .8}), ('rodar2', .55, 1.7, {'en': .3, 'db': -2, 'ent': .3, 'sale': .4, 'hp': 2200})], lazo=.5)],
    'campana': [dict(capas=[('timbre', a, 1.1, {'hp': 700, 'sale': .7})], nave=.06, cola=.2, sale=.3) for a in (2.335, 4.535)],
    'turno': [dict(capas=[('timbre', 2.335, .9, {'hp': 700, 'sale': .6}), ('timbre', 4.535, 1.1, {'en': .17, 'hp': 700, 'tono': 1.335, 'sale': .7})], nave=.08, cola=.2, sale=.3)],
    'box': [dict(capas=[('box', 11.955, 1.9, {'en': t, 'hp': 300, 'sale': 1.3, 'db': -i}) for i, t in enumerate((0, .3, .6))], sale=.5)],
    'gong': [dict(capas=[('gong', 0, 4.4, {'sale': 3, 'aire': .5})], nivel=-12)],
    'brindis': [dict(capas=[('copa1', .105, .5, {'hp': 400, 'sale': .2}), ('copa2', .05, .3, {'en': .1, 'db': -5, 'hp': 500, 'sale': .15, 'tono': 1.07}), ('copa1', .105, .5, {'en': .23, 'db': -4, 'hp': 400, 'tono': 1.12, 'sale': .25})], nave=.08, cola=.25, sale=.2), dict(capas=[('copa1', .105, .5, {'hp': 400, 'tono': .94, 'sale': .25}), ('copa3', .66, .4, {'en': .13, 'db': -6, 'hp': 500, 'sale': .25})], nave=.08, cola=.25, sale=.2)],
    'trago': [dict(capas=[('shot', 1.18, 1.6, {'ent': .02, 'sale': .2, 'hp': 250}), ('shot', 5.535, .42, {'en': 1.72, 'db': -2, 'sale': .25})], sala=.12)],
    'pulso': [dict(capas=[('corazon', 29.52, .5, {'hp': 45, 'ent': .03, 'sale': .1, 'armon': 9})], nivel=-15)],
    'latido': [dict(capas=[('corazon', 29.52, .2, {'hp': 45, 'ent': .02, 'sale': .07, 'armon': 9, 'tono': 1.12})], nivel=-15)],
    'mecha': [dict(capas=[('mecha', 10.9, 3.4, {'ent': 0, 'sale': .001, 'hp': 500})], lazo=.4)],
    'explota': [dict(capas=[('boom1', 0, 3.1, {'sale': 1, 'armon': 3, 'aire': 1}), ('boom2', 0, 3, {'db': -3, 'sale': 1.6, 'aire': .8})], nivel=-9, sale=.6)],
    'dados': [dict(capas=dado(k, t), sala=.1, fijo=True) for k, t in (('dado1', 1), ('dado2', 1.03), ('dado4', .97))],
    'salta': [dict(capas=[('aire', 12.93, .62, {'ent': .06, 'sale': .3, 'hp': 250}), ('palo7', 0, .1, {'db': -9, 'sale': .06})]), dict(capas=[('aire', 20.62, .75, {'ent': .08, 'sale': .35, 'hp': 250})])],
    'come': [dict(capas=[('puño1', .018, .6, {'sale': .3, 'armon': 2}), ('puño2', 5.488, .4, {'db': 1, 'sale': .2})], nivel=-11), dict(capas=[('puño2', 7.965, .45, {'sale': .2}), ('palmada', 2.255, .28, {'en': .01, 'db': 3, 'sale': .12})], nivel=-11)],
    'celda': [dict(capas=[('celda', 1.36, 2.1, {'sale': 1.1})], nivel=-12)],
    'abre': [dict(capas=[('reja', 5.02, 1.4, {'tono': 1.5, 'hp': 200, 'ent': .05, 'sale': .12}), ('celda', 1.29, .12, {'db': -2, 'sale': .05})], nivel=-15, sala=.15, cola=.15)],
    'cadenas': [dict(capas=[('cadena', a, d, {'hp': 300, 'ent': .02, 'sale': .2})], sala=.12, cola=.1) for a, d in ((26.7, 1.15), (5.02, .7))],
    'gloria': [dict(capas=[('coro', .03, 4.6, {'ent': .05, 'sale': 2.2}), ('tubos', .45, 3.2, {'en': .1, 'db': -9, 'hp': 1200, 'ent': .2, 'sale': 1.6})], nave=.15, nivel=-12)],
    'sombra': [dict(capas=[('tinieblas', .08, 3.4, {'ent': .3, 'sale': 1.8, 'tono': .8})], nivel=-14)],
    'voto': [dict(capas=[(k, a, .55, {'sale': .35, 'hp': 300})], sala=.15, cola=.05) for k, a in (('peso1', 0), ('peso2', 0), ('peso3', .01))],
    'redoble': [dict(capas=[('tambor', 2.45, 4.1, {'ent': .25, 'sale': 1.2, 'aire': .6})], fijo=True)],  # el golpe final cae a los 2,59 segundos
    'susto': [dict(capas=[('susto1', .78, 1.2, {'sale': .3, 'hp': 120})]), dict(capas=[('susto1', 3.25, 1.15, {'sale': .3, 'hp': 120})]), dict(capas=[('susto2', .03, 2.2, {'sale': .6, 'hp': 150})])],
    'viva': [dict(capas=[('gente', 44.95, 3.5, {'ent': .12, 'sale': 1.2, 'hp': 120})]), dict(capas=[('gente', 51.15, 3.2, {'ent': .06, 'sale': 1.2, 'hp': 120})])],
    'fiesta': [dict(capas=[('gente', 13.45, 7, {'ent': .05, 'sale': 2.2, 'hp': 120})])],
    'bu': [dict(capas=[('abucheo', .63, 2.6, {'ent': .03, 'sale': 1, 'hp': 150})])],
    'rien': [dict(capas=[('teatro', .2, 3, {'ent': .05, 'sale': .6, 'hp': 150})]), dict(capas=[('gente', 101.05, 2.7, {'ent': .05, 'sale': 1, 'hp': 150})])],
    'risa': [dict(capas=[(k, a, d, {'ent': .02, 'sale': .9})]) for k, a, d in (('malo1', 0, 2.7), ('malo2', .17, 3.4), ('malo3', .17, 3.3))],
    'piropo': [dict(capas=[('silbido', a, d, {'hp': 600, 'ent': .02, 'sale': .15})], sala=.25, cola=.15) for a, d in ((.1, 1.75), (2.45, 1.2), (8.98, 1.3))],
    'beso': [dict(capas=[('beso', 14, .42, {'hp': 300, 'sale': .1})], sala=.1), dict(capas=[('beso', 10.14, .26, {'hp': 300, 'sale': .08}), ('beso', 11.79, .25, {'en': .3, 'hp': 300, 'sale': .08})], sala=.1)],
    'gallina': [dict(capas=[('gallina1', .05, 1.55, {'hp': 300, 'sale': .1})]), dict(capas=[('gallina2', 0, 1.3, {'hp': 250, 'sale': .1})])],
    'espada': [dict(capas=[('espada', a, d, {'hp': 250, 'ent': .02, 'sale': .4, 'aire': .5})], nave=.1, cola=.3, sale=.3) for a, d in ((.2, 1.4), (9.18, 1.7))],
}


def guarda(nombre, y):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', os.path.join(AQUI, nombre + '.mp3')], input=y.astype(np.float32).tobytes(), check=True)


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    ORIGINALES = sys.argv[1]; os.makedirs(ORIGINALES, exist_ok=True); solo = sys.argv[2:]
    for n, tomas in RECETA.items():
        if not solo or n in solo:
            for i, t in enumerate(tomas): guarda(f'{n}-{i + 1}', mezcla(**t))
    if not solo: y = np.zeros(SR // 5); y[SR // 10] = .9; guarda('regla', y) # un golpe a los 0,100 s: con él se mide cuánto silencio agrega cada navegador
    usa = {n: list(dict.fromkeys(c[0] for t in l for c in t['capas'])) for n, l in RECETA.items()}
    nombre = lambda k: (lambda f: f'[{f[1]}](https://freesound.org/s/{f[0]}/), de {f[2]}' if isinstance(f[0], int) else f'[{os.path.splitext(os.path.basename(f[1]))[0]}](https://archive.org/details/{f[0]})')(FUENTES[k])
    open(os.path.join(AQUI, 'ORIGEN.md'), 'w').write('# De dónde salen los sonidos\n\nSon grabaciones reales de dominio público ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)), cortadas y mezcladas con `receta.py`. Las de Freesound se tomaron del conjunto FSD50K; las de archive.org son de las colecciones de efectos de cine que donó la Universidad del Sur de California y de `creative-dice-roll-sounds`.\n\n| Sonido | Grabaciones |\n| --- | --- |\n' + ''.join(f'| {n} | {"; ".join(map(nombre, l))} |\n' for n, l in usa.items()))
