import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { v7 as uuidv7 } from 'uuid';
import { FieldError, ValidationFailedError } from '../common/errors/validation-failed.error.js';
import { countGraphemes } from '../common/text/graphemes.js';
import {
  CHANNEL_DESCRIPTION_MAX_LENGTH,
  CHANNEL_NAME_MAX_LENGTH,
  normalizeChannelDescription,
  normalizeChannelName,
} from './channel-name.js';
import { type ChannelType, Conversation } from './conversation.entity.js';
import { ChannelNameTakenError, ConversationNotFoundError, ConversationNotPrivateError } from './conversations.errors.js';
import { ConversationsRepository, type ConversationWithCount, type Participant } from './conversations.repository.js';

@Injectable()
export class ConversationsService {
  constructor(private readonly conversations: ConversationsRepository) {}

  /** Os Canais, públicos e privados, de que a Pessoa participa, em ordem de nome. */
  listChannels(personId: string): Promise<Conversation[]> {
    return this.conversations.listChannelsOf(personId);
  }

  /**
   * Cria o Canal com o nome normalizado e a descrição tratada (spec da F02, "Nome do Canal"). A
   * entrada é conferida antes de abrir a transação, para o 400 não ocupar uma conexão.
   */
  createChannel(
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
    return this.insertChannel(personId, name, description, type);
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
   * A Conversa, com o número de Participantes, se a Pessoa participa dela. O id malformado nem
   * chega ao banco e recebe o mesmo erro da Conversa inexistente.
   */
  async getConversation(id: string, personId: string): Promise<ConversationWithCount> {
    const found = isUUID(id) ? await this.conversations.findParticipatedById(id, personId) : null;
    if (!found) {
      throw new ConversationNotFoundError();
    }
    return found;
  }

  /**
   * Os Participantes da Conversa, em ordem de nome, se a Pessoa participa dela; senão, o mesmo
   * erro da Conversa inexistente.
   */
  async listParticipants(id: string, personId: string): Promise<Participant[]> {
    await this.assertParticipant(id, personId);
    return this.conversations.listParticipants(id);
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
