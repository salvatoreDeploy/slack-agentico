import { Module } from '@nestjs/common';
import { EventStreams } from './event-streams.js';
import { EventsService } from './events.service.js';
import { redisClientProvider } from './redis-client.js';

/**
 * A publicação dos eventos do tempo real e os eventos de reconexão no Redis (LLD, "Módulos da API do
 * chat").
 */
@Module({
  providers: [EventsService, EventStreams, redisClientProvider],
  exports: [EventsService],
})
export class EventsModule {}
