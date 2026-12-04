import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Conversation } from '../conversations/conversation.entity.js';
import { Person } from '../people/person.entity.js';

/** Nome da única do autor com o id gerado no cliente (LLD, "Concorrência e idempotência"). */
export const MESSAGES_AUTHOR_CLIENT_MESSAGE_UNIQUE = 'messages_author_client_message_key';

/** Os tipos do item do histórico: a Mensagem e o Aviso no histórico de um Convite (ADR 0026). */
export const MESSAGE_KINDS = ['text', 'invite'] as const;

export type MessageKind = (typeof MESSAGE_KINDS)[number];

/** O que o Aviso de um Convite guarda: os ids, sem chave estrangeira, na ordem do Convite. */
export interface InviteNotice {
  actor_person_id: string;
  invitee_person_ids: string[];
}

/**
 * Item do histórico: a Mensagem (`text`), o que uma Pessoa escreve numa Conversa, ou o Aviso no
 * histórico (`invite`), que ninguém escreveu (GLOSSARY.md; ADR 0026). O id é UUID v7 gerado pela
 * API ao gravar, e é a ordem do histórico e o cursor da paginação. O `CHECK` amarra as colunas de
 * cada tipo e é declarado aqui, com o texto que o Postgres guarda, para o `migration:generate` não
 * propor apagá-lo. O autor Bot, a Citação, a exclusão e a marca "dados de negócio" entram com as
 * F10, F07 e F13.
 */
@Entity({ name: 'messages' })
@Check('messages_columns_by_kind', `(((kind = 'text') AND (author_person_id IS NOT NULL) AND (client_message_id IS NOT NULL) AND (body IS NOT NULL) AND (notice IS NULL)) OR ((kind = 'invite') AND (author_person_id IS NULL) AND (client_message_id IS NULL) AND (body IS NULL) AND (notice IS NOT NULL)))`)
@Unique(MESSAGES_AUTHOR_CLIENT_MESSAGE_UNIQUE, ['authorPersonId', 'clientMessageId'])
@Index('messages_conversation_id_id_idx', ['conversationId', 'id'])
export class Message {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'messages_pkey' })
  id: string;

  @Column({ type: 'uuid' })
  conversationId: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id', foreignKeyConstraintName: 'messages_conversation_id_fkey' })
  conversation: Conversation;

  @Column({ type: 'enum', enum: [...MESSAGE_KINDS], default: 'text' })
  kind: MessageKind;

  /** Nulo no Aviso. */
  @Column({ type: 'uuid', nullable: true })
  authorPersonId: string | null;

  /** Apagar a Pessoa apaga as Mensagens dela, o que só acontece fora do produto (spec da F02). */
  @ManyToOne(() => Person, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'author_person_id', foreignKeyConstraintName: 'messages_author_person_id_fkey' })
  author: Person | null;

  /** Nulo no Aviso. */
  @Column({ type: 'uuid', nullable: true })
  clientMessageId: string | null;

  /** Nulo no Aviso. */
  @Column({ type: 'text', nullable: true })
  body: string | null;

  /** Só no Aviso. */
  @Column({ type: 'jsonb', nullable: true })
  notice: InviteNotice | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

/** A Mensagem: o item `text`, com o autor carregado e as colunas que o `CHECK` exige nele. */
export type TextMessage = Message & {
  kind: 'text';
  authorPersonId: string;
  author: Person;
  clientMessageId: string;
  body: string;
};
