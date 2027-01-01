import { INestApplication } from '@nestjs/common';
import type { ChatEvent, SyncPayload } from 'chat-events';
import { Logger as PinoLogger } from 'nestjs-pino';
import { Socket } from 'socket.io-client';
import { App } from 'supertest/types.js';
import { createPerson, login, TestPerson } from './support/auth-routes.js';
import { deleteChannel, insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { blockEventStream } from './support/event-stream-rows.js';
import { sendMessage } from './support/message-routes.js';
import { connectWithSync, nextEvent } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

// Num arquivo próprio: a hora da última falha de gravação vale para toda a aplicação, e a reconexão
// de antes dela responde `lost` em qualquer teste da mesma aplicação.
describe('Falha de gravação dos eventos de reconexão (e2e)', () => {
  let app: INestApplication<App>;
  const sockets: Socket[] = [];
  const channels: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    sockets.splice(0).forEach((socket) => socket.close());
    for (const id of channels.splice(0)) {
      await deleteChannel(id);
    }
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  async function signedIn(): Promise<{ person: TestPerson; token: string }> {
    const person = await createPerson(app);
    return { person, token: await login(app, person) };
  }

  async function connect(token: string, lastEventId?: string): Promise<{ socket: Socket; sync: SyncPayload }> {
    const synced = await connectWithSync(app, token, { lastEventId });
    sockets.push(synced.socket);
    return synced;
  }

  it('com a gravação no Redis falhando, o evento chega assim mesmo e a falha vai para o log', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const { id: channelId } = await insertChannel({
      type: 'private_channel',
      participants: [alice.person.id, bob.person.id],
    });
    channels.push(channelId);
    const { socket } = await connect(bob.token);
    await blockEventStream(bob.person.id);
    const warn = vi.spyOn(PinoLogger.prototype, 'warn');
    const received = nextEvent(socket);

    await sendMessage(app, alice.token, channelId, 'segredo da falha').expect(201);

    expect(await received).toMatchObject<Partial<ChatEvent>>({ type: 'history.item_added' });
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('não foi gravado nos eventos de reconexão');
    expect(logged).not.toContain('segredo da falha');
  });

  it('a reconexão com um identificador anterior a uma falha de gravação responde lost', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const { id: channelId } = await insertChannel({
      type: 'private_channel',
      participants: [alice.person.id, bob.person.id],
    });
    channels.push(channelId);
    const { socket } = await connect(bob.token);
    const first = nextEvent(socket);
    await sendMessage(app, alice.token, channelId, 'antes da falha').expect(201);
    const before = await first;
    await blockEventStream(alice.person.id);
    await sendMessage(app, alice.token, channelId, 'com a falha').expect(201);
    socket.close();

    const { sync } = await connect(bob.token, before.id ?? undefined);

    expect(sync).toEqual<SyncPayload>({ status: 'lost' });
  });
});
