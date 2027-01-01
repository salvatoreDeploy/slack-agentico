import { Module } from '@nestjs/common';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { EventsModule } from '../events/events.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { RealtimeGateway } from './realtime.gateway.js';

/** A conexão do WebSocket: handshake, salas e Aviso de digitando (LLD, "Módulos da API do chat"). */
@Module({
  imports: [SessionsModule, ConversationsModule, EventsModule],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
