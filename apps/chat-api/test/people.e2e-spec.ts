import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, type TestPerson } from './support/auth-routes.js';
import { insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { deletePerson } from './support/message-rows.js';
import { closeTestDatabase } from './support/test-database.js';

/**
 * Uma palavra que nenhum outro teste usa, começando por letra, para a busca achar só as Pessoas do
 * teste, mesmo com as suítes rodando em paralelo.
 */
function uniqueWord(): string {
  return `w${randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

interface SearchedPerson {
  id: string;
  name: string;
  username: string;
  is_participant: boolean | null;
}

function found(person: TestPerson, isParticipant: boolean | null = false): SearchedPerson {
  return { id: person.id, name: person.name, username: person.username, is_participant: isParticipant };
}

describe('GET /v1/people (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** A Ana, com Sessão e um Canal privado só dela. */
  async function anaWithPrivateChannel(): Promise<{ ana: TestPerson; token: string; channelId: string }> {
    const ana = await createPerson(app);
    const channel = await insertChannel({ type: 'private_channel', participants: [ana.id] });
    return { ana, token: await login(app, ana), channelId: channel.id };
  }

  function search(token: string, query: Record<string, string>) {
    return request(app.getHttpServer()).get('/v1/people').query(query).set('Cookie', sessionCookie(token));
  }

  it('acha pelo começo de qualquer palavra do nome', async () => {
    const word = uniqueWord();
    const carla = await createPerson(app, { name: `Ana ${word}carla` });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: `${word}car`, conversation_id: channelId });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ people: [found(carla)] });
  });

  it('acha pelo começo do @usuário', async () => {
    const word = uniqueWord();
    const carlos = await createPerson(app, { email: `${word}@teste.local` });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: word.slice(0, -2), conversation_id: channelId });

    expect(response.status).toBe(200);
    expect(carlos.username).toBe(word);
    expect(response.body).toEqual({ people: [found(carlos)] });
  });

  it('não acha pelo meio de uma palavra', async () => {
    const word = uniqueWord();
    await createPerson(app, { name: `Ana x${word}` });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: word, conversation_id: channelId });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ people: [] });
  });

  it.each([
    ['o termo em maiúsculas e sem acento acha o nome com acento', 'José', (word: string) => `${word.toUpperCase()}JOSE`],
    ['o termo com acento acha o nome sem acento', 'ines', (word: string) => `${word}Inês`],
  ])('não diferencia maiúsculas e acentos: %s', async (_case, nameEnd, term) => {
    const word = uniqueWord();
    const person = await createPerson(app, { name: `${word}${nameEnd}` });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: term(word), conversation_id: channelId });

    expect(response.body).toEqual({ people: [found(person)] });
  });

  it('corta o termo nas pontas', async () => {
    const word = uniqueWord();
    const carla = await createPerson(app, { name: `Carla ${word}` });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: `  ${word}  `, conversation_id: channelId });

    expect(response.body).toEqual({ people: [found(carla)] });
  });

  it('devolve no máximo 10, em ordem de nome', async () => {
    const word = uniqueWord();
    const letters = ['k', 'c', 'a', 'j', 'e', 'b', 'h', 'd', 'i', 'g', 'f'];
    const people: TestPerson[] = [];
    for (const letter of letters) {
      people.push(await createPerson(app, { name: `${word} ${letter}` }));
    }
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: word, conversation_id: channelId });

    const byName = [...people].sort((a, b) => a.name.localeCompare(b.name));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ people: byName.slice(0, 10).map((person) => found(person)) });
  });

  it('sem a Conversa, busca no Workspace todo', async () => {
    const word = uniqueWord();
    const ana = await createPerson(app, { name: `${word} Ana` });
    const bruno = await createPerson(app, { name: `${word} Bruno` });
    // O Bruno só participa de um Canal privado sem a Ana: os dois não têm Canal privado em comum.
    await insertChannel({ type: 'private_channel', participants: [bruno.id] });
    const token = await login(app, ana);

    const response = await search(token, { q: word });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ people: [found(ana, null), found(bruno, null)] });
  });

  it('sem a Conversa, respeita o limite e a ordem', async () => {
    const word = uniqueWord();
    const letters = ['k', 'c', 'a', 'j', 'e', 'b', 'h', 'd', 'i', 'g', 'f'];
    const people: TestPerson[] = [];
    for (const letter of letters) {
      people.push(await createPerson(app, { name: `${word} ${letter}` }));
    }
    const token = await login(app, people[0]);

    const response = await search(token, { q: word });

    const byName = [...people].sort((a, b) => a.name.localeCompare(b.name));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ people: byName.slice(0, 10).map((person) => found(person, null)) });
  });

  it('marca quem já participa com is_participant', async () => {
    const word = uniqueWord();
    const ana = await createPerson(app, { name: `${word} Ana` });
    const bruno = await createPerson(app, { name: `${word} Bruno` });
    const carla = await createPerson(app, { name: `${word} Carla` });
    const channel = await insertChannel({ type: 'private_channel', participants: [ana.id, bruno.id] });
    const token = await login(app, ana);

    const response = await search(token, { q: word, conversation_id: channel.id });

    expect(response.body).toEqual({ people: [found(ana, true), found(bruno, true), found(carla)] });
  });

  it.each([
    ['%', (word: string) => `%${word.slice(2)}`],
    ['_', (word: string) => `_${word.slice(1)}`],
  ])('%s no termo não é curinga', async (_case, term) => {
    const word = uniqueWord();
    await createPerson(app, { name: word });
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { q: term(word), conversation_id: channelId });

    expect(response.body).toEqual({ people: [] });
  });

  it.each([
    ['o termo vazio', { q: '' }],
    ['o termo só com espaços', { q: '   ' }],
    ['sem q', {}],
  ])('%s responde 400', async (_case, query) => {
    const { token, channelId } = await anaWithPrivateChannel();

    const response = await search(token, { ...query, conversation_id: channelId });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      code: 'validation_failed',
      errors: expect.arrayContaining([expect.objectContaining({ field: 'q' })]),
    });
  });

  it('com conversation_id vazio responde 400', async () => {
    const { token } = await anaWithPrivateChannel();

    const response = await search(token, { q: 'ana', conversation_id: '' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      code: 'validation_failed',
      errors: expect.arrayContaining([expect.objectContaining({ field: 'conversation_id' })]),
    });
  });

  it('num Canal público responde 422', async () => {
    const ana = await createPerson(app);
    const channel = await insertChannel({ participants: [ana.id] });
    const token = await login(app, ana);

    const response = await search(token, { q: 'ana', conversation_id: channel.id });

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'conversation_not_private' });
  });

  it.each([
    ['id malformado', () => Promise.resolve('nao-e-um-uuid')],
    ['Conversa inexistente', () => Promise.resolve(randomUUID())],
    ['Canal privado sem participação', async () => (await insertChannel({ type: 'private_channel' })).id],
  ])('%s responde o mesmo 404', async (_case, conversationId) => {
    const token = await login(app, await createPerson(app));

    const response = await search(token, { q: 'ana', conversation_id: await conversationId() });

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

    const response = await request(app.getHttpServer())
      .get('/v1/people')
      .query({ q: 'ana', conversation_id: channel.id });

    expect(response.status).toBe(401);
  });
});

describe('GET /v1/people/:id (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  function profile(token: string, id: string) {
    return request(app.getHttpServer()).get(`/v1/people/${id}`).set('Cookie', sessionCookie(token));
  }

  it('responde com o perfil de outra Pessoa', async () => {
    const ana = await createPerson(app);
    const bruno = await createPerson(app);
    const token = await login(app, ana);

    const response = await profile(token, bruno.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ person: { id: bruno.id, name: bruno.name, username: bruno.username } });
  });

  it('responde com o próprio perfil', async () => {
    const ana = await createPerson(app);
    const token = await login(app, ana);

    const response = await profile(token, ana.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ person: { id: ana.id, name: ana.name, username: ana.username } });
  });

  it.each([
    ['o id malformado', () => Promise.resolve('nao-e-uuid')],
    ['o id sem Pessoa', () => Promise.resolve(randomUUID())],
    [
      'o id da Pessoa apagada',
      async () => {
        const gone = await createPerson(app);
        await deletePerson(gone.id);
        return gone.id;
      },
    ],
  ])('%s responde 404 not_found', async (_case, idOf) => {
    const ana = await createPerson(app);
    const token = await login(app, ana);
    const id = await idOf();

    const response = await profile(token, id);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'not_found',
      detail: 'A pessoa não existe.',
    });
  });
});
