import { jidNormalizedUser } from 'baileys';
import { AYUDA } from './manejador.js';

export const aJid = numero => `${numero}@s.whatsapp.net`;

/** Crea el grupo y devuelve su id. Mete al dueño si no es el propio número del bot. */
export async function crearGrupo(sock, { nombre, dueno }) {
  const invitados = dueno && aJid(dueno) !== jidNormalizedUser(sock.user.id) ? [aJid(dueno)] : [];
  const { id } = await sock.groupCreate(nombre, invitados);
  return { id, invitados };
}

/** Descripción, admin y mensaje de bienvenida. El grupo ya sirve: si algo de esto falla, se sigue. */
export async function prepararGrupo(sock, { id, invitados }, logger) {
  const pasos = [
    async () => sock.groupUpdateDescription(id, 'Manda un vídeo y el bot te lo devuelve como sticker con sonido. Escribe !ayuda para ver más.'),
    async () => invitados.length && sock.groupParticipantsUpdate(id, invitados, 'promote'),
    async () => sock.sendMessage(id, { text: AYUDA }),
  ];
  for (const paso of pasos) await paso().catch(error => logger.warn({ error }, 'preparando el grupo'));
}
