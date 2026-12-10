import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Person } from '../people/person.entity.js';

/** Os tipos de Canal (GLOSSARY.md): os que têm nome e aparecem na seção Canais. */
export const CHANNEL_TYPES = ['public_channel', 'private_channel'] as const;

export type ChannelType = (typeof CHANNEL_TYPES)[number];

/** O tipo da Conversa (GLOSSARY.md): os Canais e a Conversa direta (F04). */
export const CONVERSATION_TYPES = [...CHANNEL_TYPES, 'direct_conversation'] as const;

export type ConversationType = (typeof CONVERSATION_TYPES)[number];

/**
 * O par da Conversa direta: os dois ids de Pessoa em ordem, separados por `:`; na Conversa consigo
 * mesma, o mesmo id duas vezes (spec da F04, "Par da Conversa direta").
 */
export function directKeyOf(personId: string, otherId: string): string {
  return [personId, otherId].sort().join(':');
}

/**
 * Conversa: Canal ou Conversa direta, numa tabela só, com o tipo (ADR 0025). O nome e a descrição
 * só existem nos Canais, e o `direct_key` só na Conversa direta. Os índices únicos parciais e os
 * `CHECK` são declarados aqui, com o texto que o Postgres guarda, para o `migration:generate` não
 * propor apagá-los (specs da F02 e da F04, "Conversas e participação").
 */
@Entity({ name: 'conversations' })
@Index('conversations_channel_name_key', ['name'], { unique: true, where: '(name IS NOT NULL)' })
@Index('conversations_direct_key_key', ['directKey'], { unique: true, where: '(direct_key IS NOT NULL)' })
@Check(
  'conversations_name_by_type',
  `(((type)::text = ANY (ARRAY['public_channel'::text, 'private_channel'::text])) = (name IS NOT NULL))`,
)
@Check('conversations_direct_key_by_type', `(((type)::text = 'direct_conversation'::text) = (direct_key IS NOT NULL))`)
export class Conversation {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'conversations_pkey' })
  id: string;

  @Column({ type: 'enum', enum: [...CONVERSATION_TYPES] })
  type: ConversationType;

  @Column({ type: 'text', nullable: true })
  name: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** O par da Conversa direta (`directKeyOf`), sem chave estrangeira; nulo nos Canais. */
  @Column({ type: 'text', nullable: true })
  directKey: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @ManyToOne(() => Person, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by', foreignKeyConstraintName: 'conversations_created_by_fkey' })
  creator: Person | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
