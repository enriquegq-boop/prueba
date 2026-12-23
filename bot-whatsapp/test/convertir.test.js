import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { BYTES_MAX, convertir, ErrorDeVideo } from '../src/convertir.js';
import { carpeta, crearVideo, leerWebp } from './ayudas.js';

const segundosDe = (nombre, sonido) => {
  const ruta = join(carpeta, nombre);
  writeFileSync(ruta, sonido);
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta]));
};

describe('convertir', { concurrency: 4 }, () => {
  test('un vídeo con sonido da un sticker animado enlazado a su audio', async () => {
    const { sticker, sonido, acortado } = await convertir(crearVideo('normal.mp4'), { paquete: 'Mi grupo ñ' });
    const w = leerWebp(sticker);
    assert.deepEqual([w.ancho, w.alto, w.declarado, w.repeticiones], [512, 512, sticker.length, 0]);
    assert.ok(w.cuadros > 20, `cuadros: ${w.cuadros}`);
    assert.ok(Math.abs(w.ms - 2000) < 150, `duración: ${w.ms}`);
    assert.equal(w.marcas & 0x1a, 0x1a, 'animación + EXIF + transparencia');
    assert.equal(w.exif['sticker-pack-name'], 'Mi grupo ñ');
    assert.equal(w.exif['sound-sha256'], createHash('sha256').update(sonido).digest('base64'));
    assert.equal(sonido.toString('latin1', 0, 4), 'OggS');
    assert.ok(Math.abs(segundosDe('normal.ogg.out', sonido) - 2) < 0.15);
    assert.equal(acortado, false);
  });

  test('un vídeo sin pista de audio da un sticker normal', async () => {
    const { sticker, sonido } = await convertir(crearVideo('mudo.mp4', { sonido: false }));
    assert.equal(sonido, null);
    assert.equal(leerWebp(sticker).exif['sound-sha256'], undefined);
  });

  test('uno largo se queda en 10 segundos de imagen y de sonido', async () => {
    const { sticker, sonido, acortado } = await convertir(crearVideo('largo.mp4', { segundos: 14 }));
    assert.equal(acortado, true);
    const { ms } = leerWebp(sticker);
    assert.ok(ms > 9800 && ms <= 10_000, `duración: ${ms}`);
    assert.ok(segundosDe('largo.ogg.out', sonido) <= 10.1);
  });

  test('el peor caso (ruido puro durante 10 s) también cabe', async () => {
    const ruta = crearVideo('ruido.mp4', { imagen: 'color=gray:s=480x480:r=30', segundos: 10, filtro: 'noise=alls=100:allf=t+u' });
    const { sticker } = await convertir(ruta);
    assert.ok(sticker.length <= BYTES_MAX + 1000, `${sticker.length} bytes`);
  });

  test('recortar llena el cuadrado', async () => {
    const { sticker } = await convertir(crearVideo('recorte.mp4'), { recortar: true });
    const w = leerWebp(sticker);
    assert.deepEqual([w.ancho, w.alto], [512, 512]);
  });

  test('rechaza archivos disfrazados o rotos sin dejar temporales', async () => {
    const lista = join(carpeta, 'lista.mp4');
    writeFileSync(lista, '#EXTM3U\n#EXTINF:1,\nfile:///etc/passwd\n#EXT-X-ENDLIST\n');
    const roto = join(carpeta, 'roto.mp4');
    writeFileSync(roto, Buffer.concat([Buffer.from('00000018', 'hex'), Buffer.from('ftypmp42'), Buffer.alloc(500, 7)]));
    await assert.rejects(convertir(lista), ErrorDeVideo);
    await assert.rejects(convertir(roto), ErrorDeVideo);
    assert.deepEqual(readdirSync(carpeta).filter(f => /mp4\.(webp|ogg)$/.test(f) && /lista|roto/.test(f)), []);
  });
});
