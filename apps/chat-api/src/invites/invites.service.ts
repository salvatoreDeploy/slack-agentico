import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/validation-failed.error.js';
import { ConversationsService } from '../conversations/conversations.service.js';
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
  ) {}

  /**
   * Convida as Pessoas para o Canal privado de que quem convida participa. Grava as participações
   * que faltam e o Aviso com quem entrou agora, na ordem do pedido e sem os repetidos, na mesma
   * transação. Sem ninguém novo, não grava nada e devolve `null`. Um id que não é de uma Pessoa
   * recusa o Convite inteiro, sem dizer qual.
   */
  @Transactional()
  async invite(conversationId: string, actorId: string, personIds: string[]): Promise<InviteNoticeItem | null> {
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
}
