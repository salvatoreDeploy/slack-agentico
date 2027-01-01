import { createClient } from 'redis';
import { eventStreamKey } from '../../src/events/event-streams.js';
import { testRedisUrl } from './test-redis-url.js';

/** Uma hora à frente: o identificador de uma entrada que nenhum evento de agora supera. */
const FUTURE_MS = 60 * 60_000;

/**
 * Grava no stream da Pessoa uma entrada com identificador futuro, direto no Redis dos testes: a
 * próxima gravação de evento para ela falha, porque o Redis recusa um id menor que o último do
 * stream.
 */
export async function blockEventStream(personId: string): Promise<void> {
  const client = createClient({ url: testRedisUrl() });
  await client.connect();
  try {
    await client.xAdd(eventStreamKey(personId), `${Date.now() + FUTURE_MS}-0`, { event: '{}' });
  } finally {
    client.destroy();
  }
}
