import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const carpeta = mkdtempSync(join(tmpdir(), 'pruebas-sticker-'));

export function crearVideo(nombre, { imagen = 'testsrc2=s=360x640:r=30', segundos = 2, sonido = true, filtro = 'null' } = {}) {
  const ruta = join(carpeta, nombre);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', imagen,
    ...(sonido ? ['-f', 'lavfi', '-i', 'sine=440'] : []),
    '-t', String(segundos), '-vf', filtro, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    ...(sonido ? ['-c:a', 'aac'] : []), ruta]);
  return ruta;
}

export function leerWebp(webp) {
  const bloques = [];
  for (let i = 12; i < webp.length;) {
    const largo = webp.readUInt32LE(i + 4);
    bloques.push({ tipo: webp.toString('latin1', i, i + 4), datos: webp.subarray(i + 8, i + 8 + largo) });
    i += 8 + largo + (largo % 2);
  }
  const buscar = tipo => bloques.find(b => b.tipo === tipo)?.datos;
  const cuadros = bloques.filter(b => b.tipo === 'ANMF').map(b => b.datos);
  const exif = buscar('EXIF');
  return {
    declarado: webp.readUInt32LE(4) + 8,
    marcas: buscar('VP8X')[0],
    ancho: buscar('VP8X').readUIntLE(4, 3) + 1,
    alto: buscar('VP8X').readUIntLE(7, 3) + 1,
    repeticiones: buscar('ANIM').readUInt16LE(4),
    cuadros: cuadros.length,
    ms: cuadros.reduce((total, c) => total + c.readUIntLE(12, 3), 0),
    exif: exif && JSON.parse(exif.subarray(exif.readUInt32LE(18), exif.readUInt32LE(18) + exif.readUInt32LE(14))),
  };
}
