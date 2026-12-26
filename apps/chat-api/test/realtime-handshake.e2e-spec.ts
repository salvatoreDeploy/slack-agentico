import { INestApplication } from '@nestjs/common';
import { Socket } from 'socket.io-client';
import { App } from 'supertest/types.js';
import { SESSION_DURATION_MS } from '../src/sessions/session-rules.js';
import { ageSessions, createPerson, login, logout } from './support/auth-routes.js';
import { createTestApp } from './support/create-test-app.js';
import { connectSocket } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

interface Handshake {
  token: string | null;
}

describe('Handshake do WebSocket (e2e)', () => {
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

  it('aceita a conexão com a Sessão do cookie e a origem da web', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);

    const socket = await connectSocket(app, token);

    sockets.push(socket);
    expect(socket.connected).toBe(true);
  });

  const refusals: [string, () => Promise<Handshake>][] = [
    ['sem o cookie', () => Promise.resolve({ token: null })],
    [
      'com a Sessão revogada',
      async () => {
        const person = await createPerson(app);
        const token = await login(app, person);
        await logout(app, token);
        return { token };
      },
    ],
    [
      'com a Sessão vencida',
      async () => {
        const person = await createPerson(app);
        const token = await login(app, person);
        await ageSessions(person, SESSION_DURATION_MS + 60_000);
        return { token };
      },
    ],
  ];

  it.each(refusals)('recusa com unauthenticated %s', async (_case, arrange) => {
    const { token } = await arrange();

    const connecting = connectSocket(app, token);

    await expect(connecting).rejects.toThrow('unauthenticated');
  });

  it('recusa com connection_refused a origem errada, mesmo com a Sessão válida', async () => {
    const person = await createPerson(app);
    const token = await login(app, person);

    const connecting = connectSocket(app, token, { origin: 'http://outra-origem.test' });

    await expect(connecting).rejects.toThrow('connection_refused');
  });
});
