# EnriqueApp

App de Android para estudiar cálculo, entrenar en casa y ordenar el día. Funciona sin internet y todos los datos se quedan en el teléfono.

## Qué hace

- **Despertador que se apaga resolviendo.** Suena sobre la pantalla de bloqueo y no tiene botón de apagar ni de posponer: hay que acertar los límites, derivadas o integrales que elijas.
- **26 clases** (8 de límites, 9 de derivadas, 9 de integrales) con gráficas que se pueden mover, ejemplos paso a paso y errores típicos.
- **Ejercicios sin repetir.** Se generan a partir de 111 plantillas y la app recuerda los que ya salieron.
- **Dinámicas:** contrarreloj, supervivencia, caza el error, empareja, laboratorio de gráficas y repaso de lo que más te cuesta.
- **Tres aros al día** (Mente, Cuerpo, Orden). Cerrar dos mantiene la racha; cerrar los tres es un día perfecto.
- **Rutina en casa de lunes a viernes**, sin equipo, con figura animada, cronómetro y voz.
- **Quehaceres** con hora, días y avisos; exámenes con cuenta regresiva; puntos, niveles, medallas y recompensas propias.
- Widget de racha, modo enfoque y copia de seguridad.

## Compilar

```bash
tools/build.sh
```

Deja el APK en `dist/`. Hace falta Java 17 o superior y Gradle 8.14.

La llave de firma (`enriqueapp.keystore` y `firma.properties`) **no está en el repositorio**. Ponla en la raíz antes de compilar una actualización: Android solo instala una versión nueva encima de la anterior si las dos llevan la misma firma.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/src/main/assets/www` | Interfaz, clases y generador de ejercicios (JavaScript, sin paso de compilación) |
| `app/src/main/java` | Alarma, recordatorios, widget y puente con Android (Kotlin) |
| `tests` | Pruebas de los ejercicios, las clases y la racha |

## Pruebas

```bash
cd tests
node math.test.mjs 60      # comprueba con cálculo numérico que cada respuesta es correcta
node lecciones.test.mjs
node state.test.mjs
```

## Componentes de terceros

Preact y htm (MIT / Apache 2.0), KaTeX (MIT), iconos Lucide (ISC), tipografías Gabarito y Atkinson Hyperlegible Next (SIL OFL 1.1).
