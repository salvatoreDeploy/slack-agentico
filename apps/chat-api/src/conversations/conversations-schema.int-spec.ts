import { v7 as uuidv7 } from 'uuid';
import { closeTestDatabase, queryTestDatabase } from '../../test/support/test-database.js';

/**
 * O par da Conversa direta na tabela `conversations` (spec da F04, "Par da Conversa direta"),
 * conferido direto no banco: o `CHECK` `conversations_direct_key_by_type` e o índice único parcial
 * `conversations_direct_key_key`.
 */
describe('Tabela conversations: o par da Conversa direta', () => {
  const created: string[] = [];

  afterAll(async () => {
    await queryTestDatabase('DELETE FROM conversations WHERE id = ANY($1::uuid[])', [created]);
    await closeTestDatabase();
  });

  /** Um par que nenhum outro teste usa. */
  function newKey(): string {
    return [uuidv7(), uuidv7()].sort().join(':');
  }

  async function insert(type: string, name: string | null, directKey: string | null): Promise<void> {
    const id = uuidv7();
    created.push(id);
    await queryTestDatabase('INSERT INTO conversations (id, type, name, direct_key) VALUES ($1, $2, $3, $4)', [
      id,
      type,
      name,
      directKey,
    ]);
  }

  it('aceita a Conversa direta com o par e sem nome', async () => {
    const key = newKey();

    await insert('direct_conversation', null, key);

    const rows = await queryTestDatabase<{ type: string }>('SELECT type FROM conversations WHERE direct_key = $1', [key]);
    expect(rows).toEqual([{ type: 'direct_conversation' }]);
  });

  it.each([
    ['a Conversa direta sem o par', () => insert('direct_conversation', null, null)],
    ['o Canal com o par', () => insert('private_channel', `esquema-${uuidv7().slice(-12)}`, newKey())],
  ])('o banco exige o direct_key só na Conversa direta: recusa %s', async (_case, write) => {
    const result = write();

    await expect(result).rejects.toThrow(/conversations_direct_key_by_type/);
  });

  it('o banco aceita uma Conversa direta por par', async () => {
    const key = newKey();
    await insert('direct_conversation', null, key);

    const result = insert('direct_conversation', null, key);

    await expect(result).rejects.toThrow(/conversations_direct_key_key/);
  });
});
