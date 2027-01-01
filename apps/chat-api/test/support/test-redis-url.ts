import { createClient } from 'redis';

/** O banco do Redis das suítes e2e e de integração (LLD, "Ambiente de desenvolvimento"). */
const TEST_REDIS_DATABASE = 1;

/** O endereço do banco 1 do mesmo Redis, montado a partir da `REDIS_URL` do contêiner. */
export function testRedisUrl(): string {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error('REDIS_URL não está definida; os testes montam o banco 1 do Redis a partir dela.');
  }
  const url = new URL(redisUrl);
  url.pathname = `/${TEST_REDIS_DATABASE}`;
  return url.toString();
}

function newTestRedisClient() {
  return createClient({ url: testRedisUrl() });
}

/** Roda `use` com um cliente do banco dos testes no Redis, fechado no fim. */
export async function withTestRedis<T>(
  use: (client: ReturnType<typeof newTestRedisClient>) => Promise<T>,
): Promise<T> {
  const client = newTestRedisClient();
  await client.connect();
  try {
    return await use(client);
  } finally {
    client.destroy();
  }
}
