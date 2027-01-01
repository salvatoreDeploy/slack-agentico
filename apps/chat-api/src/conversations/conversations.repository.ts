import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { Injectable } from '@nestjs/common';
import { Person } from '../people/person.entity.js';
import { CHANNEL_TYPES, Conversation, type ConversationType } from './conversation.entity.js';

/** A Conversa com o número de Participantes, lidos na mesma consulta. */
export interface ConversationWithCount {
  conversation: Conversation;
  participantCount: number;
}

/** Um Participante, como a lista de Participantes o mostra. */
export type Participant = Pick<Person, 'id' | 'name' | 'username'>;

/**
 * A Conversa como quem pede a vê: com o número de Participantes e, na Conversa direta, a outra
 * Pessoa (`null` quando ela foi apagada) e se é a Conversa consigo mesma.
 */
export interface ConversationView extends ConversationWithCount {
  isSelf: boolean;
  counterpart: Participant | null;
}

/** Se a Conversa aceita a Mensagem e se é direta, para o envio. */
export interface SendState {
  closed: boolean;
  isDirect: boolean;
}

/** Uma Conversa direta da barra lateral: o id e a outra Pessoa, como a leitura da Conversa as mostra. */
export interface DirectConversationItem {
  id: string;
  isSelf: boolean;
  counterpart: Participant | null;
}

/**
 * Chave do lock consultivo que serializa a gravação das participações nos Canais públicos: a
 * criação de conta e a criação de Canal o tomam, para nenhuma Pessoa ficar fora de um Canal criado
 * ao mesmo tempo que ela (spec da F02, "Conversas e participação").
 */
export const PUBLIC_CHANNEL_PARTICIPATIONS_LOCK = 2_024_0201;

@Injectable()
export class ConversationsRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get conversations() {
    return this.txHost.tx.getRepository(Conversation);
  }

  /**
   * Os Canais, públicos e privados, de que a Pessoa participa, em ordem de nome byte a byte
   * (`COLLATE "C"`): a web acha a mesma posição para o Canal que chega pelo tempo real, em qualquer
   * ambiente (LLD, "Índice das rotas").
   */
  listChannelsOf(personId: string): Promise<Conversation[]> {
    return this.conversations
      .createQueryBuilder('conversation')
      .innerJoin('participations', 'participation', 'participation.conversation_id = conversation.id')
      .where('participation.person_id = :personId', { personId })
      .andWhere('conversation.type IN (:...types)', { types: CHANNEL_TYPES })
      .orderBy('conversation.name COLLATE "C"', 'ASC')
      .getMany();
  }

  /**
   * A Conversa, com o criador e o número de Participantes, se a Pessoa participa dela; senão,
   * `null`. A contagem é uma subconsulta da mesma leitura.
   */
  async findParticipatedById(id: string, personId: string): Promise<ConversationWithCount | null> {
    const { entities, raw } = await this.conversations
      .createQueryBuilder('conversation')
      .leftJoinAndSelect('conversation.creator', 'creator')
      .innerJoin('participations', 'participation', 'participation.conversation_id = conversation.id')
      .addSelect(
        (count) =>
          count
            .select('COUNT(*)::int')
            .from('participations', 'counted')
            .where('counted.conversation_id = conversation.id'),
        'participant_count',
      )
      .where('conversation.id = :id', { id })
      .andWhere('participation.person_id = :personId', { personId })
      .getRawAndEntities<{ participant_count: number }>();
    const [conversation] = entities;
    return conversation ? { conversation, participantCount: raw[0].participant_count } : null;
  }

  /** Os Participantes da Conversa, em ordem de nome e, no empate, de @usuário. */
  listParticipants(conversationId: string): Promise<Participant[]> {
    return this.txHost.tx
      .getRepository(Person)
      .createQueryBuilder('person')
      .select(['person.id', 'person.name', 'person.username'])
      .innerJoin('participations', 'participation', 'participation.person_id = person.id')
      .where('participation.conversation_id = :conversationId', { conversationId })
      .orderBy('person.name', 'ASC')
      .addOrderBy('person.username', 'ASC')
      .getMany();
  }

  /** Os ids das Pessoas que participam da Conversa, sem ordem: os destinatários de um evento. */
  async listParticipantIds(conversationId: string): Promise<string[]> {
    const rows: { person_id: string }[] = await this.txHost.tx.query(
      'SELECT person_id FROM participations WHERE conversation_id = $1',
      [conversationId],
    );
    return rows.map((row) => row.person_id);
  }

  /** Se a Pessoa participa da Conversa, pela chave primária da participação. */
  async isParticipant(conversationId: string, personId: string): Promise<boolean> {
    const rows: unknown[] = await this.txHost.tx.query(
      'SELECT 1 FROM participations WHERE conversation_id = $1 AND person_id = $2',
      [conversationId, personId],
    );
    return rows.length > 0;
  }

  /**
   * Se a Conversa de que a Pessoa participa está encerrada e se é direta; `null` sem participação.
   * Encerrada é a Conversa direta cuja outra Pessoa do `direct_key` não existe mais. Na Conversa
   * consigo mesma, a outra Pessoa é quem pede, que existe (spec da F04, "Outra Pessoa e
   * encerramento").
   */
  async findSendState(conversationId: string, personId: string): Promise<SendState | null> {
    const rows: { closed: boolean; is_direct: boolean }[] = await this.txHost.tx.query(
      `SELECT conversation.direct_key IS NOT NULL AS is_direct,
              conversation.direct_key IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM people other
                WHERE other.id = (
                  CASE WHEN split_part(conversation.direct_key, ':', 1) = $2::text
                       THEN split_part(conversation.direct_key, ':', 2)
                       ELSE split_part(conversation.direct_key, ':', 1)
                  END
                )::uuid
              ) AS closed
       FROM conversations conversation
       JOIN participations participation
         ON participation.conversation_id = conversation.id AND participation.person_id = $2
       WHERE conversation.id = $1`,
      [conversationId, personId],
    );
    return rows[0] ? { closed: rows[0].closed, isDirect: rows[0].is_direct } : null;
  }

  /** O tipo da Conversa, se a Pessoa participa dela; senão, `null`. */
  async findParticipatedType(id: string, personId: string): Promise<ConversationType | null> {
    const rows: { type: ConversationType }[] = await this.txHost.tx.query(
      `SELECT conversation.type FROM conversations conversation
       JOIN participations participation ON participation.conversation_id = conversation.id
       WHERE conversation.id = $1 AND participation.person_id = $2`,
      [id, personId],
    );
    return rows[0]?.type ?? null;
  }

  /**
   * Grava as participações que faltam e devolve os ids das Pessoas que entraram agora. O par que já
   * existe é ignorado, e um par gravado ao mesmo tempo por outra transação espera por ela no índice
   * da chave primária e também fica de fora (LLD, "Concorrência e idempotência").
   */
  async addParticipants(conversationId: string, personIds: string[]): Promise<Set<string>> {
    const rows: { person_id: string }[] = await this.txHost.tx.query(
      `INSERT INTO participations (conversation_id, person_id)
       SELECT $1, unnest($2::uuid[])
       ON CONFLICT DO NOTHING
       RETURNING person_id`,
      [conversationId, personIds],
    );
    return new Set(rows.map((row) => row.person_id));
  }

  /** Grava a participação da Pessoa em todos os Canais públicos; o par repetido é ignorado. */
  async joinPublicChannels(personId: string): Promise<void> {
    await this.txHost.tx.query(
      `INSERT INTO participations (conversation_id, person_id)
       SELECT id, $1 FROM conversations WHERE type = 'public_channel'
       ON CONFLICT DO NOTHING`,
      [personId],
    );
  }

  /**
   * Grava o Canal; com o nome já usado, não grava e devolve `false`. O `ON CONFLICT DO NOTHING`
   * deixa a transação de pé, sem o erro da violação do índice único.
   */
  async insertChannel(conversation: Conversation): Promise<boolean> {
    const result = await this.conversations
      .createQueryBuilder()
      .insert()
      .values(conversation)
      .orIgnore()
      .returning('id')
      .execute();
    return (result.raw as unknown[]).length > 0;
  }

  /** Grava a participação de uma Pessoa na Conversa. */
  async joinPerson(conversationId: string, personId: string): Promise<void> {
    await this.txHost.tx.query('INSERT INTO participations (conversation_id, person_id) VALUES ($1, $2)', [
      conversationId,
      personId,
    ]);
  }

  /** Grava a participação de todas as Pessoas na Conversa. */
  async joinAllPeople(conversationId: string): Promise<void> {
    await this.txHost.tx.query(
      `INSERT INTO participations (conversation_id, person_id)
       SELECT $1, id FROM people
       ON CONFLICT DO NOTHING`,
      [conversationId],
    );
  }

  /**
   * Se a Pessoa existe, travando a linha dela até o fim da transação atual (`FOR KEY SHARE`), para
   * ela não ser apagada antes de as participações serem gravadas.
   */
  async lockPerson(personId: string): Promise<boolean> {
    const rows: unknown[] = await this.txHost.tx.query('SELECT 1 FROM people WHERE id = $1 FOR KEY SHARE', [
      personId,
    ]);
    return rows.length > 0;
  }

  /**
   * Grava a Conversa direta; com o par já usado, não grava e devolve `false`. Um par gravado ao mesmo
   * tempo por outra transação espera por ela no índice único e também fica de fora.
   */
  async insertDirectConversation(conversation: Conversation): Promise<boolean> {
    const rows: unknown[] = await this.txHost.tx.query(
      `INSERT INTO conversations (id, type, direct_key, created_by)
       VALUES ($1, 'direct_conversation', $2, $3)
       ON CONFLICT (direct_key) WHERE direct_key IS NOT NULL DO NOTHING
       RETURNING id`,
      [conversation.id, conversation.directKey, conversation.createdBy],
    );
    return rows.length > 0;
  }

  /** O id da Conversa direta do par, se ela existe. */
  async findIdByDirectKey(directKey: string): Promise<string | null> {
    const rows: { id: string }[] = await this.txHost.tx.query('SELECT id FROM conversations WHERE direct_key = $1', [
      directKey,
    ]);
    return rows[0]?.id ?? null;
  }

  /**
   * A outra Pessoa do par, vista por quem pede, ou a própria Pessoa na Conversa consigo mesma; `null`
   * quando o id dela não tem mais Pessoa.
   */
  async findCounterpart(directKey: string, personId: string): Promise<Participant | null> {
    const [first, second] = directKey.split(':');
    const otherId = first === personId ? second : first;
    const rows: Participant[] = await this.txHost.tx.query('SELECT id, name, username FROM people WHERE id = $1', [
      otherId,
    ]);
    return rows[0] ?? null;
  }

  /**
   * As Conversas diretas da Pessoa com ao menos uma Mensagem, a lista da barra lateral (spec da F04,
   * "Rotas da API do chat"). A outra Pessoa sai do `direct_key`, com `LEFT JOIN`: a encerrada vem
   * sem ela. A ordem: a Conversa consigo mesma, depois as outras pelo nome e o @usuário da outra
   * Pessoa, e as encerradas por último. O Aviso no histórico não conta como Mensagem.
   */
  listDirectConversationsOf(personId: string): Promise<DirectConversationItem[]> {
    return this.queryDirectConversationsOf(personId, null);
  }

  /**
   * A linha da Conversa direta na lista da barra lateral da Pessoa, como ela a vê; `null` se a
   * Pessoa não participa dela ou se ela ainda não tem Mensagem.
   */
  async findDirectConversationItem(conversationId: string, personId: string): Promise<DirectConversationItem | null> {
    const [item] = await this.queryDirectConversationsOf(personId, conversationId);
    return item ?? null;
  }

  /** A consulta da lista de Conversas diretas, de todas ou só da Conversa `conversationId`. */
  private async queryDirectConversationsOf(
    personId: string,
    conversationId: string | null,
  ): Promise<DirectConversationItem[]> {
    const rows: {
      id: string;
      is_self: boolean;
      other_id: string | null;
      other_name: string | null;
      other_username: string | null;
    }[] = await this.txHost.tx.query(
      `SELECT conversation.id,
              split_part(conversation.direct_key, ':', 1) = split_part(conversation.direct_key, ':', 2) AS is_self,
              other.id AS other_id, other.name AS other_name, other.username AS other_username
       FROM conversations conversation
       JOIN participations participation
         ON participation.conversation_id = conversation.id AND participation.person_id = $1
       LEFT JOIN people other ON other.id = (
         CASE WHEN split_part(conversation.direct_key, ':', 1) = $1::text
              THEN split_part(conversation.direct_key, ':', 2)
              ELSE split_part(conversation.direct_key, ':', 1)
         END
       )::uuid
       WHERE conversation.type = 'direct_conversation'
         AND ($2::uuid IS NULL OR conversation.id = $2)
         AND EXISTS (
           SELECT 1 FROM messages message
           WHERE message.conversation_id = conversation.id AND message.kind = 'text'
         )
       ORDER BY is_self DESC, other.name IS NULL, other.name, other.username`,
      [personId, conversationId],
    );
    return rows.map((row) => ({
      id: row.id,
      isSelf: row.is_self,
      counterpart:
        row.other_id && row.other_name !== null && row.other_username !== null
          ? { id: row.other_id, name: row.other_name, username: row.other_username }
          : null,
    }));
  }

  /** Toma o lock das participações nos Canais públicos até o fim da transação atual. */
  async lockPublicChannelParticipations(): Promise<void> {
    await this.txHost.tx.query('SELECT pg_advisory_xact_lock($1)', [PUBLIC_CHANNEL_PARTICIPATIONS_LOCK]);
  }
}
