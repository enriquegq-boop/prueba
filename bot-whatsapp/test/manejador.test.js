import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { generateWAMessage } from 'baileys';
import pino from 'pino';
import { crearManejador } from '../src/manejador.js';
import { crearVideo } from './ayudas.js';

const GRUPO = '111@g.us';
const ANA = '222@lid';
const video = readFileSync(crearVideo('manejador.mp4', { segundos: 1 }));

function montar({ descargar = async () => video } = {}) {
  const enviados = [];
  const estado = { grupo: GRUPO };
  const atender = crearManejador({
    sock: { sendMessage: async (jid, contenido, opciones) => { enviados.push({ jid, contenido, opciones }); } },
    grupo: () => estado.grupo,
    activar: async jid => { estado.grupo = jid; },
    esDueno: key => key.fromMe,
    enlace: async () => 'https://chat.whatsapp.com/ABC',
    paquete: () => 'Paquete',
    logger: pino({ level: 'silent' }),
    descargar,
  });
  return { atender, enviados, estado };
}

const mensaje = (message, key = {}) => ({ key: { remoteJid: GRUPO, id: 'ID1', participant: ANA, ...key }, message });
const conVideo = (extra = {}) => ({ videoMessage: { mimetype: 'video/mp4', fileLength: 1000, ...extra } });

test('un vídeo del grupo vuelve como sticker con sonido, citando el original', async () => {
  const { atender, enviados } = montar();
  const m = mensaje(conVideo());
  await atender(m);
  assert.deepEqual(enviados.map(e => e.contenido.react?.text ?? Object.keys(e.contenido)[0]), ['⏳', 'sticker', '✅']);
  const { contenido, opciones } = enviados[1];
  assert.ok(contenido.sound.length > 0);
  assert.equal(opciones.quoted, m);

  // El mensaje final, tal y como lo arma Baileys antes de cifrarlo.
  const final = await generateWAMessage(GRUPO, contenido, {
    ...opciones, userJid: '999@s.whatsapp.net', logger: pino({ level: 'silent' }),
    upload: async () => ({ mediaUrl: 'https://mmg.whatsapp.net/x', directPath: '/x' }),
  });
  const s = final.message.audioStickerMessage.message.stickerMessage;
  assert.equal(s.isAnimated, true);
  assert.equal(s.audioMessage.mimetype, 'audio/ogg; codecs=opus');
  assert.equal(s.contextInfo.stanzaId, 'ID1');
  assert.ok(contenido.sticker.includes(Buffer.from(s.audioMessage.fileSha256).toString('base64')), 'el EXIF enlaza el audio enviado');
});

test('fuera de su grupo no contesta a nadie', async () => {
  const { atender, enviados } = montar();
  await atender(mensaje(conVideo(), { remoteJid: '333@g.us' }));
  await atender(mensaje(conVideo(), { remoteJid: '222@s.whatsapp.net' }));
  await atender(mensaje({ conversation: '!ayuda' }, { remoteJid: '333@g.us' }));
  assert.equal(enviados.length, 0);
});

test('ignora los vídeos de ver una vez, también en chats temporales', async () => {
  const { atender, enviados } = montar();
  await atender(mensaje({ viewOnceMessageV2: { message: conVideo() } }));
  await atender(mensaje(conVideo({ viewOnce: true })));
  await atender(mensaje({ ephemeralMessage: { message: { viewOnceMessage: { message: conVideo() } } } }));
  assert.equal(enviados.length, 0);
});

test('acepta vídeos en chats temporales, notas de vídeo y vídeos como documento', async () => {
  const { atender, enviados } = montar();
  await atender(mensaje({ ephemeralMessage: { message: conVideo() } }));
  await atender(mensaje({ ptvMessage: conVideo().videoMessage }));
  await atender(mensaje({ documentWithCaptionMessage: { message: { documentMessage: { mimetype: 'video/mp4', fileLength: 10 } } } }));
  await atender(mensaje({ documentMessage: { mimetype: 'application/pdf' } }));
  assert.equal(enviados.filter(e => e.contenido.sticker).length, 3);
});

test('!enlace y !ayuda responden en el grupo', async () => {
  const { atender, enviados } = montar();
  await atender(mensaje({ extendedTextMessage: { text: ' !Enlace ' } }));
  await atender(mensaje({ conversation: '!ayuda' }));
  assert.equal(enviados[0].contenido.text, 'https://chat.whatsapp.com/ABC');
  assert.match(enviados[1].contenido.text, /!enlace/);
});

test('solo el dueño puede mover el bot con !activar', async () => {
  const { atender, estado } = montar();
  await atender(mensaje({ conversation: '!activar' }, { remoteJid: '333@g.us' }));
  assert.equal(estado.grupo, GRUPO);
  await atender(mensaje({ conversation: '!activar' }, { remoteJid: '333@g.us', fromMe: true }));
  assert.equal(estado.grupo, '333@g.us');
});

test('un fallo avisa, no rompe la cola y no deja temporales', async () => {
  let veces = 0;
  const { atender, enviados } = montar({ descargar: async () => (veces++ ? video : Buffer.from('esto no es un vídeo')) });
  await Promise.all([atender(mensaje(conVideo())), atender(mensaje(conVideo()))]);
  const resumen = enviados.map(e => e.contenido.react?.text ?? Object.keys(e.contenido)[0]);
  assert.deepEqual(resumen, ['⏳', '⏳', '❌', 'text', 'sticker', '✅']);
  assert.deepEqual(readdirSync(tmpdir()).filter(f => f.startsWith('sticker-')), []);
});

test('rechaza vídeos enormes sin descargarlos', async () => {
  const { atender, enviados } = montar({ descargar: () => assert.fail('no debía descargar') });
  await atender(mensaje(conVideo({ fileLength: 200 * 1024 * 1024 })));
  assert.match(enviados[0].contenido.text, /60 MB/);
});
