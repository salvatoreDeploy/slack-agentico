import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';
import { ValidationFailedError } from '../common/errors/validation-failed.error.js';
import { DirectConversationListItemResponse } from '../conversations/conversations.dto.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { countGraphemes } from '../common/text/graphemes.js';
import { EventsService } from '../events/events.service.js';
import { PeopleService } from '../people/people.service.js';
import { Person } from '../people/person.entity.js';
import { ClientMessageIdConflictError } from './messages.errors.js';
import { historyItemResponse } from './messages.dto.js';
import { InviteNotice, Message, type TextMessage } from './message.entity.js';
import { MessagesRepository } from './messages.repository.js';

/** `tamanho da página do histórico` (LLD, "Valores e configuração"). */
export const HISTORY_PAGE_SIZE = 50;

/** `tamanho da Mensagem`, em grafemas, depois do corte das pontas (LLD, "Valores e configuração"). */
export const MESSAGE_MAX_LENGTH = 4000;

/** O resultado do envio: a Mensagem e se ela foi gravada agora ou já existia. */
export interface SentMessage {
  message: TextMessage;
  created: boolean;
}

/**
 * O Aviso de um Convite, com as Pessoas lidas agora: `null` no lugar de uma que não existe mais
 * (spec da F03, "Aviso no histórico").
 */
export interface InviteNoticeItem {
  kind: 'invite';
  notice: Message;
  actor: Person | null;
  invitees: (Person | null)[];
}

/** Um item do histórico: a Mensagem ou o Aviso. */
export type HistoryItem = { kind: 'text'; message: TextMessage } | InviteNoticeItem;

export interface MessagePage {
  items: HistoryItem[];
  hasMore: boolean;
}

@Injectable()
export class MessagesService {
  constructor(
    private readonly messages: MessagesRepository,
    private readonly conversations: ConversationsService,
    private readonly people: PeopleService,
    private readonly events: EventsService,
  ) {}

  /**
   * A página do histórico antes de `before`, em ordem crescente, se a Pessoa participa da Conversa
   * (LLD, "Interfaces"). Busca uma a mais para saber se há mais páginas.
   */
  async listMessages(conversationId: string, personId: string, before?: string): Promise<MessagePage> {
    await this.conversations.assertParticipant(conversationId, personId);
    const newestFirst = await this.messages.listNewestFirst(conversationId, before, HISTORY_PAGE_SIZE + 1);
    const hasMore = newestFirst.length > HISTORY_PAGE_SIZE;
    const page = newestFirst.slice(0, HISTORY_PAGE_SIZE).reverse();
    const people = await this.peopleOf(page.flatMap((item) => (item.notice ? noticePersonIds(item.notice) : [])));
    const items = page.map((item): HistoryItem =>
      item.kind === 'invite' && item.notice
        ? inviteItem(item, item.notice, people)
        : { kind: 'text', message: item as TextMessage },
    );
    return { items, hasMore };
  }

  /**
   * Grava o Aviso do Convite, com quem convidou e quem entrou agora, na ordem do Convite. Quem chama
   * abre a transação, a mesma que grava as participações.
   */
  async recordInviteNotice(conversationId: string, actorId: string, inviteeIds: string[]): Promise<InviteNoticeItem> {
    const notice = new Message();
    notice.id = uuidv7();
    notice.conversationId = conversationId;
    notice.kind = 'invite';
    notice.authorPersonId = null;
    notice.clientMessageId = null;
    notice.body = null;
    notice.notice = { actor_person_id: actorId, invitee_person_ids: inviteeIds };
    await this.messages.insertNotice(notice);
    return inviteItem(notice, notice.notice, await this.peopleOf(noticePersonIds(notice.notice)));
  }

  /**
   * Grava a Mensagem na Conversa direta e confere, na mesma transação, se ela é a primeira do tipo
   * `text` (spec da F05, "Eventos"). Cada transação enxerga ao menos a própria Mensagem: duas
   * primeiras simultâneas podem publicar duas vezes, e nenhuma fica sem. A repetição do
   * `client_message_id` não grava nem confere nada.
   */
  @Transactional()
  private async recordDirectMessage(message: TextMessage): Promise<{ created: boolean; isFirstDirect: boolean }> {
    if (!(await this.messages.insert(message))) {
      return { created: false, isFirstDirect: false };
    }
    return { created: true, isFirstDirect: await this.messages.isOnlyTextMessage(message.conversationId, message.id) };
  }

  /**
   * Publica a Mensagem gravada aos Participantes da Conversa, na forma da resposta REST, depois da
   * transação do envio (ADR 0027); a repetição do envio não publica de novo. Na primeira Mensagem da
   * Conversa direta, publica também a Conversa a cada Participante, que a vê pela primeira vez na
   * barra lateral: o `counterpart` e o `is_self` mudam conforme quem recebe, então cada um recebe um
   * evento próprio, na forma do item de `GET /v1/direct-conversations`.
   */
  private publishMessage(message: TextMessage, isFirstDirect: boolean): Promise<void> {
    const { conversationId } = message;
    return this.events.publishAfterCommit(`A Mensagem ${message.id} não foi publicada.`, async () => {
      const personIds = await this.conversations.listParticipantIds(conversationId);
      const item = historyItemResponse({ kind: 'text', message });
      await this.events.publish('history.item_added', { conversation_id: conversationId, item }, personIds);
      if (!isFirstDirect) {
        return;
      }
      const items = await Promise.all(
        personIds.map((personId) => this.conversations.findDirectConversationItem(conversationId, personId)),
      );
      await Promise.all(
        items.flatMap((direct, index) =>
          direct
            ? [
                this.events.publish(
                  'conversation.added',
                  { conversation: DirectConversationListItemResponse.of(direct) },
                  [personIds[index]],
                ),
              ]
            : [],
        ),
      );
    });
  }

  /** As Pessoas dos ids, numa leitura só, pelo id. */
  private async peopleOf(ids: string[]): Promise<Map<string, Person>> {
    const people = await this.people.findByIds([...new Set(ids)]);
    return new Map(people.map((person) => [person.id, person]));
  }

  /**
   * Grava a Mensagem da Pessoa na Conversa de que ela participa, com as pontas cortadas. Recusa o
   * corpo vazio depois do corte e o acima do `tamanho da Mensagem` em grafemas, e a Conversa direta
   * encerrada, também na repetição (spec da F04). O autor é a Pessoa
   * da Sessão, que vem de quem chama, para a resposta não reler a Mensagem. A repetição do
   * `client_message_id` pelo mesmo autor devolve a Mensagem já gravada, sem gravar outra (LLD,
   * "Concorrência e idempotência"); em outra Conversa, é recusada.
   */
  async sendMessage(
    conversationId: string,
    author: Person,
    clientMessageId: string,
    rawBody: string,
  ): Promise<SentMessage> {
    const body = rawBody.trim();
    const length = countGraphemes(body);
    if (length === 0 || length > MESSAGE_MAX_LENGTH) {
      throw new ValidationFailedError([
        { field: 'body', message: `A Mensagem tem de 1 a ${MESSAGE_MAX_LENGTH} caracteres.` },
      ]);
    }
    const { isDirect } = await this.conversations.assertCanSend(conversationId, author.id);
    const message = new Message() as TextMessage;
    message.id = uuidv7();
    message.conversationId = conversationId;
    message.authorPersonId = author.id;
    message.author = author;
    message.clientMessageId = clientMessageId;
    message.body = body;
    // Só a Conversa direta precisa da transação, para a conferência da primeira Mensagem.
    const recorded = isDirect
      ? await this.recordDirectMessage(message)
      : { created: await this.messages.insert(message), isFirstDirect: false };
    if (recorded.created) {
      await this.publishMessage(message, recorded.isFirstDirect);
      return { message, created: true };
    }
    const existing = await this.messages.findByAuthorAndClientId(author.id, clientMessageId);
    if (existing.conversationId !== conversationId) {
      throw new ClientMessageIdConflictError();
    }
    existing.author = author;
    return { message: existing, created: false };
  }
}

function noticePersonIds(notice: InviteNotice): string[] {
  return [notice.actor_person_id, ...notice.invitee_person_ids];
}

function inviteItem(message: Message, notice: InviteNotice, people: Map<string, Person>): InviteNoticeItem {
  return {
    kind: 'invite',
    notice: message,
    actor: people.get(notice.actor_person_id) ?? null,
    invitees: notice.invitee_person_ids.map((id) => people.get(id) ?? null),
  };
}
