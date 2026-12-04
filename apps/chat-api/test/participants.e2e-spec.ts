import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie } from './support/auth-routes.js';
import { insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { closeTestDatabase } from './support/test-database.js';

describe('GET /v1/conversations/:id/participants (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  it('lista os Participantes em ordem de nome', async () => {
    const carla = await createPerson(app, { name: 'Carla Dias' });
    const ana = await createPerson(app, { name: 'ana Souza' });
    const bruno = await createPerson(app, { name: 'Bruno Lima' });
    const token = await login(app, carla);
    const channel = await insertChannel({ type: 'private_channel', participants: [carla.id, ana.id, bruno.id] });

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channel.id}/participants`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      participants: [ana, bruno, carla].map((person) => ({
        id: person.id,
        name: person.name,
        username: person.username,
      })),
    });
  });

  it.each([
    ['id malformado', () => Promise.resolve('nao-e-um-uuid')],
    ['Conversa inexistente', () => Promise.resolve(randomUUID())],
    ['Canal privado sem participação', async () => (await insertChannel({ type: 'private_channel' })).id],
  ])('%s responde o mesmo 404', async (_case, conversationId) => {
    const token = await login(app, await createPerson(app));
    const id = await conversationId();

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${id}/participants`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'not_found',
      detail: 'A conversa não existe ou você não participa dela.',
    });
  });

  it('responde 401 sem Sessão', async () => {
    const channel = await insertChannel({ type: 'private_channel' });

    const response = await request(app.getHttpServer()).get(`/v1/conversations/${channel.id}/participants`);

    expect(response.status).toBe(401);
  });
});
