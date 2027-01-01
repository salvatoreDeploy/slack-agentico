import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { Injectable } from '@nestjs/common';
import { Message, MESSAGES_AUTHOR_CLIENT_MESSAGE_UNIQUE, type TextMessage } from './message.entity.js';

@Injectable()
export class MessagesRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get messages() {
    return this.txHost.tx.getRepository(Message);
  }

  /**
   * Os `limit` itens mais recentes do histórico antes de `before`, da mais nova para o mais antigo:
   * as Mensagens com o autor e os Avisos, que não têm autor.
   */
  listNewestFirst(conversationId: string, before: string | undefined, limit: number): Promise<Message[]> {
    const query = this.messages
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.author', 'author')
      .where('message.conversation_id = :conversationId', { conversationId })
      .orderBy('message.id', 'DESC')
      .limit(limit);
    if (before) {
      query.andWhere('message.id < :before', { before });
    }
    return query.getMany();
  }

  /**
   * Grava a Mensagem e diz se gravou. A repetição do par (autor, `client_message_id`) não grava nem
   * levanta erro (`ON CONFLICT ON CONSTRAINT … DO NOTHING`), para não abortar a transação de quem
   * chama; qualquer outro conflito continua sendo erro. O TypeORM devolve as datas que o banco gera
   * na própria entidade, sem nova leitura.
   */
  async insert(message: Message): Promise<boolean> {
    const { raw } = await this.messages
      .createQueryBuilder()
      .insert()
      .values(message)
      .orUpdate([], MESSAGES_AUTHOR_CLIENT_MESSAGE_UNIQUE)
      .execute();
    return (raw as unknown[]).length > 0;
  }

  /**
   * A Mensagem já gravada pelo autor com o id gerado no cliente, sem o autor, que quem chama tem. Só
   * a Mensagem tem autor e `client_message_id`, então o item achado é sempre `text`.
   */
  async findByAuthorAndClientId(authorPersonId: string, clientMessageId: string): Promise<TextMessage> {
    return (await this.messages.findOneByOrFail({ authorPersonId, clientMessageId })) as TextMessage;
  }

  /**
   * Se a Mensagem é a única do tipo `text` da Conversa, como a transação de quem chama a vê: a
   * primeira Mensagem de uma Conversa direta (spec da F05, "Eventos").
   */
  async isOnlyTextMessage(conversationId: string, messageId: string): Promise<boolean> {
    const rows: { only: boolean }[] = await this.txHost.tx.query(
      `SELECT NOT EXISTS (
         SELECT 1 FROM messages
         WHERE conversation_id = $1 AND kind = 'text' AND id <> $2
       ) AS only`,
      [conversationId, messageId],
    );
    return rows[0].only;
  }

  /** Grava o Aviso no histórico. O TypeORM devolve as datas que o banco gera na própria entidade. */
  async insertNotice(notice: Message): Promise<void> {
    await this.messages.insert(notice);
  }
}
