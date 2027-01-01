import { Transactional } from '@nestjs-cls/transactional';
import { Injectable, Logger } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/validation-failed.error.js';
import { ChannelResponse } from '../conversations/conversations.dto.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { EventsService } from '../events/events.service.js';
import { historyItemResponse } from '../messages/messages.dto.js';
import { MessagesService, type InviteNoticeItem } from '../messages/messages.service.js';
import { PeopleService } from '../people/people.service.js';

/**
 * O Convite a um Canal privado (spec da F03, "Rotas da API do chat"). Fica num módulo próprio porque
 * grava as participações pelo `conversations` e o Aviso pelo `messages`, e o `messages` já depende
 * do `conversations` (LLD, "Módulos da API do chat").
 */
@Injectable()
export class InvitesService {
  private readonly logger = new Logger(InvitesService.name);

  constructor(
    private readonly conversations: ConversationsService,
    private readonly messages: MessagesService,
    private readonly people: PeopleService,
    private readonly events: EventsService,
  ) {}

  /**
   * Convida as Pessoas para o Canal privado de que quem convida participa e, com alguém novo,
   * publica o Convite depois da transação (ADR 0027). Sem ninguém novo, não grava nem publica nada
   * e devolve `null`.
   */
  async invite(conversationId: string, actorId: string, personIds: string[]): Promise<InviteNoticeItem | null> {
    const notice = await this.recordInvite(conversationId, actorId, personIds);
    if (notice) {
      await this.publishInvite(conversationId, actorId, notice);
    }
    return notice;
  }

  /**
   * Grava as participações que faltam e o Aviso com quem entrou agora, na ordem do pedido e sem os
   * repetidos, na mesma transação. Um id que não é de uma Pessoa recusa o Convite inteiro, sem dizer
   * qual.
   */
  @Transactional()
  private async recordInvite(
    conversationId: string,
    actorId: string,
    personIds: string[],
  ): Promise<InviteNoticeItem | null> {
    await this.conversations.assertCanInvite(conversationId, actorId);
    const ids = [...new Set(personIds)];
    if ((await this.people.findByIds(ids)).length < ids.length) {
      throw new ValidationFailedError([{ field: 'person_ids', message: 'Uma ou mais Pessoas não existem.' }]);
    }
    const added = await this.conversations.addParticipants(conversationId, ids);
    const invitees = ids.filter((id) => added.has(id));
    if (invitees.length === 0) {
      return null;
    }
    return this.messages.recordInviteNotice(conversationId, actorId, invitees);
  }

  /**
   * Publica o Convite (spec da F05, "Eventos"): o Canal a quem entrou agora, para a barra lateral, e
   * o Aviso e a contagem a todos os Participantes, inclusive os novos. Os ids dos Participantes dão
   * os destinatários e a contagem. Uma falha fica no log e não muda a resposta: o Convite já está
   * gravado.
   */
  private async publishInvite(conversationId: string, actorId: string, notice: InviteNoticeItem): Promise<void> {
    try {
      const { conversation } = await this.conversations.getConversation(conversationId, actorId);
      const participantIds = await this.conversations.listParticipantIds(conversationId);
      const inviteeIds = notice.invitees.flatMap((invitee) => (invitee ? [invitee.id] : []));
      this.events.publish('conversation.added', { conversation: ChannelResponse.of(conversation) }, inviteeIds);
      this.events.publish(
        'history.item_added',
        { conversation_id: conversationId, item: historyItemResponse(notice) },
        participantIds,
      );
      this.events.publish(
        'conversation.participant_count_changed',
        { conversation_id: conversationId, participant_count: participantIds.length },
        participantIds,
      );
    } catch (error) {
      this.logger.error(
        `O Convite para o Canal ${conversationId} não foi publicado.`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
