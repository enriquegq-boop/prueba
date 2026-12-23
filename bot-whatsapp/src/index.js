import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import {
  DisconnectReason, fetchLatestWaWebVersion, isJidNewsletter, isJidStatusBroadcast,
  jidNormalizedUser, makeWASocket, useMultiFileAuthState,
} from 'baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { aJid, crearGrupo, prepararGrupo } from './grupo.js';
import { crearManejador } from './manejador.js';

const DATOS = join(process.cwd(), 'datos');
const SESION = join(DATOS, 'sesion');
const AJUSTES = join(DATOS, 'ajustes.json');
const ENLACE = join(DATOS, 'enlace.txt');
const NOMBRE_GRUPO = 'Stickers con sonido 🔊';
const CACHE_GRUPO_MS = 5 * 60_000;

const logger = pino({ level: process.env.DEPURAR ? 'debug' : 'silent' });
let ajustes;
let fallosSeguidos = 0;

const esperar = ms => new Promise(listo => setTimeout(listo, ms));

function guardarAjustes() {
  writeFileSync(AJUSTES, JSON.stringify(ajustes, null, 2));
}

function comprobarFfmpeg() {
  try {
    for (const programa of ['ffmpeg', 'ffprobe']) execFileSync(programa, ['-version'], { stdio: 'ignore' });
  } catch {
    console.error('Falta ffmpeg. Instálalo y vuelve a empezar:\n'
      + '  Android (Termux): pkg install ffmpeg\n  Windows: winget install Gyan.FFmpeg\n  Linux: sudo apt install ffmpeg');
    process.exit(2);
  }
}

async function cargarAjustes() {
  try {
    return JSON.parse(readFileSync(AJUSTES, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const consola = createInterface({ input: process.stdin, output: process.stdout });
  const pedirNumero = async pregunta => (await consola.question(pregunta)).replace(/\D/g, '');
  console.log('\nPrimera vez: tres preguntas. Los números van con prefijo de país, por ejemplo 34600111222.\n');
  const numeroBot = await pedirNumero('1) Número de WhatsApp que hará de BOT (Enter para vincular con QR): ');
  const dueno = await pedirNumero('2) TU número, para meterte en el grupo como admin (Enter si es el mismo): ');
  const nombre = (await consola.question(`3) Nombre del grupo (Enter para "${NOMBRE_GRUPO}"): `)).trim();
  consola.close();
  return { numeroBot, dueno, nombreGrupo: nombre || NOMBRE_GRUPO, grupo: null };
}

async function pedirEnlace(sock) {
  return `https://chat.whatsapp.com/${await sock.groupInviteCode(ajustes.grupo)}`;
}

async function alConectar(sock) {
  fallosSeguidos = 0;
  console.log('\n✅ Bot conectado.');
  if (!ajustes.grupo) {
    try {
      const nuevo = await crearGrupo(sock, { nombre: ajustes.nombreGrupo, dueno: ajustes.dueno });
      ajustes.grupo = nuevo.id;
      guardarAjustes(); // antes de seguir, para no crear otro si algo se corta
      console.log(`Grupo creado: ${ajustes.nombreGrupo}`);
      await prepararGrupo(sock, nuevo, logger);
    } catch (error) {
      console.error(`No he podido crear el grupo (${error.message}).\n`
        + 'Créalo tú en WhatsApp con el número del bot dentro como admin y escribe !activar en él.');
      return;
    }
  }
  try {
    const url = await pedirEnlace(sock);
    writeFileSync(ENLACE, `${url}\n`);
    console.log(`\n👥 Enlace para invitar gente:\n   ${url}\n`);
  } catch (error) {
    console.error(`No puedo sacar el enlace del grupo (${error.message}). ¿El bot sigue dentro y es admin?\n`
      + 'Para usar otro grupo, escribe !activar en él. Para que cree uno nuevo, borra datos/ajustes.json.');
  }
  console.log('Déjame abierto: mientras esté encendido, el bot funciona. Ctrl+C para apagarlo.');
}

function alDesconectar(codigo) {
  if (codigo === DisconnectReason.connectionReplaced) {
    console.error('El bot ya está abierto en otro sitio. Cierra uno de los dos.');
    process.exit(2);
  }
  if (codigo === DisconnectReason.loggedOut) {
    console.log('La sesión se ha cerrado desde WhatsApp. Hay que vincularlo otra vez.');
    rmSync(SESION, { recursive: true, force: true });
  }
  // Tras vincular, WhatsApp siempre pide reiniciar la conexión; no es un fallo.
  const espera = codigo === DisconnectReason.restartRequired ? 0 : Math.min(60_000, 2_000 * 2 ** fallosSeguidos++);
  if (espera) console.log(`Conexión perdida (${codigo ?? 'sin red'}). Reintento en ${espera / 1000} s…`);
  esperar(espera).then(conectar).catch(terminar);
}

async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState(SESION);
  const { version } = await fetchLatestWaWebVersion();
  const grupos = new Map();

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    markOnlineOnConnect: false,
    // El bot solo mira su grupo: no hace falta bajar el historial de la cuenta.
    syncFullHistory: false,
    shouldSyncHistoryMessage: () => false,
    shouldIgnoreJid: jid => isJidStatusBroadcast(jid) || isJidNewsletter(jid),
    cachedGroupMetadata: async jid => {
      const guardado = grupos.get(jid);
      if (guardado && Date.now() - guardado.cuando < CACHE_GRUPO_MS) return guardado.datos;
      const datos = await sock.groupMetadata(jid);
      grupos.set(jid, { datos, cuando: Date.now() });
      return datos;
    },
  });

  const atender = crearManejador({
    sock,
    logger,
    grupo: () => ajustes.grupo,
    paquete: () => ajustes.nombreGrupo,
    enlace: () => pedirEnlace(sock),
    activar: async jid => {
      ajustes.grupo = jid;
      guardarAjustes();
      console.log('Ahora trabajo en el grupo donde has escrito !activar.');
    },
    esDueno: key => key.fromMe || Boolean(ajustes.dueno)
      && [key.participant, key.participantAlt].some(jid => jid && jidNormalizedUser(jid) === aJid(ajustes.dueno)),
  });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('groups.update', cambios => cambios.forEach(({ id }) => grupos.delete(id)));
  sock.ev.on('group-participants.update', ({ id }) => grupos.delete(id));
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) atender(m).catch(error => console.error('Error con un mensaje:', error.message));
  });

  let codigoPedido = false;
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && !ajustes.numeroBot) {
      console.log('\nWhatsApp del bot › Dispositivos vinculados › Vincular un dispositivo, y escanea:');
      qrcode.generate(qr, { small: true });
    } else if (qr && !codigoPedido) {
      codigoPedido = true;
      try {
        const codigo = await sock.requestPairingCode(ajustes.numeroBot);
        console.log(`\n🔑 Código: ${codigo.slice(0, 4)}-${codigo.slice(4)}\n`
          + 'WhatsApp del bot › Dispositivos vinculados › Vincular un dispositivo › Vincular con número de teléfono.');
      } catch (error) {
        console.error(`WhatsApp no da el código (${error.message}). Revisa el número: ${ajustes.numeroBot}. Si está mal, borra datos/ajustes.json.`);
      }
    }
    if (connection === 'open') await alConectar(sock);
    if (connection === 'close') alDesconectar(lastDisconnect?.error?.output?.statusCode);
  });
}

function terminar(error) {
  console.error(error);
  process.exit(1); // el lanzador lo vuelve a abrir
}

process.on('SIGINT', () => process.exit(0));

comprobarFfmpeg();
mkdirSync(DATOS, { recursive: true });
ajustes = await cargarAjustes();
guardarAjustes();
await conectar().catch(terminar);
