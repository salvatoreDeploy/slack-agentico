import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { Person } from '../people/person.entity.js';
import { PersonResponse } from '../sessions/sessions.dto.js';
import { CHANNEL_TYPES, type ChannelType, Conversation, CONVERSATION_TYPES, type ConversationType } from './conversation.entity.js';
import type { ConversationView, DirectConversationItem, Participant } from './conversations.repository.js';

/**
 * O Canal na lista da barra lateral. Todo `@ApiProperty` declara o tipo, porque o `tsx` do
 * `pnpm openapi` não emite os metadados de tipo.
 */
export class ChannelResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, example: 'geral' })
  name: string;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ type: String, enum: [...CHANNEL_TYPES] })
  type: ChannelType;

  static of(conversation: Conversation): ChannelResponse {
    return {
      id: conversation.id,
      name: conversation.name ?? '',
      description: conversation.description,
      // A lista dos Canais filtra pelos tipos de Canal: a Conversa direta não chega aqui.
      type: conversation.type as ChannelType,
    };
  }
}

/** Entrada de `POST /v1/channels`. O nome e a descrição são tratados pela API. */
export class CreateChannelDto {
  @ApiProperty({ type: String, example: 'Café & Vendas', description: 'Normalizado pela API; de 1 a 80 caracteres depois disso' })
  @IsString()
  name: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Quebras de linha viram espaço e as pontas são cortadas; vazia, fica nula; até 250 caracteres',
  })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ type: String, enum: [...CHANNEL_TYPES], default: 'public_channel' })
  @IsOptional()
  @IsIn([...CHANNEL_TYPES])
  type?: ChannelType;
}

/** Saída de `GET /v1/channels`. */
export class ChannelListResponse {
  @ApiProperty({ type: [ChannelResponse] })
  channels: ChannelResponse[];
}

/** Quem criou o Canal: a Pessoa como a API a mostra, sem o e-mail. */
export class ConversationCreatorResponse extends PickType(PersonResponse, ['id', 'name', 'username'] as const) {
  static of(person: Person): ConversationCreatorResponse {
    return { id: person.id, name: person.name, username: person.username };
  }
}

/** A outra Pessoa da Conversa direta: a Pessoa como a API a mostra, sem o e-mail. */
export class ConversationCounterpartResponse extends PickType(PersonResponse, ['id', 'name', 'username'] as const) {
  static of(person: Participant): ConversationCounterpartResponse {
    return { id: person.id, name: person.name, username: person.username };
  }
}

/** Saída de `GET /v1/conversations/:id` e de `POST /v1/direct-conversations`. */
export class ConversationResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, enum: [...CONVERSATION_TYPES] })
  type: ConversationType;

  @ApiProperty({ type: String, nullable: true, example: 'geral', description: 'Nulo na Conversa direta' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at: string;

  @ApiProperty({ type: ConversationCreatorResponse, nullable: true })
  created_by: ConversationCreatorResponse | null;

  @ApiProperty({ type: Number, example: 3, description: 'Quantas Pessoas participam da Conversa' })
  participant_count: number;

  @ApiProperty({ type: Boolean, description: 'Se é a Conversa direta da Pessoa consigo mesma' })
  is_self: boolean;

  @ApiProperty({
    type: ConversationCounterpartResponse,
    nullable: true,
    description:
      'Na Conversa direta, a outra Pessoa, ou a própria na Conversa consigo mesma; nula na Conversa encerrada e nos Canais',
  })
  counterpart: ConversationCounterpartResponse | null;

  static of({ conversation, participantCount, isSelf, counterpart }: ConversationView): ConversationResponse {
    return {
      id: conversation.id,
      type: conversation.type,
      name: conversation.name,
      description: conversation.description,
      created_at: conversation.createdAt.toISOString(),
      created_by: conversation.creator ? ConversationCreatorResponse.of(conversation.creator) : null,
      participant_count: participantCount,
      is_self: isSelf,
      counterpart: counterpart ? ConversationCounterpartResponse.of(counterpart) : null,
    };
  }
}

/** Uma Conversa direta da barra lateral: o id e a outra Pessoa. */
export class DirectConversationListItemResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: Boolean, description: 'Se é a Conversa direta da Pessoa consigo mesma' })
  is_self: boolean;

  @ApiProperty({
    type: ConversationCounterpartResponse,
    nullable: true,
    description: 'A outra Pessoa, ou a própria na Conversa consigo mesma; nula na Conversa encerrada',
  })
  counterpart: ConversationCounterpartResponse | null;

  static of({ id, isSelf, counterpart }: DirectConversationItem): DirectConversationListItemResponse {
    return {
      id,
      is_self: isSelf,
      counterpart: counterpart ? ConversationCounterpartResponse.of(counterpart) : null,
    };
  }
}

/** Saída de `GET /v1/direct-conversations`. */
export class DirectConversationListResponse {
  @ApiProperty({ type: [DirectConversationListItemResponse] })
  direct_conversations: DirectConversationListItemResponse[];
}

/** Entrada de `POST /v1/direct-conversations`. */
export class OpenDirectConversationDto {
  @ApiProperty({ type: String, format: 'uuid', description: 'A Pessoa com quem conversar; a própria abre a Conversa consigo mesma' })
  @IsUUID('all')
  person_id: string;
}

/** Um Participante da Conversa: a Pessoa como a API a mostra, sem o e-mail. */
export class ParticipantResponse extends PickType(PersonResponse, ['id', 'name', 'username'] as const) {
  static of(participant: Participant): ParticipantResponse {
    return { id: participant.id, name: participant.name, username: participant.username };
  }
}

/** Saída de `GET /v1/conversations/:id/participants`. */
export class ParticipantListResponse {
  @ApiProperty({ type: [ParticipantResponse] })
  participants: ParticipantResponse[];
}
