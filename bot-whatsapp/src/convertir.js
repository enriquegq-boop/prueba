import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { open, readFile, rm } from 'node:fs/promises';
import { promisify } from 'node:util';

const ejecutar = promisify(execFile);

// Límites que aplica WhatsApp al recibir: 1 MiB por sticker y 10 s de animación.
export const SEGUNDOS_MAX = 10;
export const BYTES_MAX = 1_000_000;

// De más a menos calidad; se usa el primero que quepa.
const INTENTOS = [
  { fps: 15, calidad: 60, lado: 512 },
  { fps: 15, calidad: 30, lado: 512 },
  { fps: 12, calidad: 12, lado: 512 },
  { fps: 10, calidad: 5, lado: 320 },
  { fps: 8, calidad: 1, lado: 200 },
];

/** Error cuyo mensaje se puede enseñar tal cual a quien mandó el vídeo. */
export class ErrorDeVideo extends Error {}

// Los vídeos los manda cualquiera: solo se admite el contenedor MP4/MOV y se fuerza ese
// lector, para que un archivo disfrazado (p. ej. una lista HLS) no haga que ffmpeg abra
// otros ficheros o direcciones.
const entrada = ruta => ['-protocol_whitelist', 'file', '-f', 'mov', '-i', ruta];

async function esMp4(ruta) {
  const archivo = await open(ruta);
  try {
    const { buffer } = await archivo.read(Buffer.alloc(12), 0, 12, 0);
    return buffer.toString('latin1', 4, 8) === 'ftyp';
  } finally {
    await archivo.close();
  }
}

async function analizar(ruta) {
  if (!(await esMp4(ruta))) throw new ErrorDeVideo('Ese archivo no es un vídeo MP4.');
  try {
    const { stdout } = await ejecutar('ffprobe', [
      '-v', 'error', ...entrada(ruta),
      '-show_entries', 'stream=codec_type:format=duration', '-of', 'json',
    ], { timeout: 30_000 });
    const { streams, format } = JSON.parse(stdout);
    const tipos = streams.map(s => s.codec_type);
    if (!tipos.includes('video')) throw new ErrorDeVideo('Ese archivo no tiene imagen.');
    return { conSonido: tipos.includes('audio'), duracion: Number(format.duration) || 0 };
  } catch (error) {
    if (error instanceof ErrorDeVideo || error.code === 'ENOENT') throw error;
    throw new ErrorDeVideo('No he podido leer ese vídeo, puede que esté dañado.');
  }
}

const ffmpeg = argumentos =>
  ejecutar('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...argumentos], { timeout: 180_000 });

function filtro({ fps, lado }, recortar) {
  const encajar = recortar
    ? [`scale=${lado}:${lado}:force_original_aspect_ratio=increase`, `crop=${lado}:${lado}`, 'format=yuva420p']
    : [
        `scale=${lado}:${lado}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
        'format=yuva420p',
        `pad=${lado}:${lado}:-1:-1:color=0x00000000`,
      ];
  if (lado !== 512) encajar.push('scale=512:512');
  return [`fps=${fps}`, ...encajar, 'setsar=1'].join(',');
}

async function crearAnimacion(ruta, salida, recortar) {
  for (const intento of INTENTOS) {
    await ffmpeg([
      '-t', String(SEGUNDOS_MAX), ...entrada(ruta),
      '-map', '0:v:0', '-an', '-vf', filtro(intento, recortar),
      '-c:v', 'libwebp_anim', '-quality', String(intento.calidad), '-loop', '0',
      '-f', 'webp', salida,
    ]);
    const webp = await readFile(salida);
    if (webp.length <= BYTES_MAX) return webp;
  }
  throw new ErrorDeVideo('Ese vídeo tiene demasiado movimiento para caber en un sticker. Prueba con uno más corto.');
}

async function crearSonido(ruta, salida) {
  await ffmpeg([
    '-t', String(SEGUNDOS_MAX), ...entrada(ruta),
    '-map', '0:a:0', '-vn', '-map_metadata', '-1',
    '-af', 'aresample=48000:async=1:first_pts=0',
    '-ac', '1', '-c:a', 'libopus', '-b:a', '64k', '-f', 'ogg', salida,
  ]);
  return readFile(salida);
}

/** Añade el bloque EXIF donde WhatsApp guarda el nombre del paquete y el enlace al sonido. */
export function ponerDatos(webp, datos) {
  if (webp.toString('latin1', 12, 16) !== 'VP8X') throw new Error('El WebP no es animado');
  const json = Buffer.from(JSON.stringify(datos));
  // TIFF little-endian con una sola etiqueta, la 0x5741 ("WA")
  const cabecera = Buffer.from('49492a00080000000100415707000000000016000000', 'hex');
  cabecera.writeUInt32LE(json.length, 14);
  const exif = Buffer.concat([cabecera, json]);

  const cabeceraBloque = Buffer.alloc(8);
  cabeceraBloque.write('EXIF', 'latin1');
  cabeceraBloque.writeUInt32LE(exif.length, 4);
  const final = Buffer.concat([webp, cabeceraBloque, exif, Buffer.alloc(exif.length % 2)]);
  final.writeUInt32LE(final.length - 8, 4);
  final[20] |= 0x08; // el WebP declara que lleva EXIF
  return final;
}

/**
 * Convierte un vídeo en sticker animado de 512x512 y su sonido en Ogg Opus.
 * `sonido` es null si el vídeo no tiene pista de audio.
 */
export async function convertir(ruta, { recortar = false, paquete = 'Stickers con sonido' } = {}) {
  const { conSonido, duracion } = await analizar(ruta);
  const salidaWebp = `${ruta}.webp`;
  const salidaOgg = `${ruta}.ogg`;
  try {
    const [webp, sonido] = await Promise.all([
      crearAnimacion(ruta, salidaWebp, recortar),
      conSonido ? crearSonido(ruta, salidaOgg) : null,
    ]);
    const datos = { 'sticker-pack-id': 'stickers-con-sonido', 'sticker-pack-name': paquete };
    if (sonido) datos['sound-sha256'] = createHash('sha256').update(sonido).digest('base64');
    return { sticker: ponerDatos(webp, datos), sonido, acortado: duracion > SEGUNDOS_MAX + 0.5 };
  } finally {
    await Promise.all([rm(salidaWebp, { force: true }), rm(salidaOgg, { force: true })]);
  }
}
