import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie } from './support/auth-routes.js';
import { insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { closeTestDatabase, queryTestDatabase } from './support/test-database.js';

async function countParticipations(conversationId: string): Promise<number> {
  const [row] = await queryTestDatabase<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM participations WHERE conversation_id = $1',
    [conversationId],
  );
  return row.count;
}

interface ChannelBody {
  id: string;
  name: string;
  description: string | null;
}

describe('GET /v1/conversations/:id (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  async function signedIn(): Promise<string> {
    return login(app, await createPerson(app));
  }

  async function findGeral(token: string): Promise<ChannelBody> {
    const response = await request(app.getHttpServer())
      .get('/v1/channels')
      .set('Cookie', sessionCookie(token))
      .expect(200);
    const geral = (response.body as { channels: ChannelBody[] }).channels.find((c) => c.name === 'geral');
    if (!geral) {
      throw new Error('A lista de Canais não trouxe o #geral.');
    }
    return geral;
  }

  it('o #geral existe depois da migração, sem criador e com a descrição', async () => {
    const token = await signedIn();
    const geral = await findGeral(token);

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${geral.id}`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: geral.id,
      type: 'public_channel',
      name: 'geral',
      description: 'Canal de todo o Workspace',
      created_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      created_by: null,
      participant_count: expect.any(Number),
      is_self: false,
      counterpart: null,
    });
  });

  it('traz a participant_count do Canal privado', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);
    const others = [await createPerson(app), await createPerson(app)];
    const channel = await insertChannel({
      type: 'private_channel',
      participants: [person.id, ...others.map((other) => other.id)],
    });

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channel.id}`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: channel.id, type: 'private_channel', participant_count: 3 });
  });

  it('traz a participant_count do Canal público', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);
    const other = await createPerson(app);
    const channel = await insertChannel({ participants: [person.id, other.id] });
    const countBefore = await countParticipations(channel.id);

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channel.id}`)
      .set('Cookie', sessionCookie(token));

    // Uma conta criada por outra suíte, em paralelo, entra em todo Canal público: a contagem fica
    // entre a do banco antes e a do banco depois da leitura.
    const countAfter = await countParticipations(channel.id);
    const body = response.body as { participant_count: number };
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: channel.id, type: 'public_channel' });
    expect(countBefore).toBeGreaterThanOrEqual(2);
    expect(body.participant_count).toBeGreaterThanOrEqual(countBefore);
    expect(body.participant_count).toBeLessThanOrEqual(countAfter);
  });

  it('o Canal vem sem counterpart', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);
    const channel = await insertChannel({ type: 'private_channel', participants: [person.id] });

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channel.id}`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: channel.id, is_self: false, counterpart: null });
  });

  it('devolve o Canal com o criador', async () => {
    const person = await createPerson(app, { name: 'Ana Criadora' });
    const token = await login(app, person);
    const channel = await insertChannel({ createdBy: person.id, participants: [person.id] });

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${channel.id}`)
      .set('Cookie', sessionCookie(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: channel.id,
      type: 'public_channel',
      name: channel.name,
      description: 'Canal de teste',
      created_by: { id: person.id, name: 'Ana Criadora', username: person.username },
    });
  });

  it.each([
    ['id malformado', () => Promise.resolve('nao-e-um-uuid')],
    ['Conversa inexistente', () => Promise.resolve(randomUUID())],
    ['Canal sem participação', async () => (await insertChannel()).id],
  ])('%s responde o mesmo 404', async (_case, conversationId) => {
    const token = await signedIn();
    const id = await conversationId();

    const response = await request(app.getHttpServer())
      .get(`/v1/conversations/${id}`)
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
});
