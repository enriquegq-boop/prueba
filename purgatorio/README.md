# Purgatorio

Juego para fiestas de mayores de 18, para Android. Un mundo 3D vertical con tres mazos: Cielo, Tierra e Infierno. Cada carta lleva una pregunta por un lado y un reto por el otro. Funciona sin internet, en un solo celular o cada quien con el suyo.

## Juegos

| Juego | Cómo va |
| --- | --- |
| El parqués | Se sale de la cárcel con pares, se da la vuelta al tablero y se sube al cielo. Cada casilla abre uno de los otros juegos |
| Las cartas | Eliges mazo y la carta cae en pregunta o reto. Voltearla cuesta un trago |
| La ruleta | Doce casillas y hasta seis propias |
| La botella | Un pacto entre dos personas |
| Yo nunca | Quien sí lo hizo, bebe |
| ¿Quién es más probable? | La mesa señala, alguien paga |
| La bomba | Categorías contra una mecha de duración secreta |
| Noche completa | Todos los juegos mezclados |

Hay cuatro niveles de atrevimiento, cuatro de fuerza (incluido sin alcohol), cartas propias que se comparten por mensaje, maldiciones, mandamientos, duelos, escudos y un juicio final.

## El tablero crece con el grupo

El parqués tiene un puesto por persona o por equipo, de 2 a 16. Con seis personas el tablero lleva seis brazos y seis cárceles; si alguien entra tarde le sale un brazo nuevo, y si se va, el suyo desaparece.

## Equipos

Desde cuatro personas se puede jugar en equipos de 2, 3 o 4 que comparten color y fichas. Se reparten parejos, se arman a mano o se revuelven, y quienes son pareja quedan juntos. Las piezas las mueve la persona del equipo a la que le toca, por turnos.

- **Dilema**: el equipo decide quién hace el reto. Los demás beben a cambio. Si no se ponen de acuerdo, decide el diablo.
- **Trato con el diablo**: un reto a cambio de un premio en el tablero, que se puede rechazar.
- **Todos a una**: lo hace el equipo entero o nadie.
- **Traición**: cada quien elige en secreto si es leal. Quien traiciona se salva y pagan los demás.
- **Telepatía**: ganan si contestan lo mismo sin hablarse.
- **Relevo**: en una carta normal, alguien del equipo puede hacer el reto a cambio de que beba quien se libra.

Las casillas de equipo no ponen contacto obligado entre compañeros.

## Cada quien con su celular

El parqués se puede jugar en un solo celular o en varios que estén en la misma red WiFi, o en la zona WiFi de quien crea la partida. Ese celular muestra un código QR y los demás lo escanean: entran desde el navegador, sin instalar nada y sin internet.

- La partida vive en el celular que la creó. Los demás piden jugadas y reciben qué dibujar. Las reglas validan cada jugada y a nadie le llegan los secretos ajenos.
- Hasta 16 personas, unas con su celular y otras compartiendo el principal. Se puede entrar con la partida empezada.
- Si a alguien se le corta la señal, vuelve solo a su lugar. Mientras tanto su turno se juega en el celular principal.
- El servidor solo se abre cuando alguien toca «Cada quien con su celular». Atiende direcciones locales, pide el código de la sala y limita tamaño y ritmo de los mensajes.

## En iPhone

En `docs/`, en la raíz del repositorio, queda una versión web que se instala desde Safari con «Agregar a inicio». Funciona sin internet, guarda la partida y se actualiza sola. GitHub Pages la publica en https://enriquegq-boop.github.io/prueba/ (Settings, Pages, esta rama y la carpeta `/docs`).

- Trae todos los juegos en un solo celular. La sala para varios celulares la abre la app de Android, porque un navegador no puede hacer de servidor; los iPhone entran escaneando el código.
- Hace falta iOS 15 o más nuevo. No vibra: Safari no lo permite.

## Cuidados que el código garantiza

- Los besos, el contacto, la ropa y el celular se permiten por separado.
- Cada persona entra como hombre o mujer, y los besos, el contacto y el coqueteo dirigidos a alguien solo salen entre quienes combinan. Por defecto, hombre con mujer; se cambia por persona.
- Entre hombres y entre mujeres salen retos de amigos, para reírse y burlarse, sin coqueteo ni besos.
- A quien no acepta contacto nunca le toca un reto así, ni como protagonista ni como compañía. El contacto de quien tiene pareja queda en la pareja.
- Los retos de besos, contacto o ropa se cambian sin castigo.
- Nadie recibe más de seis sorbos de golpe, y hay rondas de agua según los turnos jugados.

`web/tests` comprueba estas reglas.

## Compilar

```bash
./compilar.sh
```

Hace falta Node 20, Java 17, Gradle 8.14 y el SDK de Android. Deja el APK en `dist/`. La llave de firma (`android/purgatorio.keystore` y `android/firma.properties`) no está en el repositorio: sin ella no se puede publicar una actualización que se instale encima.

## Estructura

- `web/src/datos.js`, `datos-equipos.js` y `datos-panas.js`: preguntas, retos y demás textos
- `web/src/juego.js`, `parques.js` y `equipos.js`: reglas, sin interfaz
- `web/src/sonido.js`: qué suena y cuándo. Las grabaciones están en `web/sonidos`, con su origen y la receta que las corta
- `web/src/escena.js`, `tablero.js`, `casillas.js` y `cartas.js`: mundo 3D, tablero del parqués y dibujo de las cartas
- `web/src/fondos.js`: los fondos. Junta las láminas de `web/fondos`, cada una a su profundidad; ahí mismo están su origen y la receta
- `web/src/app.js`: pantallas del celular que crea la partida
- `web/src/mesa.js`: pantallas del parqués, iguales en todos los celulares
- `web/src/sala.js`: quién juega desde dónde y qué se le permite, sin saber de redes
- `web/src/invitado.js`: la página que abren los demás
- `web/src/web.js` y `web/instalable`: lo propio de la versión para iPhone. `WEB=1 node build.mjs` la deja en `docs/`
- `android`: la app que lo envuelve. `Servidor.kt` reparte la página y los mensajes en la red local

Usa three.js, Preact, htm y uqr (MIT / Apache 2.0), las tipografías Grenze, Grenze Gotisch y Alegreya Sans (SIL OFL 1.1) y grabaciones, fotos y escaneos de dominio público (CC0), detallados en `web/sonidos/ORIGEN.md` y `web/fondos/ORIGEN.md`.
