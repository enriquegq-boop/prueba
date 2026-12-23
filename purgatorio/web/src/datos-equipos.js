// Contenido para jugar en equipos. Mismas etiquetas que datos.js, y una más: j, hace falta un jurado (gente de otro equipo)
// {x}: con quién le toca a quien se sacrifique. La carta no lo dice: sale el nombre cuando el equipo ya decidió
// p: con alguien de su mismo sexo, de amigos (ver datos-panas.js)
// {uno}: «uno de ustedes» · {todos}: «los dos», «los tres»... · {equipo}: cómo se llama el equipo
const q = (nivel, lista) => lista.map(x => Array.isArray(x) ? [nivel, ...x] : [nivel, x, '']);

/** Nombre, color y figura de cada equipo. La figura es la de FIGURAS (casillas.js). */
export const EQUIPOS = [['Los Angelitos', '#2d6fb8', 9], ['Los Demonios', '#d6452b', 1], ['Los Benditos', '#e0a021', 0], ['Los Pecadores', '#c2487f', 11], ['Las Ánimas', '#17898c', 13], ['Los Malditos', '#6b4fb0', 15], ['Los Infieles', '#2f8a5b', 4], ['Los Borrachos', '#a8602c', 10]].map(([nombre, color, figura]) => ({ nombre, color, figura }));

/** Lo hace una sola persona del equipo y las demás beben. Se lee después de «Uno de ustedes» y después de un nombre. */
export const SACRIFICIOS = [
  ...q(1, [
    ['le entrega su celular desbloqueado a otro equipo durante 1 minuto', 'f'],
    'atiende a toda la mesa hasta su próximo turno: sirve, recoge y dice «a la orden, mi amor»',
    ['llama a quien elija la mesa y le canta el cumpleaños feliz completo, aunque no sea hoy', 'f'],
    'deja que otro equipo le pinte algo en la cara y se queda así toda la noche',
    ['se toma la foto más fea de su vida y la deja una hora como foto de perfil', 'f'],
    'come una cucharada de la mezcla de comida que otro equipo le prepare en la cocina',
    'imita a cada persona de la mesa hasta que adivinen quién es',
    'confiesa una mentira que le haya dicho a alguien de esta mesa y que nadie descubrió',
    ['lee en voz alta los últimos tres mensajes que mandó, sin saltarse ninguno', 'f'],
    ['sube una historia escrita por otro equipo y no la borra hasta mañana', 'f'],
    'le pide perdón de rodillas a cada rival, con un motivo distinto cada vez',
    'contesta todo cantando hasta que le toque tirar otra vez',
    ['deja que otro equipo le escriba un mensaje a quien quiera desde su celular', 'f'],
    'sostiene un vaso lleno en la cabeza durante 2 minutos. Si lo riega, bebe {t2}',
    'dice qué piensa de verdad de cada persona de la mesa, en una sola frase por cabeza',
    ['recibe 20 segundos de burlas de {x} sin defenderse ni reírse', 'p'],
    ['imita la voz y los gestos de {x} hasta su próximo turno', 'p'],
    ['narra como comentarista deportivo todo lo que haga {x} hasta su próximo turno', 'p'],
    ['saluda a {x} como si llevaran 20 años sin verse, con llanto incluido', 'p'],
    ['le canta a {x} una canción de despecho con la mano en el pecho', 'p'],
    ['deja que {x} le escriba un estado de burla y no lo borra hasta mañana', 'pf'],
    ['deja que {x} le ponga un apodo y toda la mesa lo usa esta noche', 'p'],
  ]),
  ...q(2, [
    ['le escribe a su ex «anoche soñé contigo» y lee la respuesta cuando llegue', 'f'],
    'cuenta la peor noche de su vida amorosa, con lugar y con vergüenza incluida',
    ['le dice a {x} la frase más cursi que se le ocurra, a los ojos y sin reírse', 'q'],
    ['enseña su última conversación con alguien que le guste', 'f'],
    'confiesa de quién de la mesa sentiría celos y por qué',
    ['enseña su lista de bloqueados y cuenta qué hizo la persona que elija la mesa', 'f'],
    'cuenta una infidelidad con todos los detalles: suya o de alguien cercano',
    ['baila con {x} una canción lenta hasta que acabe el coro', 'c'],
    ['le hace un masaje de hombros a {x} durante 1 minuto', 'c'],
    ['le manda un audio con voz de cama a alguien que le guste', 'f'],
    ['pone de estado «busco quien me abrace hoy» durante 1 hora', 'f'],
    ['lee en voz alta la última pelea que tuvo por mensaje', 'f'],
    ['se sienta en el piso, a los pies de {x}, hasta su próximo turno', 'c'],
    ['dice con quién de la mesa saldría a escondidas y qué excusa inventaría en su casa', 'q'],
    'cuenta qué es lo más bajo que ha hecho por celos',
  ]),
  ...q(3, [
    ['se quita una prenda y no la recupera hasta que una ficha del equipo llegue al cielo', 'r'],
    ['le da un beso en el cuello a {x} que dure 5 segundos', 'b'],
    ['se sienta en las piernas de {x} hasta que el equipo vuelva a tirar', 'c'],
    'cuenta la última vez que tuvo sexo: dónde fue, cuánto duró y qué nota se pone',
    ['le susurra una fantasía al oído a {x} y aguanta lo que le conteste', 'c'],
    ['enseña la foto más atrevida que tenga en el celular, suya y de nadie más', 'f'],
    ['le baila encima a {x} durante 20 segundos', 'c'],
    ['le muerde la oreja a {x}, despacio', 'b'],
    ['recibe de {x} una nalgada de las que suenan', 'c'],
    ['intercambia la camiseta con {x} hasta que acabe la partida', 'cr'],
    'gime el nombre de su equipo tres veces, cada una más fuerte que la anterior',
    'confiesa en qué lugar prohibido lo ha hecho, o en cuál se muere por hacerlo',
    ['enseña lo último que buscó en internet que no querría que viera su mamá', 'f'],
    'cuenta qué es lo que más le prende y lo actúa durante 10 segundos',
    ['deja que {x} le escriba algo en la piel, en el lugar más atrevido donde se deje', 'c'],
  ]),
  ...q(4, [
    ['le da a {x} un beso de 10 segundos. La mesa cuenta', 'b'],
    ['se queda en ropa interior hasta que el equipo vuelva a tirar', 'r'],
    ['le pasa un trago a {x} de boca a boca', 'b'],
    ['se encierra 3 minutos con {x} en otro cuarto. Al volver, la mesa hace tres preguntas', 'c'],
    ['le hace a {x} un baile de los que se pagan, durante una canción entera', 'c'],
    'cuenta lo más sucio que le han pedido en la cama y dice si lo hizo',
    ['le lame sal del cuello a {x} y se toma un trago', 'b'],
    'actúa su posición favorita con una almohada durante 20 segundos',
    ['le enseña su foto más prohibida, suya y de nadie más, a quien elija la mesa', 'f'],
    ['le dice a {x} al oído qué le haría esta noche, paso a paso', 'c'],
    ['recibe un beso de {x} donde elija la mesa, menos en la boca', 'b'],
    ['le baila perreo a {x} durante una canción entera', 'c'],
    ['se quita la ropa interior sin enseñar nada y la deja en la mesa hasta su próximo turno', 'r'],
    ['recibe tres nalgadas de {x}, las cuenta en voz alta y da las gracias', 'c'],
    'se pone nota del 1 al 10 en la cama y la defiende con un ejemplo real',
  ]),
];

/** Lo que pide el diablo a cambio de una ventaja. Se lee después de «si». */
export const TRATOS = [
  ...q(1, [
    '{todos} cantan a gritos el coro de la canción que elija la mesa', '{uno} no dice ni una palabra hasta que el equipo vuelva a tirar', '{uno} les sirve los tragos a los demás equipos durante toda la ronda',
    '{todos} confiesan la última mentira que se dijeron entre ustedes', ['{uno} deja que otro equipo le elija la foto de perfil por una hora', 'f'], '{todos} se intercambian los zapatos hasta el final de la partida',
    '{todos} dicen qué es lo que menos soportan de su propio equipo, mirándose a la cara', ['{uno} llama a su mamá en altavoz y le dice cuánto la quiere', 'f'], '{todos} hacen reverencia cada vez que hable otro equipo, hasta volver a tirar',
  ]),
  ...q(2, [
    ['{uno} le escribe a su ex «todavía tengo tu ropa»', 'f'], ['{uno} enseña el chat que borraría antes de morirse', 'f'], '{todos} dicen con quién de la mesa se irían de viaje y con quién jamás',
    ['{uno} deja que la mesa elija a quién le manda un corazón, ahora mismo', 'f'], '{todos} bailan en el centro hasta que otro equipo diga basta', '{uno} cuenta a quién engañó, o con quién estuvo a punto',
    '{todos} cuentan de qué beso se arrepienten más',
  ]),
  ...q(3, [
    ['{todos} se quitan una prenda y no la recuperan hasta llegar al cielo', 'r'], ['{uno} deja que un rival le dibuje algo en la espalda', 'c'], '{todos} cuentan su mejor y su peor noche de sexo, sin decir nombres',
    ['{uno} enseña lo más vergonzoso de su historial', 'f'], ['{uno} le da un beso en la boca a alguien de la mesa que también quiera', 'b'], '{todos} dicen en qué parte del cuerpo les gusta que les besen',
    '{todos} dicen con quién de la mesa han soñado algo que no se cuenta',
  ]),
  ...q(4, [
    ['{todos} se quedan en ropa interior hasta que el equipo vuelva a tirar', 'r'], ['{uno} pasa 3 minutos a oscuras en otro cuarto con alguien de la mesa que también quiera', 'c'], '{todos} cuentan la fantasía que nunca le han dicho a nadie',
    ['{uno} le da un beso de 10 segundos a alguien de la mesa que también quiera', 'b'], '{todos} hacen cómo suenan cuando terminan y la mesa elige quién convence más', ['{uno} le enseña su foto más atrevida al rival que elija la mesa', 'f'],
    '{todos} confiesan lo más sucio que han hecho y con quién',
  ]),
];

/** Dos condenas y hay que escoger una. */
export const ELIJAN = [
  ...q(1, [
    ['Nadie del equipo toca su celular hasta volver a tirar', 'f', '{uno} entrega el suyo y la mesa le lee sus últimas tres búsquedas'], ['{todos} hablan cantando hasta volver a tirar', '', '{uno} le sirve a toda la mesa durante una ronda'],
    ['{todos} confiesan la última trampa que hicieron', '', '{uno} contesta tres preguntas de la mesa sin poder mentir'], ['{todos} imitan a la pareja más insoportable que conozcan', '', '{uno} imita a cada persona de su equipo y nadie se puede defender'],
    ['{todos} le piden perdón a la mesa por algo real', '', '{uno} dice el peor defecto de cada persona de su equipo'], ['{uno} llama a un familiar en altavoz y le pide consejos de amor', 'f', '{todos} le escriben «te extraño» a alguien con quien no hablan hace meses'],
  ]),
  ...q(2, [
    ['{uno} le escribe a su ex «hoy te vi»', 'f', '{todos} enseñan el último chat que archivaron'], ['{todos} dicen a quién de la mesa besarían', '', '{uno} dice quién de la mesa le cae peor y por qué'],
    ['{uno} cuenta cómo le rompieron el corazón', '', '{todos} cuentan a quién se lo rompieron'], ['{todos} le sueltan un piropo a cada rival', '', '{uno} baila 40 segundos sin música en medio de la mesa'],
    ['{todos} cuentan la mentira más grande que le han dicho a una pareja', 'f', '{uno} enseña la foto más vieja que guarda de un ex'], ['{uno} deja que un rival le revise la galería durante 30 segundos', 'f', '{todos} dicen a quién tienen silenciado y por qué'],
  ]),
  ...q(3, [
    ['{todos} se quitan una prenda', 'r', '{uno} se quita dos'], ['{todos} dicen dónde fue la última vez que tuvieron sexo', '', '{uno} lo cuenta todo: dónde, cuánto duró y qué nota se pone'],
    ['{uno} gime 10 segundos sin reírse', '', '{todos} cuentan qué les piden siempre en la cama'], ['{todos} dicen con quién de la mesa se irían a la cama', '', '{uno} dice con quién jamás y se lo explica en la cara'],
    ['{uno} actúa su mejor cara de placer', '', '{todos} actúan la peor que han visto'], ['{uno} se queda sin camiseta hasta volver a tirar', 'r', '{todos} se quedan sin zapatos ni medias toda la partida'],
  ]),
  ...q(4, [
    ['{todos} se quedan en ropa interior durante una ronda', 'r', '{uno} se queda sin nada debajo de la ropa hasta el final'], ['{uno} cuenta la fantasía que más pena le da', '', '{todos} cuentan lo más raro que han hecho en la cama'],
    ['{uno} le enseña su foto más atrevida a un rival', 'f', '{todos} enseñan qué fue lo último que buscaron en una página porno'], ['{uno} hace un striptease de una canción, hasta donde quiera', 'r', '{todos} lo hacen durante 20 segundos'],
    ['{todos} dicen con cuántas personas han estado', '', '{uno} cuenta con detalles la peor de todas'], ['{uno} gime el nombre de un rival', '', '{todos} actúan su posición favorita con una almohada'],
  ]),
];

/** Los hace el equipo entero, a la vez. */
export const RETOS = [
  ...q(1, [
    'Un minuto para ensayar y luego una coreografía de 20 segundos. Todo el equipo o nada.', 'Inventen el himno de {equipo} y cántenlo con la mano en el pecho.', 'Hagan una estatua que represente a otro equipo. Si lo adivinan a la primera, reparten {t3}.',
    'Cuenten hasta 20 entre todos, un número cada quien y sin señas. Si dos hablan a la vez, empiezan de nuevo. Tienen tres intentos.', 'Vendan a su equipo como telenovela: título, trama y quién muere primero.', 'Aguanten 1 minuto sin reírse mientras los demás hacen lo que sea, sin tocarlos.',
    'Hablen 1 minuto entre ustedes usando solo títulos de canciones.', 'Digan a la de tres, sin ponerse de acuerdo, quién de la mesa es el alma de la fiesta. Si no coinciden, repiten hasta lograrlo.',
  ]),
  ...q(2, [
    'Recreen la ruptura más dramática que haya vivido alguien del equipo. Con lágrimas.', ['Escriban entre todos el mensaje perfecto para conquistar a un rival y léanselo en la cara.', 'q'], 'Actúen una primera cita que sale terriblemente mal. Tienen 40 segundos.',
    'Escojan al rival con más cara de infiel y defiéndanlo como abogados en un juicio.', 'Digan un defecto y un encanto de cada rival, sin repetir ninguno.', 'Imiten cómo coquetea cada persona de su equipo. La mesa dice si se parece.',
  ]),
  ...q(3, [
    'Actúen la escena más caliente que se les ocurra sin tocarse. 30 segundos.', 'Narren una noche de sexo como si fuera un partido de fútbol. Con gol y repetición.', ['Quítense una prenda cada quien al ritmo de la canción que elija la mesa.', 'r'],
    'Inventen el título, la trama y el precio de la película porno de otro equipo.', 'Escriban entre todos el anuncio para conseguirle amante a alguien del equipo y léanlo con voz de radio.',
  ]),
  ...q(4, [
    'Canten el cumpleaños feliz completo, pero solo con gemidos.', 'Demuestren tres posiciones usando cojines. La mesa les pone nombre.', 'Den una clase de sexo de 40 segundos: tema, demostración en el aire y tarea para la casa.',
    'Subasten una noche con alguien del equipo: virtudes, defectos y qué incluye. Quien ofrezca más tragos, hasta cinco, se los bebe y se la gana de mentiras.',
  ]),
];
/** Se contestan entre todos, y hay que ponerse de acuerdo. */
export const PREGUNTAS = [
  ...q(1, [
    '¿Quién de su equipo es el eslabón más débil? Pónganse de acuerdo y expliquen por qué.', '¿Cuál es la peor anécdota que comparten? Cuéntenla por turnos, una frase cada quien.', 'Si su equipo fuera una banda criminal, ¿quién planea, quién distrae y a quién agarran primero?',
    '¿A qué equipo traicionarían primero y cómo? Queremos el plan completo.', '¿Qué rival les da más miedo con tragos encima? Digan qué hizo para ganárselo.', '¿Quién de su equipo dejaría morir a los demás en una película de terror?',
  ]),
  ...q(2, [
    '¿Quién de su equipo volvería con su ex esta misma noche? Decídanlo y que se defienda.', '¿Con qué rival encerrarían una noche a alguien de su equipo? Digan a quién y por qué.', '¿Quién de su equipo coquetea sin darse cuenta? Den un ejemplo de hoy.',
    '¿Qué es lo más bajo que ha hecho cada quien por conseguir un beso?', '¿Quién de la mesa esconde un amor? Den nombre y pruebas.',
  ]),
  ...q(3, [
    '¿Quién de la mesa creen que es mejor en la cama? Pónganse de acuerdo y den razones.', '¿Quién de su equipo hace más ruido? Voten, y que la persona se defienda.', 'Ordenen a los rivales de más tímido a más salvaje en la cama.',
    '¿En qué lugar raro lo ha hecho cada quien? Gana el peor.', '¿Qué rival tiene la mente más sucia y qué estará pensando ahora mismo?',
  ]),
  ...q(4, [
    '¿Qué es lo más sucio que le gustaría probar a cada quien? Sin reírse de nadie.', '¿Quién de la mesa se ha acostado con más gente? Digan un número y que la persona conteste «más» o «menos».', 'Si tuvieran que hacer un trío con gente de la mesa, ¿a quién invitarían y por qué?',
    '¿Quién de su equipo aguantaría menos sin sexo? Digan cuántos días y en qué lo notarían.',
  ]),
];

/** Lo que el diablo les dice por separado y, si alguien traiciona, lo que pagan los leales. Sin pago propio, beben. */
export const TRAICIONES = [
  ...q(1, [
    '«Vende a tu equipo y hoy no pagas nada. Nadie tiene por qué enterarse.»', 'Los agarraron robando vino en el cielo y los interrogan por separado. Quien hable se va a su casa.', 'El barco se hunde y el salvavidas aguanta a una sola persona. ¿Lo agarras o te hundes con tu equipo?',
    '«Tengo un perdón para quien me diga: fue mi equipo.»', ['Alguien de ustedes rompió algo carísimo en la casa del diablo. ¿Se callan o se acusan?', '', 'contar su peor vergüenza de este año'], ['El diablo invita la cena, pero alguien tiene que pagar la cuenta.', '', 'servir los tragos de toda la mesa hasta volver a tirar'],
  ]),
  ...q(2, [
    ['El diablo tiene capturas de todos sus chats. Quien traicione borra las suyas.', 'f', 'leer en voz alta los últimos tres mensajes que mandó'], ['Hay un ex esperando en la puerta. Quien traicione sale por la ventana.', 'f', 'escribirle «hola, ¿cómo estás?» a un ex'],
    ['El diablo quiere un chisme del bueno. Quien traicione escucha sin contar nada.', '', 'contar un chisme propio que nadie de aquí sepa'],
  ]),
  ...q(3, [
    ['El infierno se cobra en ropa. Quien traicione se queda con la suya.', 'r', 'quitarse una prenda'], ['El diablo quiere un espectáculo. Quien traicione lo ve desde su silla.', '', 'bailar 30 segundos como si le pagaran por eso'],
    ['El diablo pide secretos de cama. Quien traicione se guarda los suyos.', '', 'contar un secreto de cama'],
  ]),
  ...q(4, [
    ['Aquí abajo hace calor. Quien traicione se queda con la ropa puesta.', 'r', 'quedarse en ropa interior hasta que el equipo vuelva a tirar'], ['El diablo quiere oírlos. Quien traicione no abre la boca.', '', 'gemir 10 segundos sin reírse'],
    ['El diablo quiere ver su galería. Quien traicione la esconde.', 'f', 'enseñar su foto más atrevida, suya y de nadie más'],
  ]),
];

/** Telepatía: cada quien contesta en secreto y hay que coincidir. Las respuestas son una lista, «mesa» (alguien de la mesa) o «equipo» (alguien del equipo). */
export const MENTES = [
  ...q(1, [
    ['¿Quién de la mesa termina peor esta noche?', '', 'mesa'], ['¿Quién de su equipo llega siempre tarde?', '', 'equipo'], ['¿Quién de su equipo aguantaría menos en una cárcel?', '', 'equipo'], ['¿Quién de la mesa esconde más secretos?', '', 'mesa'],
    ['Se ganan un viaje y salen mañana. ¿A dónde?', '', ['Playa', 'Montaña', 'Ciudad', 'A la cama']], ['Se incendia la casa. ¿Qué salvan primero?', '', ['El trago', 'El celular', 'La mascota', 'Mi pellejo']], ['¿Quién de la mesa los delataría primero?', '', 'mesa'],
    ['¿Con qué trago se pierde la dignidad?', '', ['Aguardiente', 'Tequila', 'Ron', 'Vino']], ['¿Quién de su equipo manda?', '', 'equipo'], ['¿Quién de la mesa le debe plata a más gente?', '', 'mesa'], ['¿Quién de su equipo miente mejor?', '', 'equipo'],
  ]),
  ...q(2, [
    ['¿Quién de la mesa besa mejor?', '', 'mesa'], ['¿Quién de su equipo tiene peor ojo para escoger pareja?', '', 'equipo'], ['¿Quién de la mesa le va a escribir hoy a su ex?', '', 'mesa'], ['¿Qué duele más?', '', ['Que te engañen', 'Que te dejen en visto', 'Que ande con tu amigo', 'Que te olvide']],
    ['¿Quién de su equipo se enamora más rápido?', '', 'equipo'], ['¿Qué arruina una primera cita?', '', ['Mal aliento', 'Hablar del ex', 'No pagar', 'Mirar el celular']], ['¿Quién de la mesa coquetea hasta con las plantas?', '', 'mesa'], ['¿Quién de la mesa perdonaría una infidelidad?', '', 'mesa'],
  ]),
  ...q(3, [
    ['¿Cómo es mejor?', '', ['Luz prendida', 'Luz apagada', 'Con velas']], ['¿Dónde lo harían hoy mismo?', '', ['Carro', 'Ascensor', 'Playa', 'Cocina']], ['¿Quién de la mesa es una fiera en la cama?', '', 'mesa'], ['¿Quién de su equipo tiene el historial más sucio?', '', 'equipo'],
    ['¿Qué quita más las ganas?', '', ['Medias puestas', 'Que hable de más', 'Que mire el celular', 'Mal aliento']], ['¿A qué hora se pone mejor?', '', ['Mañana', 'Siesta', 'Noche', 'Madrugada']], ['¿Quién de la mesa está pensando en sexo ahora mismo?', '', 'mesa'], ['¿Quién de su equipo mandaría una foto sin ropa?', '', 'equipo'],
  ]),
  ...q(4, [
    ['¿Con quién de la mesa harían un trío?', '', 'mesa'], ['¿Quién de la mesa hace más ruido?', '', 'mesa'], ['¿Cómo lo prefieren?', '', ['Rápido y duro', 'Lento y largo', 'Primero uno, luego el otro']], ['¿Quién de su equipo lleva más tiempo sin sexo?', '', 'equipo'],
    ['¿Qué posición gana?', '', ['Arriba', 'Abajo', 'De lado', 'Por detrás']], ['¿Quién de la mesa tiene un juguete escondido?', '', 'mesa'], ['¿Qué no puede faltar?', '', ['Besos', 'Nalgadas', 'Hablar sucio', 'Mordiscos']],
  ]),
];

/** Un equipo contra otro. */
export const CHOQUES = [
  ...q(1, [
    'Vencidas: cada equipo manda a alguien. Los demás animan como en un estadio.', 'Insultos elegantes, un equipo y luego el otro. Pierde el que se ría o se quede sin ideas.', 'Tienen 30 segundos para hacer reír al otro equipo sin tocarlo, y después cambian. Pierde el que se ría más rápido.',
    ['Cada equipo imita a alguien del otro. Pierde la peor imitación.', 'j'], 'Torre de vasos vacíos: en 1 minuto, la más alta gana.', 'Cada equipo cuenta tres historias y una es mentira. Pierde el que no descubra la del otro.', 'Miradas a muerte, una persona por equipo. Pierde quien parpadee, se ría o se sonroje.',
  ]),
  ...q(2, ['Frases para ligar, por turnos. Pierde el equipo que repita, se trabe o se ría.', ['Cada equipo cuenta su peor cita. Pierde la que dé menos pena.', 'j'], ['Baile a muerte: 30 segundos por equipo. Pierde el que tenga menos sabor.', 'j'], 'Por turnos, excusas de alguien que está siendo infiel. Pierde el equipo que repita o se trabe.']),
  ...q(3, [
    'Gemidos por turnos, cada uno más fuerte que el anterior. Pierde el equipo que se raje o se ría.', ['Cada equipo vende en 20 segundos una noche con alguien de los suyos. Pierde el que nadie compraría.', 'j'], 'Digan por turnos lugares donde lo han hecho. Pierde el equipo que se quede sin lugares.',
    ['En 20 segundos, hagan un montón con lo que se quieran quitar: zapatos, medias, aretes, lo que sea. Gana el más grande.', 'r'],
  ]),
  ...q(4, ['Posiciones por turnos, con nombre y demostración en el aire. Pierde el equipo que se trabe.', ['Cada equipo confiesa lo más sucio que ha hecho uno de los suyos. Pierde el más santo.', 'j'], 'Por turnos, formas de decir «tener sexo». Pierde el equipo que repita o se trabe.']),
];
