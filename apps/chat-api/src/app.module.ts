import { Module } from '@nestjs/common';
import { ErrorsModule } from './common/errors/errors.module.js';
import { LoggingModule } from './common/logging/logging.module.js';
import { ConfigModule } from './config/config.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { DatabaseModule } from './database/database.module.js';
import { EventsModule } from './events/events.module.js';
import { InvitesModule } from './invites/invites.module.js';
import { MessagesModule } from './messages/messages.module.js';
import { PeopleModule } from './people/people.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { SessionsModule } from './sessions/sessions.module.js';

@Module({
  imports: [ConfigModule, LoggingModule, DatabaseModule, ErrorsModule, PeopleModule, SessionsModule, ConversationsModule, MessagesModule, InvitesModule, EventsModule, RealtimeModule],
})
export class AppModule {}
