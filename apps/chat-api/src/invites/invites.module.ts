import { Module } from '@nestjs/common';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { EventsModule } from '../events/events.module.js';
import { MessagesModule } from '../messages/messages.module.js';
import { PeopleModule } from '../people/people.module.js';
import { InvitesController } from './invites.controller.js';
import { InvitesService } from './invites.service.js';

/** O Convite a um Canal privado (LLD, "Módulos da API do chat"). */
@Module({
  imports: [ConversationsModule, MessagesModule, PeopleModule, EventsModule],
  controllers: [InvitesController],
  providers: [InvitesService],
})
export class InvitesModule {}
