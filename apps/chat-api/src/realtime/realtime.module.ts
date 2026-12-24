import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { RealtimeGateway } from './realtime.gateway.js';

/** A conexão do WebSocket: handshake e salas (LLD, "Módulos da API do chat"). */
@Module({
  imports: [SessionsModule, EventsModule],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
