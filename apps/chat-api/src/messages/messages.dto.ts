import { ApiExtraModels, ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { ConversationCreatorResponse } from '../conversations/conversations.dto.js';
import { Person } from '../people/person.entity.js';
import type { TextMessage } from './message.entity.js';
import type { HistoryItem, InviteNoticeItem } from './messages.service.js';

/**
 * Consulta de `GET /v1/conversations/:id/messages`. Todo `@ApiProperty` declara o tipo, porque o
 * `tsx` do `pnpm openapi` não emite os metadados de tipo.
 */
export class ListMessagesQuery {
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'O id da Mensagem mais antiga já recebida' })
  @IsOptional()
  @IsUUID()
  before?: string;
}

/** Entrada de `POST /v1/conversations/:id/messages`. */
export class SendMessageDto {
  @ApiProperty({ type: String, format: 'uuid', description: 'Gerado no cliente; único com o autor' })
  @IsUUID()
  client_message_id: string;

  @ApiProperty({ type: String, description: 'Texto puro; as pontas são cortadas' })
  @IsString()
  body: string;
}

/** A Mensagem como a API a mostra, com o nome atual do autor. */
export class MessageResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'uuid' })
  conversation_id: string;

  @ApiProperty({ type: String, enum: ['text'] })
  kind: 'text';

  @ApiProperty({ type: String, format: 'uuid' })
  client_message_id: string;

  @ApiProperty({ type: ConversationCreatorResponse })
  author: ConversationCreatorResponse;

  @ApiProperty({ type: String })
  body: string;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at: string;

  static of(message: TextMessage): MessageResponse {
    return {
      id: message.id,
      conversation_id: message.conversationId,
      kind: 'text',
      client_message_id: message.clientMessageId,
      author: ConversationCreatorResponse.of(message.author),
      body: message.body,
      created_at: message.createdAt.toISOString(),
    };
  }
}

/**
 * O Aviso no histórico de um Convite: quem convidou e quem passou a participar, na ordem do Convite,
 * com `null` no lugar de uma Pessoa que não existe mais (spec da F03, "Rotas da API do chat").
 */
export class InviteNoticeResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'uuid' })
  conversation_id: string;

  @ApiProperty({ type: String, enum: ['invite'] })
  kind: 'invite';

  @ApiProperty({ type: String, format: 'date-time' })
  created_at: string;

  @ApiProperty({ type: ConversationCreatorResponse, nullable: true })
  actor: ConversationCreatorResponse | null;

  @ApiProperty({
    type: 'array',
    items: { allOf: [{ $ref: getSchemaPath(ConversationCreatorResponse) }], nullable: true },
  })
  invitees: (ConversationCreatorResponse | null)[];

  static of(item: InviteNoticeItem): InviteNoticeResponse {
    return {
      id: item.notice.id,
      conversation_id: item.notice.conversationId,
      kind: 'invite',
      created_at: item.notice.createdAt.toISOString(),
      actor: personOrNull(item.actor),
      invitees: item.invitees.map(personOrNull),
    };
  }
}

function personOrNull(person: Person | null): ConversationCreatorResponse | null {
  return person ? ConversationCreatorResponse.of(person) : null;
}

/** Um item do histórico na resposta, pelo `kind`. */
export function historyItemResponse(item: HistoryItem): MessageResponse | InviteNoticeResponse {
  return item.kind === 'text' ? MessageResponse.of(item.message) : InviteNoticeResponse.of(item);
}

/** Saída de `GET /v1/conversations/:id/messages`. */
@ApiExtraModels(MessageResponse, InviteNoticeResponse, ConversationCreatorResponse)
export class MessagePageResponse {
  @ApiProperty({
    type: 'array',
    description: 'As Mensagens e os Avisos no histórico, na ordem do id, pelo `kind`',
    items: {
      oneOf: [{ $ref: getSchemaPath(MessageResponse) }, { $ref: getSchemaPath(InviteNoticeResponse) }],
      discriminator: {
        propertyName: 'kind',
        mapping: { text: getSchemaPath(MessageResponse), invite: getSchemaPath(InviteNoticeResponse) },
      },
    },
  })
  messages: (MessageResponse | InviteNoticeResponse)[];

  @ApiProperty({ type: Boolean })
  has_more: boolean;
}
