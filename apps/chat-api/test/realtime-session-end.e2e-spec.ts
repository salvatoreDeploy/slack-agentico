import { INestApplication } from '@nestjs/common';
import type { ChatEvent } from 'chat-events';
import { Socket } from 'socket.io-client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { RealtimeGateway } from '../src/realtime/realtime.gateway.js';
import { SESSION_DURATION_MS, SESSION_RENEWAL_INTERVAL_MS } from '../src/sessions/session-rules.js';
import { ageSessions, createPerson, login, logout, sessionCookie, TestPerson } from './support/auth-routes.js';
import { insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { deletePerson } from './support/message-rows.js';
import { sendMessage } from './support/message-routes.js';
import { connectSocket, nextEvent, serverDisconnect } from './support/realtime-client.js';
import { closeTestDatabase, queryTestDatabase } from './support/test-database.js';

const SESSION_ENDED: ChatEvent = { id: null, type: 'session.ended', data: {} };

/** Além do intervalo de renovação, e longe do vencimento. */
const PAST_RENEWAL_MS = SESSION_RENEWAL_INTERVAL_MS + 60 * 60 * 1000;

interface SessionTimes {
  last_used_at: Date;
  expires_at: Date;
}

/** O último uso e a validade da Sessão da Pessoa, que tem uma só. */
async function sessionTimes(person: TestPerson): Promise<SessionTimes> {
  const [row] = await queryTestDatabase<SessionTimes>(
    'SELECT last_used_at, expires_at FROM sessions WHERE person_id = $1',
    [person.id],
  );
  return row;
}

describe('Fim da Sessão no tempo real (e2e)', () => {
  let app: INestApplication<App>;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(() => {
    sockets.splice(0).forEach((socket) => socket.close());
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** Uma conexão da Sessão, fechada no fim do teste. */
  async function connect(token: string): Promise<Socket> {
    const socket = await connectSocket(app, token);
    sockets.push(socket);
    return socket;
  }

  /** O `session.ended` seguido da desconexão pelo servidor, esperados desde já. */
  function sessionEnded(socket: Socket): Promise<[ChatEvent, void]> {
    return Promise.all([nextEvent(socket), serverDisconnect(socket)]);
  }

  /**
   * Prova que a conexão continua: uma Mensagem num Canal da Pessoa chega a ela como o próximo
   * evento, e não um `session.ended`.
   */
  async function expectStillConnected(socket: Socket, person: TestPerson, token: string): Promise<void> {
    const channel = await insertChannel({ participants: [person.id] });
    const next = nextEvent(socket);
    await sendMessage(app, token, channel.id, 'a conexão continua').expect(201);
    expect((await next).type).toBe('history.item_added');
    expect(socket.connected).toBe(true);
  }

  it('sair entrega session.ended e fecha as conexões da Sessão, e a outra Sessão da Pessoa continua', async () => {
    const person = await createPerson(app);
    const leaving = await login(app, person);
    const staying = await login(app, person);
    const tabs = [await connect(leaving), await connect(leaving)];
    const other = await connect(staying);
    const ended = Promise.all(tabs.map(sessionEnded));

    await logout(app, leaving);

    expect((await ended).map(([event]) => event)).toEqual([SESSION_ENDED, SESSION_ENDED]);
    await expectStillConnected(other, person, staying);
  });

  it('trocar a senha fecha as conexões das outras Sessões, e a atual continua', async () => {
    const person = await createPerson(app);
    const current = await login(app, person);
    const others = [await connect(await login(app, person)), await connect(await login(app, person))];
    const currentSocket = await connect(current);
    const ended = Promise.all(others.map(sessionEnded));

    const response = await request(app.getHttpServer())
      .put('/v1/me/password')
      .set('Cookie', sessionCookie(current))
      .send({ current_password: person.password, new_password: 'senha-nova-segura-1' });

    expect(response.status).toBe(204);
    expect((await ended).map(([event]) => event)).toEqual([SESSION_ENDED, SESSION_ENDED]);
    await expectStillConnected(currentSocket, person, current);
  });

  const invalidations: [string, (person: TestPerson) => Promise<void>][] = [
    [
      'apagada no banco',
      async (person) => {
        await queryTestDatabase('DELETE FROM sessions WHERE person_id = $1', [person.id]);
      },
    ],
    ['vencida', (person) => ageSessions(person, SESSION_DURATION_MS + 60_000)],
    ['da Pessoa apagada', (person) => deletePerson(person.id)],
  ];

  it.each(invalidations)('a conferência fecha a conexão da Sessão %s', async (_case, invalidate) => {
    const person = await createPerson(app);
    const socket = await connect(await login(app, person));
    const otherPerson = await createPerson(app);
    const otherToken = await login(app, otherPerson);
    const otherSocket = await connect(otherToken);
    await invalidate(person);
    const ended = sessionEnded(socket);

    await app.get(RealtimeGateway).checkConnectedSessions();

    expect((await ended)[0]).toEqual(SESSION_ENDED);
    await expectStillConnected(otherSocket, otherPerson, otherToken);
  });

  it('a conferência e os eventos não renovam a Sessão', async () => {
    const person = await createPerson(app);
    const socket = await connect(await login(app, person));
    await ageSessions(person, PAST_RENEWAL_MS);
    const before = await sessionTimes(person);
    const author = await createPerson(app);
    const authorToken = await login(app, author);
    const channel = await insertChannel({ participants: [person.id, author.id] });

    await app.get(RealtimeGateway).checkConnectedSessions();

    const next = nextEvent(socket);
    await sendMessage(app, authorToken, channel.id, 'chega sem renovar').expect(201);
    expect((await next).type).toBe('history.item_added');
    expect(socket.connected).toBe(true);
    expect(await sessionTimes(person)).toEqual(before);
  });

  it('o handshake renova a Sessão no prazo de renovação', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);
    await ageSessions(person, PAST_RENEWAL_MS);

    await connect(token);

    const { last_used_at, expires_at } = await sessionTimes(person);
    expect(Date.now() - last_used_at.getTime()).toBeLessThan(5_000);
    expect(expires_at.getTime() - last_used_at.getTime()).toBe(SESSION_DURATION_MS);
  });
});
