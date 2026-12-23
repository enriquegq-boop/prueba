import assert from 'node:assert/strict';
import { test } from 'node:test';
import pino from 'pino';
import { crearGrupo, prepararGrupo } from '../src/grupo.js';

function simular({ falla } = {}) {
  const llamadas = [];
  const anotar = nombre => async (...args) => {
    llamadas.push([nombre, ...args]);
    if (nombre === falla) throw new Error('forbidden');
    return { id: '1@g.us' };
  };
  const sock = { user: { id: '34600000001:5@s.whatsapp.net' } };
  for (const n of ['groupCreate', 'groupUpdateDescription', 'groupParticipantsUpdate', 'sendMessage']) sock[n] = anotar(n);
  return { sock, llamadas };
}
const logger = pino({ level: 'silent' });

test('crea el grupo, hace admin al dueño y manda las instrucciones', async () => {
  const { sock, llamadas } = simular();
  await prepararGrupo(sock, await crearGrupo(sock, { nombre: 'G', dueno: '34600000002' }), logger);
  assert.deepEqual(llamadas[0], ['groupCreate', 'G', ['34600000002@s.whatsapp.net']]);
  assert.deepEqual(llamadas[2], ['groupParticipantsUpdate', '1@g.us', ['34600000002@s.whatsapp.net'], 'promote']);
  assert.match(llamadas[3][2].text, /!enlace/);
});

test('si el dueño es el propio bot no se invita a sí mismo', async () => {
  for (const dueno of ['34600000001', '']) {
    const { sock, llamadas } = simular();
    await prepararGrupo(sock, await crearGrupo(sock, { nombre: 'G', dueno }), logger);
    assert.deepEqual(llamadas.map(l => l[0]), ['groupCreate', 'groupUpdateDescription', 'sendMessage']);
    assert.deepEqual(llamadas[0][2], []);
  }
});

test('un fallo al preparar no impide usar el grupo', async () => {
  const { sock, llamadas } = simular({ falla: 'groupUpdateDescription' });
  await prepararGrupo(sock, { id: '1@g.us', invitados: [] }, logger);
  assert.equal(llamadas.at(-1)[0], 'sendMessage');
});
