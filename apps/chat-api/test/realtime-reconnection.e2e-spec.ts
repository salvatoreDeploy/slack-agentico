import { INestApplication } from '@nestjs/common';
import type { ChatEvent, SyncPayload } from 'chat-events';
import { Socket } from 'socket.io-client';
import { App } from 'supertest/types.js';
import { signedInPerson, TestPerson } from './support/auth-routes.js';
import { deleteChannel, insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { sendMessage } from './support/message-routes.js';
import { connectWithSync, nextEvent, nextEvents } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

/** Mais que a `retenção dos eventos de reconexão`, de 5 minutos (LLD, "Valores e configuração"). */
const BEYOND_RETENTION_MS = 6 * 60_000;

describe('Reconexão do tempo real (e2e)', () => {
  let app: INestApplication<App>;
  const sockets: Socket[] = [];
  const channels: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.close());
    for (const id of channels.splice(0)) {
      await deleteChannel(id);
    }
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** Uma conexão da Sessão e o `sync` dela; o socket é fechado no fim do teste. */
  async function connect(token: string, lastEventId?: string): Promise<{ socket: Socket; sync: SyncPayload }> {
    const synced = await connectWithSync(app, token, { lastEventId });
    sockets.push(synced.socket);
    return synced;
  }

  /** Um Canal privado com as Pessoas, apagado no fim do teste. */
  async function privateChannel(people: TestPerson[]): Promise<string> {
    const { id } = await insertChannel({ type: 'private_channel', participants: people.map((p) => p.id) });
    channels.push(id);
    return id;
  }

  /**
   * O `sync` só com os eventos do Canal: um Canal público criado por outro arquivo de teste, em
   * paralelo, chega a todas as Pessoas e entraria no `replay`.
   */
  function inChannel(sync: SyncPayload, channelId: string): SyncPayload {
    if (sync.status === 'lost') {
      return sync;
    }
    const events = sync.events.filter(
      (event) => event.type === 'history.item_added' && event.data.conversation_id === channelId,
    );
    return { status: 'replay', events };
  }

  /** Envia as Mensagens em ordem e devolve os eventos que chegaram ao socket, um por Mensagem. */
  async function sendAndCollect(socket: Socket, token: string, channelId: string, bodies: string[]): Promise<ChatEvent[]> {
    const received = nextEvents(socket, bodies.length);
    for (const body of bodies) {
      await sendMessage(app, token, channelId, body).expect(201);
    }
    return received;
  }

  it('a reconexão com o último identificador traz os eventos seguintes, em ordem', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const { socket } = await connect(bob.token);
    const [, second, third] = await sendAndCollect(socket, alice.token, channelId, ['um', 'dois', 'três']);
    socket.close();

    const { sync } = await connect(bob.token, second.id ?? undefined);

    expect(inChannel(sync, channelId)).toEqual({ status: 'replay', events: [third] });
  });

  it('a reconexão com o identificador do último evento traz o replay vazio', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const { socket } = await connect(bob.token);
    const [last] = await sendAndCollect(socket, alice.token, channelId, ['um']);
    socket.close();

    const { sync } = await connect(bob.token, last.id ?? undefined);

    expect(inChannel(sync, channelId)).toEqual<SyncPayload>({ status: 'replay', events: [] });
  });

  it('a primeira conexão, sem identificador, responde lost', async () => {
    const { token } = await signedInPerson(app);

    const { sync } = await connect(token);

    expect(sync).toEqual<SyncPayload>({ status: 'lost' });
  });

  it('a reconexão com um identificador mais antigo que a retenção responde lost', async () => {
    const { token } = await signedInPerson(app);
    const old = `${Date.now() - BEYOND_RETENTION_MS}-0`;

    const { sync } = await connect(token, old);

    expect(sync).toEqual<SyncPayload>({ status: 'lost' });
  });

  it('a reconexão de cada Participante traz o evento que chegou a ele', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceConnection = await connect(alice.token);
    const bobConnection = await connect(bob.token);
    const [before] = await sendAndCollect(bobConnection.socket, alice.token, channelId, ['antes']);
    const received = nextEvent(bobConnection.socket);
    await sendMessage(app, alice.token, channelId, 'depois').expect(201);
    const after = await received;
    aliceConnection.socket.close();
    bobConnection.socket.close();

    const [inAlice, inBob] = await Promise.all([
      connect(alice.token, before.id ?? undefined),
      connect(bob.token, before.id ?? undefined),
    ]);

    expect(inChannel(inAlice.sync, channelId)).toEqual(inChannel(inBob.sync, channelId));
    expect(inChannel(inBob.sync, channelId)).toEqual({ status: 'replay', events: [after] });
  });
});
