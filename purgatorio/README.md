# Purgatorio

Juego de cartas para fiestas de mayores de 18, para Android. Un mundo 3D vertical con tres mazos: Cielo, Tierra e Infierno. Cada carta lleva una pregunta por un lado y un reto por el otro. Funciona sin internet y sin permiso de red.

## Juegos

| Juego | Cómo va |
| --- | --- |
| Las cartas | Eliges mazo y la carta cae en pregunta o reto. Voltearla cuesta un trago |
| La ruleta | Doce casillas y hasta seis propias |
| La botella | Un pacto entre dos personas |
| Yo nunca | Quien sí lo hizo, bebe |
| ¿Quién es más probable? | La mesa señala, alguien paga |
| La bomba | Categorías contra una mecha de duración secreta |
| Noche completa | Todos los juegos mezclados |

Hay cuatro niveles de atrevimiento, cuatro de fuerza (incluido sin alcohol), cartas propias que se comparten por mensaje, maldiciones, mandamientos, duelos, escudos y un juicio final.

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
- `web/src/juego.js`: reglas, sin interfaz
- `web/src/escena.js` y `cartas.js`: mundo 3D y dibujo de las cartas
- `web/src/app.js`: pantallas
- `android`: la app que lo envuelve

Usa three.js, Preact y htm (MIT / Apache 2.0) y las tipografías Grenze, Grenze Gotisch y Alegreya Sans (SIL OFL 1.1).
