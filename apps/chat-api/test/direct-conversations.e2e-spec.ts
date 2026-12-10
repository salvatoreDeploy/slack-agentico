import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, type TestPerson } from './support/auth-routes.js';
import { insertDirectConversation } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { closeTestDatabase, queryTestDatabase } from './support/test-database.js';

interface ConversationBody {
  id: string;
  type: string;
  is_self: boolean;
  counterpart: { id: string; name: string; username: string } | null;
}

/** Quem participa da Conversa, em ordem de id. */
async function participantsOf(conversationId: string): Promise<string[]> {
  const rows = await queryTestDatabase<{ person_id: string }>(
    'SELECT person_id FROM participations WHERE conversation_id = $1 ORDER BY person_id',
    [conversationId],
  );
  return rows.map((row) => row.person_id);
}

/** Quantas Conversas diretas o par tem no banco. */
async function countDirectConversations(a: TestPerson, b: TestPerson): Promise<number> {
  const [row] = await queryTestDatabase<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM conversations WHERE direct_key = $1',
    [[a.id, b.id].sort().join(':')],
  );
  return row.count;
}

function counterpartOf(person: TestPerson) {
  return { id: person.id, name: person.name, username: person.username };
}

describe('POST /v1/direct-conversations (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  function open(token: string, personId: unknown) {
    return request(app.getHttpServer())
      .post('/v1/direct-conversations')
      .set('Cookie', sessionCookie(token))
      .send({ person_id: personId });
  }

  /** Abre a Conversa direta pela rota, no Arrange; falha sozinho se não der certo. */
  async function opened(token: string, personId: string): Promise<ConversationBody> {
    return (await open(token, personId).expect(200)).body as ConversationBody;
  }

  it('abre a Conversa direta com as duas participações', async () => {
    const ana = await createPerson(app, { name: 'Ana Souza' });
    const bruno = await createPerson(app, { name: 'Bruno Lima' });
    const token = await login(app, ana);

    const response = await open(token, bruno.id);

    const body = response.body as ConversationBody;
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      type: 'direct_conversation',
      name: null,
      description: null,
      is_self: false,
      counterpart: counterpartOf(bruno),
      participant_count: 2,
      created_by: { id: ana.id },
    });
    expect(await participantsOf(body.id)).toEqual([ana.id, bruno.id].sort());
  });

  it('abrir de novo, por qualquer uma das duas, devolve a mesma', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const first = await opened(await login(app, ana), bruno.id);
    const brunoToken = await login(app, bruno);

    const response = await open(brunoToken, ana.id);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: first.id, counterpart: counterpartOf(ana) });
    expect(await countDirectConversations(ana, bruno)).toBe(1);
  });

  it('abrir de novo pela mesma Pessoa devolve a mesma', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const token = await login(app, ana);
    const first = await opened(token, bruno.id);

    const response = await open(token, bruno.id);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: first.id });
  });

  it('dois pedidos simultâneos devolvem a mesma Conversa', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const anaToken = await login(app, ana);
    const brunoToken = await login(app, bruno);

    const [fromAna, fromBruno] = await Promise.all([open(anaToken, bruno.id), open(brunoToken, ana.id)]);

    expect([fromAna.status, fromBruno.status]).toEqual([200, 200]);
    expect((fromAna.body as ConversationBody).id).toBe((fromBruno.body as ConversationBody).id);
    expect(await countDirectConversations(ana, bruno)).toBe(1);
    expect(await participantsOf((fromAna.body as ConversationBody).id)).toEqual([ana.id, bruno.id].sort());
  });

  it('abre a Conversa consigo mesma', async () => {
    const ana = await createPerson(app);
    const token = await login(app, ana);

    const response = await open(token, ana.id);

    const body = response.body as ConversationBody;
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      type: 'direct_conversation',
      is_self: true,
      counterpart: counterpartOf(ana),
      participant_count: 1,
    });
    expect(await participantsOf(body.id)).toEqual([ana.id]);
  });

  it.each([
    ['ausente', undefined],
    ['malformado', 'nao-e-um-uuid'],
    ['de outro tipo', 42],
  ])('recusa o person_id %s com 400', async (_case, personId) => {
    const token = await login(app, await createPerson(app));

    const response = await open(token, personId);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      code: 'validation_failed',
      errors: expect.arrayContaining([expect.objectContaining({ field: 'person_id' })]),
    });
  });

  it('recusa o person_id de quem não existe com 404', async () => {
    const token = await login(app, await createPerson(app));

    const response = await open(token, randomUUID());

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'not_found', detail: 'A pessoa não existe.' });
  });
});

describe('Conversa direta por GET /v1/conversations/:id (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  it('lê a Conversa direta com a outra Pessoa', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app, { name: 'Bruno Lima' });
    const conversationId = await insertDirectConversation(ana.id, bruno.id);
    const token = await login(app, ana);

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${conversationId}`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: conversationId,
      type: 'direct_conversation',
      name: null,
      is_self: false,
      counterpart: counterpartOf(bruno),
      participant_count: 2,
    });
  });

  it.each([
    ['a Conversa', (id: string) => ({ method: 'get' as const, path: `/v1/conversations/${id}` })],
    ['o histórico', (id: string) => ({ method: 'get' as const, path: `/v1/conversations/${id}/messages` })],
    ['o envio', (id: string) => ({ method: 'post' as const, path: `/v1/conversations/${id}/messages` })],
  ])('uma terceira Pessoa recebe o 404 da Conversa inexistente em %s', async (_case, route) => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const conversationId = await insertDirectConversation(ana.id, bruno.id);
    const token = await login(app, await createPerson(app));
    const { method, path } = route(conversationId);

    const response = await request(app.getHttpServer())
      [method](path)
      .set('Cookie', sessionCookie(token))
      .send(method === 'post' ? { client_message_id: randomUUID(), body: 'Oi' } : undefined);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'not_found',
      detail: 'A conversa não existe ou você não participa dela.',
    });
    const messages = await queryTestDatabase('SELECT 1 FROM messages WHERE conversation_id = $1', [conversationId]);
    expect(messages).toEqual([]);
  });
});
