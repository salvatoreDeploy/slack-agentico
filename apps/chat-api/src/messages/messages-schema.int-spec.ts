import { v7 as uuidv7 } from 'uuid';
import { closeTestDatabase, queryTestDatabase } from '../../test/support/test-database.js';

/**
 * As colunas por tipo da tabela `messages` (spec da F03, "Aviso no histórico"), conferidas direto
 * no banco: o padrão do `kind` e o `CHECK` `messages_columns_by_kind`.
 */
describe('Tabela messages', () => {
  let conversationId: string;
  let personId: string;

  beforeAll(async () => {
    personId = uuidv7();
    await queryTestDatabase(
      `INSERT INTO people (id, name, username, email, password_hash) VALUES ($1, 'Pessoa', $2, $3, 'hash')`,
      [personId, `p${personId.replace(/-/g, '').slice(-12)}`, `${personId}@teste.com.br`],
    );
    conversationId = uuidv7();
    await queryTestDatabase(
      `INSERT INTO conversations (id, type, name) VALUES ($1, 'private_channel', $2)`,
      [conversationId, `esquema-${conversationId.slice(-12)}`],
    );
  });

  afterAll(async () => {
    await queryTestDatabase('DELETE FROM conversations WHERE id = $1', [conversationId]);
    await queryTestDatabase('DELETE FROM people WHERE id = $1', [personId]);
    await closeTestDatabase();
  });

  function notice(): string {
    return JSON.stringify({ actor_person_id: personId, invitee_person_ids: [uuidv7()] });
  }

  it('uma Mensagem gravada sem kind fica text', async () => {
    const id = uuidv7();
    await queryTestDatabase(
      `INSERT INTO messages (id, conversation_id, author_person_id, client_message_id, body)
       VALUES ($1, $2, $3, gen_random_uuid(), 'Oi')`,
      [id, conversationId, personId],
    );

    const rows = await queryTestDatabase<{ kind: string }>('SELECT kind FROM messages WHERE id = $1', [id]);

    expect(rows).toEqual([{ kind: 'text' }]);
  });

  it('grava o Aviso sem autor, client_message_id e corpo', async () => {
    const id = uuidv7();

    await queryTestDatabase(
      `INSERT INTO messages (id, conversation_id, kind, notice) VALUES ($1, $2, 'invite', $3)`,
      [id, conversationId, notice()],
    );

    const rows = await queryTestDatabase<{ kind: string }>('SELECT kind FROM messages WHERE id = $1', [id]);
    expect(rows).toEqual([{ kind: 'invite' }]);
  });

  it.each([
    [
      'um text sem corpo',
      `INSERT INTO messages (id, conversation_id, author_person_id, client_message_id)
       VALUES ($1, $2, $3, gen_random_uuid())`,
      false,
    ],
    [
      'um text com notice',
      `INSERT INTO messages (id, conversation_id, author_person_id, client_message_id, body, notice)
       VALUES ($1, $2, $3, gen_random_uuid(), 'Oi', $4)`,
      true,
    ],
    [
      'um invite com autor',
      `INSERT INTO messages (id, conversation_id, kind, author_person_id, notice)
       VALUES ($1, $2, 'invite', $3, $4)`,
      true,
    ],
    [
      'um invite sem notice',
      `INSERT INTO messages (id, conversation_id, kind, author_person_id)
       VALUES ($1, $2, 'invite', $3)`,
      false,
    ],
  ])('o CHECK recusa %s', async (_case, sql, withNotice) => {
    const params = [uuidv7(), conversationId, personId, ...(withNotice ? [notice()] : [])];

    const insert = queryTestDatabase(sql, params);

    await expect(insert).rejects.toMatchObject({ constraint: 'messages_columns_by_kind' });
  });
});
