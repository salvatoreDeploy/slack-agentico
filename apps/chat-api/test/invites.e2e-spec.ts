import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, TestPerson } from './support/auth-routes.js';
import { insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { insertMessages } from './support/message-rows.js';
import { closeTestDatabase, queryTestDatabase } from './support/test-database.js';

function summary(person: TestPerson) {
  return { id: person.id, name: person.name, username: person.username };
}

describe('POST /v1/conversations/:id/participants (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** Uma Pessoa com Sessão num Canal privado de que só ela participa. */
  async function inPrivateChannel(): Promise<{ person: TestPerson; token: string; channelId: string }> {
    const person = await createPerson(app, { name: 'Ana Convida' });
    const token = await login(app, person);
    const channel = await insertChannel({ type: 'private_channel', participants: [person.id] });
    return { person, token, channelId: channel.id };
  }

  function invite(token: string, channelId: string, personIds: unknown) {
    return request(app.getHttpServer())
      .post(`/v1/conversations/${channelId}/participants`)
      .set('Cookie', sessionCookie(token))
      .send({ person_ids: personIds });
  }

  async function participantsOf(channelId: string): Promise<string[]> {
    const rows = await queryTestDatabase<{ person_id: string }>(
      'SELECT person_id FROM participations WHERE conversation_id = $1 ORDER BY person_id',
      [channelId],
    );
    return rows.map((row) => row.person_id);
  }

  async function noticesOf(channelId: string): Promise<{ notice: { invitee_person_ids: string[] } }[]> {
    return queryTestDatabase(`SELECT notice FROM messages WHERE conversation_id = $1 AND kind = 'invite'`, [
      channelId,
    ]);
  }

  it('responde 201 com o Aviso, e as Pessoas convidadas passam a participar', async () => {
    const { person, token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app, { name: 'Bruno' });
    const carla = await createPerson(app, { name: 'Carla' });

    const response = await invite(token, channelId, [carla.id, bruno.id]);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: {
        id: expect.any(String),
        conversation_id: channelId,
        kind: 'invite',
        created_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        actor: summary(person),
        invitees: [summary(carla), summary(bruno)],
      },
    });
    expect(await participantsOf(channelId)).toEqual([person.id, bruno.id, carla.id].sort());
  });

  it('ignora quem já participa, e o Aviso lista só quem entrou agora', async () => {
    const { person, token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app);
    const davi = await createPerson(app);
    await invite(token, channelId, [bruno.id]).expect(201);

    const response = await invite(token, channelId, [bruno.id, person.id, davi.id, davi.id]);

    expect(response.status).toBe(201);
    expect((response.body as { message: { invitees: unknown[] } }).message.invitees).toEqual([summary(davi)]);
  });

  it('com todos já participando, responde 200 com null, sem Aviso novo', async () => {
    const { person, token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app);
    await invite(token, channelId, [bruno.id]).expect(201);

    const response = await invite(token, channelId, [bruno.id, person.id]);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: null });
    expect(await noticesOf(channelId)).toHaveLength(1);
  });

  it('um id que não é de Pessoa responde 400 sem gravar nada', async () => {
    const { person, token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app);

    const response = await invite(token, channelId, [bruno.id, randomUUID()]);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      code: 'validation_failed',
      errors: [{ field: 'person_ids', message: 'Uma ou mais Pessoas não existem.' }],
    });
    expect(await participantsOf(channelId)).toEqual([person.id]);
    expect(await noticesOf(channelId)).toEqual([]);
  });

  it.each([
    ['uma lista vazia', () => []],
    ['51 ids', () => Array.from({ length: 51 }, () => randomUUID())],
    ['um id malformado', () => ['nao-e-um-uuid']],
    ['um valor que não é lista', () => 'nao-e-lista'],
  ])('%s em person_ids responde 400', async (_case, personIds) => {
    const { token, channelId } = await inPrivateChannel();

    const response = await invite(token, channelId, personIds());

    expect(response.status).toBe(400);
    const body = response.body as { code: string; errors: { field: string }[] };
    expect(body.code).toBe('validation_failed');
    expect(new Set(body.errors.map((error) => error.field))).toEqual(new Set(['person_ids']));
  });

  it('num Canal público responde 422', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);
    const channel = await insertChannel({ participants: [person.id] });
    const bruno = await createPerson(app);

    const response = await invite(token, channel.id, [bruno.id]);

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Unprocessable Entity',
      status: 422,
      code: 'conversation_not_private',
      detail: 'Só é possível convidar para um canal privado.',
    });
  });

  it.each([
    ['id malformado', () => Promise.resolve('nao-e-um-uuid')],
    ['Conversa inexistente', () => Promise.resolve(randomUUID())],
    ['Canal privado sem participação', async () => (await insertChannel({ type: 'private_channel' })).id],
  ])('%s responde o mesmo 404', async (_case, conversationId) => {
    const token = await login(app, await createPerson(app));
    const bruno = await createPerson(app);
    const id = await conversationId();

    const response = await invite(token, id, [bruno.id]);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      code: 'not_found',
      detail: 'A conversa não existe ou você não participa dela.',
    });
  });

  it('responde 401 sem Sessão', async () => {
    const channel = await insertChannel({ type: 'private_channel' });

    const response = await request(app.getHttpServer())
      .post(`/v1/conversations/${channel.id}/participants`)
      .send({ person_ids: [randomUUID()] });

    expect(response.status).toBe(401);
  });

  it('dois Convites simultâneos com a mesma Pessoa deixam um Aviso só', async () => {
    const { token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app);

    const responses = await Promise.all([invite(token, channelId, [bruno.id]), invite(token, channelId, [bruno.id])]);

    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([200, 201]);
    expect(await noticesOf(channelId)).toEqual([{ notice: expect.objectContaining({ invitee_person_ids: [bruno.id] }) }]);
  });

  it('a Pessoa convidada lê o histórico anterior', async () => {
    const { person, token, channelId } = await inPrivateChannel();
    const bruno = await createPerson(app);
    const brunoToken = await login(app, bruno);
    await insertMessages(channelId, person.id, 2);
    await invite(token, channelId, [bruno.id]).expect(201);

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channelId}/messages`)
      .set('Cookie', sessionCookie(brunoToken));

    expect(response.status).toBe(200);
    const items = (response.body as { messages: { kind: string; body?: string }[] }).messages;
    expect(items.map((item) => item.body ?? item.kind)).toEqual(['1', '2', 'invite']);
  });
});
