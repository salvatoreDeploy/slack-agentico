import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/validation-failed.error.js';
import type { Conversation } from '../conversations/conversation.entity.js';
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
    const recorded = await this.recordInvite(conversationId, actorId, personIds);
    if (!recorded) {
      return null;
    }
    await this.publishInvite(recorded.channel, recorded.notice);
    return recorded.notice;
  }

  /**
   * Grava as participações que faltam e o Aviso com quem entrou agora, na ordem do pedido e sem os
   * repetidos, na mesma transação, e devolve o Canal com o Aviso. Um id que não é de uma Pessoa
   * recusa o Convite inteiro, sem dizer qual.
   */
  @Transactional()
  private async recordInvite(
    conversationId: string,
    actorId: string,
    personIds: string[],
  ): Promise<{ channel: Conversation; notice: InviteNoticeItem } | null> {
    const channel = await this.conversations.assertCanInvite(conversationId, actorId);
    const ids = [...new Set(personIds)];
    if ((await this.people.findByIds(ids)).length < ids.length) {
      throw new ValidationFailedError([{ field: 'person_ids', message: 'Uma ou mais Pessoas não existem.' }]);
    }
    const added = await this.conversations.addParticipants(conversationId, ids);
    const invitees = ids.filter((id) => added.has(id));
    if (invitees.length === 0) {
      return null;
    }
    return { channel, notice: await this.messages.recordInviteNotice(conversationId, actorId, invitees) };
  }

  /**
   * Publica o Convite (spec da F05, "Eventos"): o Canal a quem entrou agora, para a barra lateral, e
   * o Aviso e a contagem a todos os Participantes, inclusive os novos. Os ids dos Participantes dão
   * os destinatários e a contagem.
   */
  private publishInvite(channel: Conversation, notice: InviteNoticeItem): Promise<void> {
    const conversationId = channel.id;
    return this.events.publishAfterCommit(`O Convite para o Canal ${conversationId} não foi publicado.`, async () => {
      const participantIds = await this.conversations.listParticipantIds(conversationId);
      const inviteeIds = notice.invitees.flatMap((invitee) => (invitee ? [invitee.id] : []));
      await this.events.publish('conversation.added', { conversation: ChannelResponse.of(channel) }, inviteeIds);
      await this.events.publish(
        'history.item_added',
        { conversation_id: conversationId, item: historyItemResponse(notice) },
        participantIds,
      );
      await this.events.publish(
        'conversation.participant_count_changed',
        { conversation_id: conversationId, participant_count: participantIds.length },
        participantIds,
      );
    });
  }
}
