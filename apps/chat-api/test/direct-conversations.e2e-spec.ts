import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, type TestPerson } from './support/auth-routes.js';
import { insertChannel, insertDirectConversation } from './support/conversation-rows.js';
import { deletePerson, insertInviteNotice, insertMessages } from './support/message-rows.js';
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

describe('GET /v1/direct-conversations (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  function list(token: string) {
    return request(app.getHttpServer()).get('/v1/direct-conversations').set('Cookie', sessionCookie(token));
  }

  /** Abre a Conversa direta com uma Mensagem de quem a abriu, no Arrange. */
  async function withMessage(person: TestPerson, other: TestPerson): Promise<string> {
    const id = await insertDirectConversation(person.id, other.id);
    await insertMessages(id, person.id, 1);
    return id;
  }

  it('lista só as Conversas diretas com Mensagem, na ordem da barra lateral', async () => {
    const ana = await createPerson(app, { name: 'Ana Lista' });
    const zeca = await createPerson(app, { name: 'Zeca Lista' });
    const [marta, outraMarta] = [await createPerson(app, { name: 'Marta Lista' }), await createPerson(app, { name: 'Marta Lista' })];
    const eva = await createPerson(app, { name: 'Eva Lista' });
    const withZeca = await withMessage(ana, zeca);
    const withMarta = await withMessage(ana, marta);
    const withOutraMarta = await withMessage(outraMarta, ana);
    const withSelf = await withMessage(ana, ana);
    await insertDirectConversation(ana.id, eva.id);
    const channel = await insertChannel({ participants: [ana.id] });
    await insertMessages(channel.id, ana.id, 1);
    const martas = [
      { id: withMarta, is_self: false, counterpart: counterpartOf(marta) },
      { id: withOutraMarta, is_self: false, counterpart: counterpartOf(outraMarta) },
    ].sort((a, b) => a.counterpart.username.localeCompare(b.counterpart.username));
    const token = await login(app, ana);

    const response = await list(token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      direct_conversations: [
        { id: withSelf, is_self: true, counterpart: counterpartOf(ana) },
        ...martas,
        { id: withZeca, is_self: false, counterpart: counterpartOf(zeca) },
      ],
    });
  });

  it('a Conversa vazia, mesmo com um Aviso no histórico, não aparece para nenhuma das duas', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const conversationId = await insertDirectConversation(ana.id, bruno.id);
    await insertInviteNotice(conversationId, ana.id, [bruno.id]);
    const [anaToken, brunoToken] = [await login(app, ana), await login(app, bruno)];

    const [forAna, forBruno] = await Promise.all([list(anaToken), list(brunoToken)]);

    expect(forAna.body).toEqual({ direct_conversations: [] });
    expect(forBruno.body).toEqual({ direct_conversations: [] });
  });

  it('a primeira Mensagem mostra a Conversa direta na lista das duas Pessoas', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const conversationId = await insertDirectConversation(ana.id, bruno.id);
    const [anaToken, brunoToken] = [await login(app, ana), await login(app, bruno)];
    await request(app.getHttpServer())
      .post(`/v1/conversations/${conversationId}/messages`)
      .set('Cookie', sessionCookie(anaToken))
      .send({ client_message_id: randomUUID(), body: 'Oi' })
      .expect(201);

    const [forAna, forBruno] = await Promise.all([list(anaToken), list(brunoToken)]);

    expect(forAna.body).toEqual({
      direct_conversations: [{ id: conversationId, is_self: false, counterpart: counterpartOf(bruno) }],
    });
    expect(forBruno.body).toEqual({
      direct_conversations: [{ id: conversationId, is_self: false, counterpart: counterpartOf(ana) }],
    });
  });
});

describe('Conversa direta encerrada (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** A Conversa direta da Ana com o Bruno, com uma Mensagem de cada, e o Bruno apagado. */
  async function closedConversation(ana: TestPerson): Promise<{ conversationId: string; anaMessage: string }> {
    const bruno = await createPerson(app, { name: 'Bruno Encerrado' });
    const conversationId = await insertDirectConversation(ana.id, bruno.id);
    const [anaMessage] = await insertMessages(conversationId, ana.id, 1);
    await insertMessages(conversationId, bruno.id, 1);
    await deletePerson(bruno.id);
    return { conversationId, anaMessage };
  }

  function send(token: string, conversationId: string) {
    return request(app.getHttpServer())
      .post(`/v1/conversations/${conversationId}/messages`)
      .set('Cookie', sessionCookie(token))
      .send({ client_message_id: randomUUID(), body: 'Ainda está aí?' });
  }

  it('com a outra Pessoa apagada, a Conversa vem sem counterpart e o histórico só com as Mensagens de quem ficou', async () => {
    const ana = await createPerson(app);
    const { conversationId, anaMessage } = await closedConversation(ana);
    const token = await login(app, ana);

    const [conversation, history] = await Promise.all([
      request(app.getHttpServer()).get(`/v1/conversations/${conversationId}`).set('Cookie', sessionCookie(token)),
      request(app.getHttpServer()).get(`/v1/conversations/${conversationId}/messages`).set('Cookie', sessionCookie(token)),
    ]);

    expect(conversation.status).toBe(200);
    expect(conversation.body).toMatchObject({
      id: conversationId,
      type: 'direct_conversation',
      is_self: false,
      counterpart: null,
      participant_count: 1,
    });
    expect(history.status).toBe(200);
    expect((history.body as { messages: { id: string; author: { id: string } }[] }).messages).toEqual([
      expect.objectContaining({ id: anaMessage, author: expect.objectContaining({ id: ana.id }) }),
    ]);
  });

  it('a Conversa consigo mesma não se encerra', async () => {
    const ana = await createPerson(app);
    const conversationId = await insertDirectConversation(ana.id, ana.id);
    const token = await login(app, ana);

    const response = await send(token, conversationId);

    expect(response.status).toBe(201);
  });

  it('a encerrada vem por último na lista, sem counterpart', async () => {
    const ana = await createPerson(app, { name: 'Ana Encerrada' });
    const zeca = await createPerson(app, { name: 'Zeca Encerrada' });
    const withSelf = await insertDirectConversation(ana.id, ana.id);
    await insertMessages(withSelf, ana.id, 1);
    const withZeca = await insertDirectConversation(ana.id, zeca.id);
    await insertMessages(withZeca, ana.id, 1);
    const { conversationId: closed } = await closedConversation(ana);
    const token = await login(app, ana);

    const response = await request(app.getHttpServer()).get('/v1/direct-conversations').set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      direct_conversations: [
        { id: withSelf, is_self: true, counterpart: counterpartOf(ana) },
        { id: withZeca, is_self: false, counterpart: counterpartOf(zeca) },
        { id: closed, is_self: false, counterpart: null },
      ],
    });
  });

  it('enviar na encerrada responde 422 e não grava', async () => {
    const ana = await createPerson(app);
    const { conversationId, anaMessage } = await closedConversation(ana);
    const token = await login(app, ana);

    const response = await send(token, conversationId);

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Unprocessable Entity',
      status: 422,
      code: 'conversation_closed',
      detail: 'A conversa está encerrada: a outra pessoa não está mais no Workspace.',
    });
    const messages = await queryTestDatabase<{ id: string }>('SELECT id FROM messages WHERE conversation_id = $1', [
      conversationId,
    ]);
    expect(messages).toEqual([{ id: anaMessage }]);
  });

  it('uma terceira Pessoa recebe 404 na encerrada', async () => {
    const { conversationId } = await closedConversation(await createPerson(app));
    const token = await login(app, await createPerson(app));

    const response = await send(token, conversationId);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ code: 'not_found' });
  });
});
