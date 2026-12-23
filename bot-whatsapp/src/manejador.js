import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { downloadMediaMessage, normalizeMessageContent } from 'baileys';
import { convertir, ErrorDeVideo } from './convertir.js';

const MEGAS_MAX = 60;
const COLA_MAX = 20;

export const AYUDA = [
  '🔊 *Stickers con sonido*',
  '',
  'Manda un vídeo a este grupo y te lo devuelvo como sticker con su sonido.',
  '',
  '• Se usan los primeros 10 segundos: recorta el vídeo al enviarlo si quieres otra parte.',
  '• Escribe *recortar* en el pie del vídeo para que llene todo el cuadrado.',
  '• Toca el altavoz del sticker para oírlo. Si no lo ves, actualiza WhatsApp.',
  '',
  '*!enlace* – enlace para invitar gente',
  '*!ayuda* – este mensaje',
].join('\n');

const esVerUnaVez = m =>
  Boolean(m.viewOnceMessage || m.viewOnceMessageV2 || m.viewOnceMessageV2Extension
    || m.videoMessage?.viewOnce || m.ephemeralMessage?.message && esVerUnaVez(m.ephemeralMessage.message));

/** Devuelve el vídeo que trae un mensaje, o undefined. Los de "ver una vez" se respetan. */
export function sacarVideo(message) {
  if (!message || esVerUnaVez(message)) return undefined;
  const contenido = normalizeMessageContent(message);
  if (contenido?.videoMessage) return contenido.videoMessage;
  if (contenido?.ptvMessage) return contenido.ptvMessage;
  const documento = contenido?.documentMessage;
  return documento?.mimetype?.startsWith('video/') ? documento : undefined;
}

/**
 * Crea la función que atiende cada mensaje.
 * - `grupo()` da el id del único grupo donde trabaja el bot.
 * - `activar(jid)` cambia ese grupo; solo puede pedirlo el dueño.
 */
export function crearManejador({ sock, grupo, activar, esDueno, enlace, paquete, logger, descargar = descargarVideo }) {
  let cola = Promise.resolve();
  let pendientes = 0;

  const responder = (m, text) => sock.sendMessage(m.key.remoteJid, { text }, { quoted: m });
  const reaccionar = (m, text) =>
    sock.sendMessage(m.key.remoteJid, { react: { text, key: m.key } }).catch(() => {});

  async function hacerSticker(m, video) {
    const ruta = join(tmpdir(), `sticker-${randomUUID()}.mp4`);
    try {
      await writeFile(ruta, await descargar(m, sock, logger));
      const recortar = /recorta/i.test(video.caption ?? '');
      const { sticker, sonido, acortado } = await convertir(ruta, { recortar, paquete: paquete() });
      await sock.sendMessage(
        m.key.remoteJid,
        { sticker, width: 512, height: 512, ...(sonido && { sound: sonido }) },
        { quoted: m },
      );
      await reaccionar(m, acortado ? '✂️' : '✅');
      console.log(`Sticker enviado (${Math.round(sticker.length / 1024)} KB, ${sonido ? 'con' : 'sin'} sonido)`);
    } catch (error) {
      console.error('No se pudo hacer el sticker:', error.message);
      await reaccionar(m, '❌');
      await responder(m, error instanceof ErrorDeVideo ? error.message : 'No he podido convertir ese vídeo. Prueba a mandarlo otra vez.')
        .catch(() => {});
    } finally {
      await rm(ruta, { force: true });
    }
  }

  async function atenderVideo(m, video) {
    if (Number(video.fileLength ?? 0) > MEGAS_MAX * 1024 * 1024) {
      return responder(m, `Ese vídeo pesa más de ${MEGAS_MAX} MB. Manda uno más corto.`);
    }
    if (pendientes >= COLA_MAX) {
      return responder(m, 'Hay muchos vídeos en cola. Espera un poco y mándalo otra vez.');
    }
    pendientes++;
    await reaccionar(m, '⏳');
    // De uno en uno, para no ahogar un móvil ni mandar ráfagas a WhatsApp.
    cola = cola.then(() => hacerSticker(m, video)).finally(() => pendientes--);
    return cola;
  }

  return async function atender(m) {
    const chat = m.key?.remoteJid;
    if (!chat?.endsWith('@g.us') || !m.message) return;

    const contenido = normalizeMessageContent(m.message);
    const texto = (contenido?.conversation ?? contenido?.extendedTextMessage?.text ?? '').trim().toLowerCase();

    if (texto === '!activar' && esDueno(m.key)) {
      await activar(chat);
      await sock.sendMessage(chat, { text: AYUDA });
      return;
    }
    if (chat !== grupo()) return;
    if (texto === '!ayuda') return responder(m, AYUDA);
    if (texto === '!enlace') return responder(m, await enlace());

    const video = sacarVideo(m.message);
    if (video) return atenderVideo(m, video);
  };
}

const descargarVideo = (m, sock, logger) =>
  downloadMediaMessage(m, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
