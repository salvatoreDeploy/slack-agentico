import { Module } from '@nestjs/common';
import { EventsService } from './events.service.js';

/** A publicação dos eventos do tempo real (LLD, "Módulos da API do chat"). */
@Module({
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
