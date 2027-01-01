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
