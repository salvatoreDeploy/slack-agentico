import { Transactional } from '@nestjs-cls/transactional';
import { Injectable, Logger } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { v7 as uuidv7 } from 'uuid';
import { FieldError, ValidationFailedError } from '../common/errors/validation-failed.error.js';
import { EventsService } from '../events/events.service.js';
import { countGraphemes } from '../common/text/graphemes.js';
import {
  CHANNEL_DESCRIPTION_MAX_LENGTH,
  CHANNEL_NAME_MAX_LENGTH,
  normalizeChannelDescription,
  normalizeChannelName,
} from './channel-name.js';
import { type ChannelType, Conversation, directKeyOf } from './conversation.entity.js';
import {
  ChannelNameTakenError,
  ConversationClosedError,
  ConversationNotFoundError,
  ConversationNotPrivateError,
  PersonNotFoundError,
} from './conversations.errors.js';
import { ChannelResponse } from './conversations.dto.js';
import {
  ConversationsRepository,
  type ConversationView,
  type ConversationWithCount,
  type DirectConversationItem,
  type Participant,
} from './conversations.repository.js';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    private readonly conversations: ConversationsRepository,
    private readonly events: EventsService,
  ) {}

  /** Os Canais, públicos e privados, de que a Pessoa participa, em ordem de nome. */
  listChannels(personId: string): Promise<Conversation[]> {
    return this.conversations.listChannelsOf(personId);
  }

  /** As Conversas diretas da barra lateral: só as com Mensagem, na ordem da lista (spec da F04). */
  listDirectConversations(personId: string): Promise<DirectConversationItem[]> {
    return this.conversations.listDirectConversationsOf(personId);
  }

  /**
   * Cria o Canal com o nome normalizado e a descrição tratada (spec da F02, "Nome do Canal"). A
   * entrada é conferida antes de abrir a transação, para o 400 não ocupar uma conexão.
   */
  async createChannel(
    personId: string,
    rawName: string,
    rawDescription?: string | null,
    type: ChannelType = 'public_channel',
  ): Promise<Conversation> {
    const name = normalizeChannelName(rawName);
    const description = normalizeChannelDescription(rawDescription ?? '');
    const errors: FieldError[] = [];
    if (name.length === 0 || name.length > CHANNEL_NAME_MAX_LENGTH) {
      errors.push({
        field: 'name',
        message: `O nome tem de 1 a ${CHANNEL_NAME_MAX_LENGTH} letras ou números, depois da normalização.`,
      });
    }
    if (description !== null && countGraphemes(description) > CHANNEL_DESCRIPTION_MAX_LENGTH) {
      errors.push({
        field: 'description',
        message: `A descrição tem até ${CHANNEL_DESCRIPTION_MAX_LENGTH} caracteres.`,
      });
    }
    if (errors.length > 0) {
      throw new ValidationFailedError(errors);
    }
    const channel = await this.insertChannel(personId, name, description, type);
    await this.publishChannelAdded(channel);
    return channel;
  }

  /**
   * Publica o Canal criado a quem passa a vê-lo na barra lateral, os Participantes dele: no público,
   * todas as Pessoas, que entram pela participação automática; no privado, quem criou. Roda depois
   * da transação (ADR 0027), e uma falha fica no log sem mudar a resposta: o Canal já está gravado.
   */
  private async publishChannelAdded(channel: Conversation): Promise<void> {
    try {
      const personIds = await this.conversations.listParticipantIds(channel.id);
      this.events.publish('conversation.added', { conversation: ChannelResponse.of(channel) }, personIds);
    } catch (error) {
      this.logger.error(
        `O conversation.added do Canal ${channel.id} não foi publicado.`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Grava o Canal e as participações. O Canal público ganha a de todas as Pessoas, sob o lock das
   * participações, para uma conta criada ao mesmo tempo não ficar fora dele (spec da F02,
   * "Conversas e participação"). O privado ganha só a de quem cria, sem o lock, porque uma conta
   * nova não entra nele (spec da F03). O nome já usado é conferido pelo índice único, e não por uma
   * leitura antes, para duas criações simultâneas não passarem as duas.
   */
  @Transactional()
  private async insertChannel(
    personId: string,
    name: string,
    description: string | null,
    type: ChannelType,
  ): Promise<Conversation> {
    const isPublic = type === 'public_channel';
    if (isPublic) {
      await this.conversations.lockPublicChannelParticipations();
    }
    const channel = new Conversation();
    channel.id = uuidv7();
    channel.type = type;
    channel.name = name;
    channel.description = description;
    channel.createdBy = personId;
    if (!(await this.conversations.insertChannel(channel))) {
      throw new ChannelNameTakenError();
    }
    if (isPublic) {
      await this.conversations.joinAllPeople(channel.id);
    } else {
      await this.conversations.joinPerson(channel.id, personId);
    }
    return channel;
  }

  /**
   * A Conversa, com o número de Participantes, se a Pessoa participa dela; na Conversa direta, com a
   * outra Pessoa, achada pelo par. O id malformado nem chega ao banco e recebe o mesmo erro da
   * Conversa inexistente.
   */
  async getConversation(id: string, personId: string): Promise<ConversationView> {
    const found = isUUID(id) ? await this.conversations.findParticipatedById(id, personId) : null;
    if (!found) {
      throw new ConversationNotFoundError();
    }
    return this.viewOf(found, personId);
  }

  /**
   * Abre a Conversa direta da Pessoa com a outra: a que já existe ou uma nova, com as participações
   * das duas, ou só a dela na Conversa consigo mesma (spec da F04, "Abrir"). A outra Pessoa é
   * travada até o fim da transação, para não ser apagada antes das participações. O par repetido é
   * recusado pelo índice único, e não por uma leitura antes: dois pedidos simultâneos recebem a
   * mesma Conversa.
   */
  @Transactional()
  async openDirectConversation(personId: string, otherId: string): Promise<ConversationView> {
    if (!(await this.conversations.lockPerson(otherId))) {
      throw new PersonNotFoundError();
    }
    const conversation = new Conversation();
    conversation.id = uuidv7();
    conversation.directKey = directKeyOf(personId, otherId);
    conversation.createdBy = personId;
    const id = (await this.conversations.insertDirectConversation(conversation))
      ? conversation.id
      : await this.conversations.findIdByDirectKey(conversation.directKey);
    if (!id) {
      // O par existe, já que o insert o recusou, e uma Conversa direta não é apagada pelo produto.
      throw new Error('A Conversa direta do par sumiu entre a gravação e a leitura.');
    }
    await this.conversations.addParticipants(id, [...new Set([personId, otherId])]);
    return this.getConversation(id, personId);
  }

  /** A Conversa como quem pede a vê: nos Canais, sem a outra Pessoa. */
  private async viewOf(found: ConversationWithCount, personId: string): Promise<ConversationView> {
    const { directKey } = found.conversation;
    if (directKey === null) {
      return { ...found, isSelf: false, counterpart: null };
    }
    const [first, second] = directKey.split(':');
    return {
      ...found,
      isSelf: first === second,
      counterpart: await this.conversations.findCounterpart(directKey, personId),
    };
  }

  /**
   * Os Participantes da Conversa, em ordem de nome, se a Pessoa participa dela; senão, o mesmo
   * erro da Conversa inexistente.
   */
  async listParticipants(id: string, personId: string): Promise<Participant[]> {
    await this.assertParticipant(id, personId);
    return this.conversations.listParticipants(id);
  }

  /** Os ids dos Participantes da Conversa, para quem publica um evento a eles; sem conferir acesso. */
  listParticipantIds(id: string): Promise<string[]> {
    return this.conversations.listParticipantIds(id);
  }

  /**
   * Confere que a Pessoa participa da Conversa, sem carregá-la, para quem só precisa do acesso,
   * como as Mensagens. O id malformado e a Conversa inexistente recebem o mesmo erro.
   */
  async assertParticipant(id: string, personId: string): Promise<void> {
    if (!isUUID(id) || !(await this.conversations.isParticipant(id, personId))) {
      throw new ConversationNotFoundError();
    }
  }

  /**
   * Confere que a Pessoa pode enviar Mensagem na Conversa: ela participa (senão, o mesmo erro da
   * Conversa inexistente, antes de revelar o encerramento) e a Conversa não está encerrada. Devolve
   * se a Conversa é direta, para o envio saber se confere a primeira Mensagem.
   */
  async assertCanSend(id: string, personId: string): Promise<{ isDirect: boolean }> {
    const state = isUUID(id) ? await this.conversations.findSendState(id, personId) : null;
    if (!state) {
      throw new ConversationNotFoundError();
    }
    if (state.closed) {
      throw new ConversationClosedError();
    }
    return { isDirect: state.isDirect };
  }

  /**
   * A Conversa direta como a Pessoa a vê na lista da barra lateral, para quem a publica a ela;
   * `null` se ela não participa ou se a Conversa ainda não tem Mensagem. Não confere acesso.
   */
  findDirectConversationItem(id: string, personId: string): Promise<DirectConversationItem | null> {
    return this.conversations.findDirectConversationItem(id, personId);
  }

  /**
   * Confere que a Pessoa pode convidar para a Conversa: ela participa (senão, o mesmo erro da
   * Conversa inexistente, antes de revelar o tipo) e a Conversa é um Canal privado.
   */
  async assertCanInvite(id: string, personId: string): Promise<void> {
    const type = isUUID(id) ? await this.conversations.findParticipatedType(id, personId) : null;
    if (!type) {
      throw new ConversationNotFoundError();
    }
    if (type !== 'private_channel') {
      throw new ConversationNotPrivateError();
    }
  }

  /**
   * Grava as participações que faltam no Canal e devolve as Pessoas que entraram agora. Quem chama
   * abre a transação e já conferiu o Canal e as Pessoas.
   */
  addParticipants(id: string, personIds: string[]): Promise<Set<string>> {
    return this.conversations.addParticipants(id, personIds);
  }

  /**
   * Toma o lock das participações nos Canais públicos até o fim da transação de quem chama: a
   * criação de conta e a de Canal o tomam antes de gravar, para nenhuma Pessoa ficar fora de um
   * Canal criado ao mesmo tempo que ela.
   */
  lockPublicChannelParticipations(): Promise<void> {
    return this.conversations.lockPublicChannelParticipations();
  }

  /**
   * Grava a participação de uma Pessoa nova em todos os Canais públicos. Quem chama abre a
   * transação, a mesma que grava a Pessoa, e já tomou o lock das participações.
   */
  joinPublicChannels(personId: string): Promise<void> {
    return this.conversations.joinPublicChannels(personId);
  }
}
