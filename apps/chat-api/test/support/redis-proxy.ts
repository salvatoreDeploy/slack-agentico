import { once } from 'node:events';
import { connect, createServer, type Socket } from 'node:net';

const DEFAULT_REDIS_PORT = 6379;

/** Um proxy TCP para o Redis dos testes, que o teste pode congelar. */
export interface RedisProxy {
  /** O endereço do banco dos testes pelo proxy. */
  url: string;
  /** Para de passar os comandos adiante: o Redis fica aceitando a conexão e sem responder. */
  freeze: () => void;
  /** Volta a passar os comandos, inclusive os que esperavam. */
  unfreeze: () => void;
  close: () => Promise<void>;
}

/**
 * Abre, no próprio contêiner, um proxy TCP para o Redis do endereço, para simular um Redis parado
 * com a conexão de pé, como um servidor travado ou uma conexão meio aberta.
 */
export async function startRedisProxy(redisUrl: string): Promise<RedisProxy> {
  const target = new URL(redisUrl);
  const clients = new Set<Socket>();
  let isFrozen = false;
  const server = createServer((client) => {
    clients.add(client);
    if (isFrozen) {
      client.pause();
    }
    const upstream = connect({ host: target.hostname, port: Number(target.port || DEFAULT_REDIS_PORT) });
    client.pipe(upstream);
    upstream.pipe(client);
    const close = () => {
      clients.delete(client);
      client.destroy();
      upstream.destroy();
    };
    client.on('close', close).on('error', close);
    upstream.on('close', close).on('error', close);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('O proxy do Redis não abriu uma porta TCP.');
  }
  const url = new URL(redisUrl);
  url.hostname = '127.0.0.1';
  url.port = String(address.port);
  return {
    url: url.toString(),
    freeze: () => {
      isFrozen = true;
      clients.forEach((client) => client.pause());
    },
    unfreeze: () => {
      isFrozen = false;
      clients.forEach((client) => client.resume());
    },
    close: async () => {
      clients.forEach((client) => client.destroy());
      server.close();
      await once(server, 'close');
    },
  };
}
