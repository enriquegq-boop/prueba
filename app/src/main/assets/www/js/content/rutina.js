// Rutina en casa sin equipo, de lunes a viernes. Cada ejercicio trae poses para la figura animada.
// Pose: h cadera, t ángulo del torso, a/a2 manos, f/f2 pies, k/k2 y e/e2 sentido de rodillas y codos.
const P = (h, t, a, a2, f, f2, o) => ({ h, t, a, a2, f, f2, k: 1, k2: 1, e: -1, e2: -1, hd: 0, ...o });
const STAND = P([100, 83], 0, [104, 82], [97, 82], [103, 130], [96, 130]);
const PUP = P([103, 111], 67, [140, 130], [136, 130], [59, 130], [57, 130], { e: 1, e2: 1, hd: -8 });
const PDN = P([106, 123], 82, [140, 130], [136, 130], [59, 130], [57, 130], { e: -1, e2: -1, hd: -8 });
const QUAD = P([72, 106], 78, [112, 130], [108, 130], [48, 130], [46, 130], { k: 1, k2: 1, e: 1, e2: 1, hd: -10 });

export const EX = {
  // calentamiento
  jacks: { t: 'Saltos de tijera', u: 's', b: [30, 35, 40], ms: 900, how: ['Abre pies y brazos al mismo tiempo', 'Cae suave, con las rodillas flojas'], p: [P([100, 84], 0, [106, 84], [94, 84], [103, 130], [97, 130], { k: 1, k2: -1, e: 1, e2: -1 }), P([100, 86], 0, [116, 14], [84, 14], [120, 130], [80, 130], { k: 1, k2: -1, e: 1, e2: -1 })] },
  rodillas: { t: 'Rodillas arriba', u: 's', b: [30, 35, 40], ms: 760, how: ['Sube la rodilla a la altura de la cadera', 'Mueve los brazos como al correr'], p: [P([100, 83], 2, [116, 62], [90, 76], [112, 98], [98, 130]), P([100, 83], 2, [90, 76], [116, 62], [98, 130], [112, 98])] },
  brazos: { t: 'Círculos de brazos', u: 's', b: [30, 30, 30], ms: 1500, how: ['Círculos grandes y lentos', 'A la mitad cambia de sentido'], p: [P([100, 83], 0, [132, 44], [68, 44], [106, 130], [94, 130], { k2: -1, e: 1 }), P([100, 83], 0, [112, 14], [88, 14], [106, 130], [94, 130], { k2: -1, e: 1 })] },
  // empuje
  flexrod: { t: 'Flexiones con rodillas', u: 'r', b: [8, 12, 15], ms: 2400, how: ['Rodillas al suelo, cuerpo recto hasta los hombros', 'Baja hasta casi tocar el piso'], p: [P([94, 112], 62, [130, 130], [126, 130], [54, 118], [52, 118], { e: 1, e2: 1, hd: -8 }), P([97, 121], 80, [130, 130], [126, 130], [54, 118], [52, 118], { hd: -8 })] },
  flex: { t: 'Flexiones', u: 'r', b: [6, 10, 16], ms: 2400, how: ['Manos un poco más abiertas que los hombros', 'Aprieta abdomen y glúteos: el cuerpo es una tabla', 'Codos a 45°, no abiertos'], p: [PUP, PDN] },
  diamante: { t: 'Flexiones cerradas', u: 'r', b: [5, 8, 12], ms: 2600, how: ['Manos juntas bajo el pecho', 'Codos pegados al cuerpo', 'Si cuesta, apoya las rodillas'], p: [{ ...PUP, a: [136, 130], a2: [135, 130] }, { ...PDN, a: [134, 130], a2: [133, 130] }] },
  pike: { t: 'Flexión en V para hombros', u: 'r', b: [6, 8, 12], ms: 2600, how: ['Cadera arriba, forma una V invertida', 'Lleva la cabeza hacia el piso, entre las manos'], p: [P([94, 85], 122, [150, 130], [147, 130], [78, 130], [75, 130], { e: -1, e2: -1, hd: 10 }), P([97, 86], 146, [146, 130], [143, 130], [78, 130], [75, 130], { e: -1, e2: -1, hd: -30 })] },
  fondos: { t: 'Fondos en silla', u: 'r', b: [8, 12, 15], ms: 2300, prop: 'silla', how: ['Usa una silla firme pegada a la pared', 'Baja hasta doblar los codos a 90°', 'La espalda pasa cerca del asiento'], p: [P([84, 92], 0, [68, 92], [66, 92], [122, 130], [119, 130], { e: 1, e2: 1 }), P([86, 113], 2, [68, 92], [66, 92], [122, 130], [119, 130], { e: 1, e2: 1 })] },
  toques: { t: 'Plancha tocando hombros', u: 'r', b: [12, 18, 26], ms: 1500, how: ['Desde plancha alta, toca el hombro contrario', 'Que la cadera no se balancee'], p: [{ ...PUP, a: [132, 104], e: -1 }, { ...PUP, a2: [132, 104], e2: -1 }] },
  // piernas
  sentadilla: { t: 'Sentadillas', u: 'r', b: [12, 16, 22], ms: 2400, how: ['Pies al ancho de hombros', 'Lleva la cadera atrás, como si te sentaras', 'Talones siempre en el piso'], p: [STAND, P([82, 108], 34, [134, 72], [130, 72], [104, 130], [100, 130], { e: 1, e2: 1, hd: -20 })] },
  salto: { t: 'Sentadilla con salto', u: 'r', b: [8, 12, 16], ms: 1500, how: ['Baja a media sentadilla y salta', 'Cae suave, primero la punta del pie'], p: [P([85, 106], 32, [84, 98], [80, 98], [104, 130], [100, 130], { hd: -18 }), P([100, 75], 0, [111, 3], [92, 3], [102, 122], [98, 122], { e: 1 })] },
  zancada: { t: 'Zancadas alternas', u: 'r', b: [10, 14, 20], ms: 2400, how: ['Da un paso largo y baja recto', 'La rodilla de atrás casi toca el piso', 'Cuenta las dos piernas'], p: [STAND, P([98, 104], 2, [100, 98], [94, 98], [124, 130], [64, 128], { k: 1, k2: 1 })] },
  puente: { t: 'Puente de glúteo', u: 'r', b: [12, 16, 22], ms: 2300, how: ['Boca arriba, pies cerca de la cadera', 'Sube la cadera y aprieta 1 segundo', 'No arquees la espalda baja'], p: [P([106, 124], -90, [104, 130], [101, 130], [134, 130], [130, 130], { e: 1, e2: 1 }), P([104, 106], -122, [104, 130], [101, 130], [134, 130], [130, 130], { e: 1, e2: 1, hd: 26 })] },
  talones: { t: 'Elevación de talones', u: 'r', b: [15, 20, 30], ms: 1700, prop: 'pared', how: ['Apóyate en la pared', 'Sube lo más que puedas y baja lento'], p: [P([100, 83], 2, [128, 54], [127, 58], [101, 130], [97, 130], { e: 1, e2: 1 }), P([102, 74], 2, [128, 46], [127, 50], [101, 122], [97, 122], { e: 1, e2: 1 })] },
  pared: { t: 'Silla en la pared', u: 's', b: [25, 40, 60], ms: 3000, prop: 'paredI', how: ['Espalda pegada a la pared', 'Rodillas a 90°, muslos paralelos al piso', 'Respira, no aguantes el aire'], p: [P([74, 106], 0, [92, 100], [90, 101], [98, 130], [95, 130]), P([74, 107], 0, [92, 101], [90, 102], [98, 130], [95, 130])] },
  // abdomen
  plancha: { t: 'Plancha', u: 's', b: [20, 35, 55], ms: 3000, how: ['Codos bajo los hombros', 'Cadera ni arriba ni hundida', 'Aprieta el abdomen'], p: [P([102, 118], 77, [158, 130], [155, 130], [55, 130], [53, 130], { hd: -6 }), P([102, 119], 78, [158, 130], [155, 130], [55, 130], [53, 130], { hd: -6 })] },
  escalador: { t: 'Escaladores', u: 's', b: [25, 35, 45], ms: 700, how: ['En plancha alta, lleva una rodilla al pecho', 'Alterna rápido sin subir la cadera'], p: [{ ...PUP, f: [104, 126] }, { ...PUP, f2: [104, 126] }] },
  piernas: { t: 'Elevación de piernas', u: 'r', b: [8, 12, 18], ms: 2600, how: ['Boca arriba, manos junto a la cadera', 'Baja las piernas lento sin tocar el piso', 'La espalda baja pegada al suelo'], p: [P([100, 124], -90, [104, 129], [102, 129], [147, 120], [147, 122]), P([100, 124], -90, [104, 129], [102, 129], [106, 77], [103, 77])] },
  bici: { t: 'Bicicleta', u: 'r', b: [16, 24, 36], ms: 1400, how: ['Codo hacia la rodilla contraria', 'Lento y controlado, sin jalar el cuello'], p: [P([102, 122], -70, [66, 96], [64, 97], [118, 100], [148, 112], { e: 1, e2: 1 }), P([102, 122], -70, [66, 96], [64, 97], [148, 112], [118, 100], { e: 1, e2: 1 })] },
  // espalda y brazos
  remo: { t: 'Remo con mochila', u: 'r', b: [10, 14, 18], ms: 2100, prop: 'mochila', how: ['Mete libros en una mochila', 'Espalda recta, inclinado hacia adelante', 'Jala hacia el ombligo juntando los omóplatos'], p: [P([86, 88], 56, [120, 102], [118, 102], [98, 130], [94, 130], { hd: -20 }), P([86, 88], 56, [103, 84], [101, 84], [98, 130], [94, 130], { hd: -20 })] },
  superman: { t: 'Superman', u: 'r', b: [10, 14, 18], ms: 2500, how: ['Boca abajo, brazos al frente', 'Levanta pecho y piernas a la vez', 'Aguanta 1 segundo arriba'], p: [P([92, 126], 90, [165, 127], [163, 128], [45, 128], [44, 128], { hd: -4 }), P([92, 126], 76, [163, 104], [161, 106], [46, 112], [45, 115], { hd: -10 })] },
  curl: { t: 'Curl con mochila', u: 'r', b: [10, 14, 18], ms: 2100, prop: 'mochila', how: ['Sujeta la mochila por el asa', 'Codos quietos, pegados al cuerpo', 'Baja más lento de lo que subes'], p: [P([100, 83], 0, [107, 80], [105, 80], [103, 130], [96, 130]), P([100, 83], 0, [114, 53], [112, 53], [103, 130], [96, 130])] },
  pajaro: { t: 'Perro de caza', u: 'r', b: [10, 14, 20], ms: 2500, how: ['En cuatro puntos, espalda plana', 'Estira brazo y pierna contrarios', 'Cuenta los dos lados'], p: [QUAD, { ...QUAD, a: [145, 90], e: -1, f2: [26, 100], k2: 1 }] },
  angel: { t: 'Ángel boca abajo', u: 'r', b: [8, 12, 16], ms: 2600, how: ['Boca abajo, pecho un poco levantado', 'Lleva los brazos de la cadera a la cabeza', 'Sin tocar el piso con las manos'], p: [P([92, 126], 82, [98, 112], [96, 114], [45, 128], [44, 128], { e: 1, e2: 1, hd: -8 }), P([92, 126], 82, [164, 112], [162, 114], [45, 128], [44, 128], { e: 1, e2: 1, hd: -8 })] },
  // cuerpo completo
  burpee: { t: 'Burpees', u: 'r', b: [6, 9, 13], ms: 2800, how: ['Agáchate, lleva los pies atrás, vuelve y salta', 'Principiante: sin salto, paso a paso'], p: [P([100, 75], 0, [111, 3], [92, 3], [102, 122], [98, 122], { e: 1 }), P([84, 112], 50, [120, 130], [117, 130], [100, 130], [96, 130], { hd: -20 }), PUP, P([84, 112], 50, [120, 130], [117, 130], [100, 130], [96, 130], { hd: -20 })] },
  // estiramientos
  nino: { t: 'Postura del niño', u: 's', b: [35, 35, 35], ms: 3600, how: ['Siéntate sobre los talones y estira los brazos', 'Suelta la espalda y respira profundo'], p: [P([72, 114], 85, [141, 129], [138, 129], [68, 129], [66, 129], { hd: 16 }), P([71, 115], 88, [143, 129], [140, 129], [67, 129], [65, 129], { hd: 14 })] },
  cobra: { t: 'Cobra', u: 's', b: [30, 30, 30], ms: 3600, how: ['Boca abajo, sube el pecho con las manos', 'Hombros lejos de las orejas'], p: [P([88, 126], 56, [124, 130], [122, 130], [41, 129], [40, 129], { e: 1, e2: 1, hd: -24 }), P([88, 126], 48, [122, 130], [120, 130], [41, 129], [40, 129], { e: 1, e2: 1, hd: -30 })] },
  toepies: { t: 'Tocar los pies', u: 's', b: [30, 30, 30], ms: 3600, how: ['Baja con la espalda redonda', 'Rodillas un poco flexionadas'], p: [P([94, 83], 138, [110, 122], [108, 122], [101, 130], [97, 130], { hd: 10 }), P([93, 83], 150, [106, 127], [104, 127], [101, 130], [97, 130], { hd: 10 })] },
  cuadriceps: { t: 'Estiramiento de cuádriceps', u: 's', b: [40, 40, 40], ms: 3600, prop: 'pared', how: ['Talón al glúteo, rodillas juntas', 'A la mitad cambia de pierna'], p: [P([100, 83], 2, [88, 80], [127, 52], [84, 86], [100, 130], { e: -1, e2: 1, k: 1 }), P([100, 83], 2, [86, 78], [127, 52], [82, 84], [100, 130], { e: -1, e2: 1, k: 1 })] },
  gato: { t: 'Gato y vaca', u: 's', b: [35, 35, 35], ms: 3400, how: ['En cuatro puntos, arquea y redondea la espalda', 'Inhala al bajar, exhala al subir'], p: [{ ...QUAD, hd: -40 }, { ...QUAD, h: [73, 103], t: 82, hd: 46 }] },
};

export const PLAN = {
  1: { t: 'Empuje', d: 'Pecho, hombros y tríceps', warm: ['jacks', 'brazos'], main: ['flex', 'pike', 'fondos', 'diamante', 'toques'], cool: ['cobra', 'nino'] },
  2: { t: 'Piernas', d: 'Cuádriceps, glúteos y pantorrillas', warm: ['rodillas', 'jacks'], main: ['sentadilla', 'zancada', 'puente', 'talones', 'pared'], cool: ['cuadriceps', 'toepies'] },
  3: { t: 'Abdomen y cardio', d: 'Centro del cuerpo y resistencia', warm: ['jacks', 'gato'], main: ['escalador', 'plancha', 'piernas', 'bici', 'rodillas'], cool: ['cobra', 'nino'] },
  4: { t: 'Espalda y brazos', d: 'Postura, dorsales y bíceps', warm: ['brazos', 'gato'], main: ['remo', 'superman', 'curl', 'pajaro', 'angel'], cool: ['nino', 'toepies'] },
  5: { t: 'Cuerpo completo', d: 'Todo junto para cerrar la semana', warm: ['jacks', 'rodillas'], main: ['burpee', 'sentadilla', 'flex', 'zancada', 'plancha'], cool: ['cuadriceps', 'cobra', 'nino'] },
  6: { t: 'Movilidad', d: 'Opcional: 5 minutos para soltar el cuerpo', warm: [], main: [], cool: ['gato', 'nino', 'cobra', 'toepies', 'cuadriceps', 'brazos'] },
};
PLAN[7] = PLAN[6];

/** Arma la sesión del día según nivel (1-3), carga personal y semana de entrenamiento. */
export const session = (d, { fit = 1, load = 1, week = 0 }) => {
  const p = PLAN[d], sets = [0, 2, 3, 4][fit], rest = [0, 45, 40, 30][fit], k = load * (1 + 0.04 * Math.min(week, 12)), out = [];
  const amt = (e, q = k) => { const n = e.b[fit - 1] * q; return e.u === 's' ? Math.round(n / 5) * 5 : Math.max(4, Math.round(n)); };
  const sub = id => (fit === 1 && load < 1.25 && id === 'flex' ? 'flexrod' : id);
  p.warm.forEach(id => out.push({ k: 'ex', id, n: amt(EX[id], 1), ph: 'Calentamiento' }));
  if (p.warm.length) out.push({ k: 'rest', n: 20 });
  p.main.forEach((q, i) => { const id = sub(q); for (let s = 1; s <= sets; s++) { out.push({ k: 'ex', id, n: amt(EX[id]), s, sets, ph: `Ejercicio ${i + 1} de ${p.main.length}` }); if (s < sets || i < p.main.length - 1) out.push({ k: 'rest', n: s < sets ? rest : rest + 15 }); } });
  if (p.main.length) out.push({ k: 'rest', n: 30 });
  p.cool.forEach(id => out.push({ k: 'ex', id, n: amt(EX[id], 1), ph: p.main.length ? 'Estiramiento' : 'Movilidad' }));
  const secs = out.reduce((s, o) => s + (o.k === 'rest' ? o.n : EX[o.id].u === 's' ? o.n + 4 : (o.n * Math.min(2600, EX[o.id].ms)) / 1000 + 6), 0);
  return { ...p, steps: out, min: Math.round(secs / 60), sets };
};
