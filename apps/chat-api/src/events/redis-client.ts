import { Logger, type Provider } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { createClient } from 'redis';
import { redisConfig } from '../config/redis.config.js';

/**
 * Cria o cliente sem a fila offline: com o Redis fora, o comando falha na hora, em vez de esperar a
 * reconexão e segurar o envio.
 */
function newRedisClient(url: string) {
  return createClient({ url, disableOfflineQueue: true });
}

/** O cliente do Redis dos eventos de reconexão. */
export type RedisClient = ReturnType<typeof newRedisClient>;

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

/**
 * O cliente do Redis dos eventos de reconexão (LLD, "Eventos por pessoa (Redis)"). A conexão sobe em
 * segundo plano, e a API sobe com o Redis fora: o cliente reconecta sozinho.
 */
export const redisClientProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [redisConfig.KEY],
  useFactory: (config: ConfigType<typeof redisConfig>): RedisClient => {
    const logger = new Logger('Redis');
    const client = newRedisClient(config.url);
    client.on('error', (error: Error) => logger.warn(`O Redis dos eventos de reconexão falhou: ${error.message}`));
    void client.connect().catch(() => undefined);
    return client;
  },
};
