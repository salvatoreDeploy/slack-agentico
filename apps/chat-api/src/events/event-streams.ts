import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import type { DurableEvent } from 'chat-events';
import { RECONNECTION_RETENTION_MS } from './events-rules.js';
import { REDIS_CLIENT, type RedisClient } from './redis-client.js';

/** O campo da entrada do stream com o envelope do evento, em JSON. */
const EVENT_FIELD = 'event';

/** O stream da Pessoa nos eventos de reconexão (LLD, "Eventos por pessoa (Redis)"). */
export function eventStreamKey(personId: string): string {
  return `events:person:${personId}`;
}

/**
 * Os eventos de reconexão no Redis, um stream por Pessoa, com o identificador do evento como id da
 * entrada (LLD, "Eventos por pessoa (Redis)"). A regra do que é "perdido" fica no `EventsService`:
 * aqui ficam só a gravação e a leitura.
 */
@Injectable()
export class EventStreams implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisClient) {}

  /**
   * Grava o evento no stream de cada Pessoa, numa pipeline. Na mesma gravação, corta o que passou
   * da `retenção dos eventos de reconexão` e faz a chave vencer depois dela sem gravação nova.
   * Rejeita se uma das gravações falha.
   */
  async append(event: DurableEvent, personIds: readonly string[]): Promise<void> {
    // O `MINID` com só o milissegundo corta as entradas de antes dele.
    const threshold = Date.now() - RECONNECTION_RETENTION_MS;
    const message = { [EVENT_FIELD]: JSON.stringify(event) };
    const pipeline = this.redis.multi();
    for (const personId of personIds) {
      const key = eventStreamKey(personId);
      pipeline.xAdd(key, event.id, message, { TRIM: { strategy: 'MINID', strategyModifier: '~', threshold } });
      pipeline.pExpire(key, RECONNECTION_RETENTION_MS);
    }
    await pipeline.execAsPipeline();
  }

  /**
   * As entradas do stream da Pessoa a partir do identificador, inclusive, em ordem: a primeira é o
   * próprio identificador quando nada se perdeu.
   */
  async readFrom(personId: string, fromId: string): Promise<{ id: string; event: DurableEvent }[]> {
    const entries = (await this.redis.xRange(eventStreamKey(personId), fromId, '+')) ?? [];
    return entries.map(({ id, message }) => ({ id, event: JSON.parse(message[EVENT_FIELD]) as DurableEvent }));
  }

  onModuleDestroy(): void {
    this.redis.destroy();
  }
}
