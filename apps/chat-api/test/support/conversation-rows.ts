import { v7 as uuidv7 } from 'uuid';
import { queryTestDatabase, queryUnderParticipationsLock } from './test-database.js';

export interface ChannelRow {
  id: string;
  name: string;
}

/**
 * Grava um Canal direto no chat_test, com nome único, para o Arrange; público, sem `type`. Só as
 * Pessoas de `participants` participam dele; com a lista vazia, é um Canal que ninguém vê.
 */
export async function insertChannel(
  options: {
    prefix?: string;
    /** O nome exato, no lugar do prefixo com o fim do id; quem passa garante que é único. */
    name?: string;
    createdBy?: string;
    participants?: string[];
    type?: 'public_channel' | 'private_channel';
  } = {},
): Promise<ChannelRow> {
  const id = uuidv7();
  const name = options.name ?? `${options.prefix ?? 'canal'}-${id.slice(-12)}`;
  await queryTestDatabase(
    `INSERT INTO conversations (id, type, name, description, created_by)
     VALUES ($1, $2, $3, 'Canal de teste', $4)`,
    [id, options.type ?? 'public_channel', name, options.createdBy ?? null],
  );
  for (const personId of options.participants ?? []) {
    await queryTestDatabase('INSERT INTO participations (conversation_id, person_id) VALUES ($1, $2)', [
      id,
      personId,
    ]);
  }
  return { id, name };
}

/** Apaga o Canal que o teste criou; as participações e as Mensagens dele vão junto. */
export async function deleteChannel(id: string): Promise<void> {
  await queryUnderParticipationsLock('DELETE FROM conversations WHERE id = $1', [id]);
}

/**
 * Grava a Conversa direta entre as duas Pessoas direto no chat_test, com as participações, para o
 * Arrange; com a mesma Pessoa duas vezes, a Conversa consigo mesma.
 */
export async function insertDirectConversation(personId: string, otherId: string): Promise<string> {
  const id = uuidv7();
  await queryTestDatabase(
    `INSERT INTO conversations (id, type, direct_key, created_by) VALUES ($1, 'direct_conversation', $2, $3)`,
    [id, [personId, otherId].sort().join(':'), personId],
  );
  for (const participantId of new Set([personId, otherId])) {
    await queryTestDatabase('INSERT INTO participations (conversation_id, person_id) VALUES ($1, $2)', [
      id,
      participantId,
    ]);
  }
  return id;
}
