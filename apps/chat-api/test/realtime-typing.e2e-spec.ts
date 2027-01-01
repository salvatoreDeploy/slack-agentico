import { INestApplication } from '@nestjs/common';
import type { ChatEvent } from 'chat-events';
import { Socket } from 'socket.io-client';
import { App } from 'supertest/types.js';
import { login, signedInPerson, TestPerson } from './support/auth-routes.js';
import { deleteChannel, insertChannel } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { sendMessage } from './support/message-routes.js';
import { connectSocket, emitWithAck, nextEvent, nextEvents } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

describe('Aviso de digitando (e2e)', () => {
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

  /** Uma conexão da Sessão, fechada no fim do teste. */
  async function connect(token: string): Promise<Socket> {
    const socket = await connectSocket(app, token);
    sockets.push(socket);
    return socket;
  }

  /** Um Canal privado com as Pessoas, apagado no fim do teste. */
  async function privateChannel(people: TestPerson[]): Promise<string> {
    const { id } = await insertChannel({ type: 'private_channel', participants: people.map((p) => p.id) });
    channels.push(id);
    return id;
  }

  it('o typing chega como typing.started aos outros Participantes e a nenhuma conexão de quem escreve', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceTab = await connect(alice.token);
    const aliceOtherTab = await connect(await login(app, alice.person));
    const bobSocket = await connect(bob.token);
    const inBob = nextEvent(bobSocket);
    const inOtherTab = nextEvent(aliceOtherTab);

    await emitWithAck(aliceTab, 'typing', { conversation_id: channelId });

    expect(await inBob).toEqual<ChatEvent>({
      id: null,
      type: 'typing.started',
      data: { conversation_id: channelId, person: { id: alice.person.id, name: alice.person.name } },
    });
    await sendMessage(app, alice.token, channelId, 'depois do aviso').expect(201);
    expect(await inOtherTab).toMatchObject<Partial<ChatEvent>>({ type: 'history.item_added' });
  });

  it('quem não participa da Conversa não consegue emitir para ela', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const carol = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const carolSocket = await connect(carol.token);
    const inBob = nextEvent(bobSocket);
    await emitWithAck(carolSocket, 'typing', { conversation_id: channelId });

    await emitWithAck(aliceSocket, 'typing', { conversation_id: channelId });

    expect(await inBob).toMatchObject({ type: 'typing.started', data: { person: { id: alice.person.id } } });
  });

  it('o typing_stopped chega como typing.stopped', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const started = nextEvent(bobSocket);
    await emitWithAck(aliceSocket, 'typing', { conversation_id: channelId });
    await started;
    const inBob = nextEvent(bobSocket);

    await emitWithAck(aliceSocket, 'typing_stopped', { conversation_id: channelId });

    expect(await inBob).toEqual<ChatEvent>({
      id: null,
      type: 'typing.stopped',
      data: { conversation_id: channelId, person_id: alice.person.id },
    });
  });

  it('o typing_stopped logo depois do primeiro typing chega depois do typing.started', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const inBob = nextEvents(bobSocket, 2);

    aliceSocket.emit('typing', { conversation_id: channelId });
    aliceSocket.emit('typing_stopped', { conversation_id: channelId });

    expect((await inBob).map(({ type }) => type)).toEqual(['typing.started', 'typing.stopped']);
  });

  it('a conexão que cai emite typing.stopped para as Conversas em que escrevia', async () => {
    const alice = await signedInPerson(app);
    const bob = await signedInPerson(app);
    const channelId = await privateChannel([alice.person, bob.person]);
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const started = nextEvent(bobSocket);
    await emitWithAck(aliceSocket, 'typing', { conversation_id: channelId });
    await started;
    const inBob = nextEvent(bobSocket);

    aliceSocket.close();

    expect(await inBob).toEqual<ChatEvent>({
      id: null,
      type: 'typing.stopped',
      data: { conversation_id: channelId, person_id: alice.person.id },
    });
  });
});
