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

## Cada quien con su celular

El parqués se puede jugar en un solo celular o en varios que estén en la misma red WiFi, o en la zona WiFi de quien crea la partida. Ese celular muestra un código QR y los demás lo escanean: entran desde el navegador, sin instalar nada y sin internet.

- La partida vive en el celular que la creó. Los demás piden jugadas y reciben qué dibujar. Las reglas validan cada jugada y a nadie le llegan los secretos ajenos.
- Hasta 16 personas, unas con su celular y otras compartiendo el principal. Se puede entrar con la partida empezada.
- Si a alguien se le corta la señal, vuelve solo a su lugar. Mientras tanto su turno se juega en el celular principal.
- El servidor solo se abre cuando alguien toca «Cada quien con su celular». Atiende direcciones locales, pide el código de la sala y limita tamaño y ritmo de los mensajes.

## Cuidados que el código garantiza

- Los besos, el contacto, la ropa y el celular se permiten por separado.
- Cada persona entra como hombre o mujer, y los besos, el contacto y el coqueteo dirigidos a alguien solo salen entre quienes combinan. Por defecto, hombre con mujer; se cambia por persona.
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

- `web/src/datos.js`: preguntas, retos y demás textos
- `web/src/juego.js` y `parques.js`: reglas, sin interfaz
- `web/src/escena.js`, `tablero.js`, `casillas.js` y `cartas.js`: mundo 3D, tablero del parqués y dibujo de las cartas
- `web/src/app.js`: pantallas del celular que crea la partida
- `web/src/mesa.js`: pantallas del parqués, iguales en todos los celulares
- `web/src/sala.js`: quién juega desde dónde y qué se le permite, sin saber de redes
- `web/src/invitado.js`: la página que abren los demás
- `android`: la app que lo envuelve. `Servidor.kt` reparte la página y los mensajes en la red local

Usa three.js, Preact, htm y uqr (MIT / Apache 2.0) y las tipografías Grenze, Grenze Gotisch y Alegreya Sans (SIL OFL 1.1).
