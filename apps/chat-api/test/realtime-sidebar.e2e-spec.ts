import { INestApplication } from '@nestjs/common';
import type { ChatEvent } from 'chat-events';
import { Socket } from 'socket.io-client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, TestPerson } from './support/auth-routes.js';
import { deleteChannel, insertChannel, insertDirectConversation } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { sendMessage } from './support/message-routes.js';
import { connectSocket, nextEvent, nextEvents } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

const EVENT_ID = /^\d+-\d+$/;

describe('Barra lateral e Convite no tempo real (e2e)', () => {
  let app: INestApplication<App>;
  const sockets: Socket[] = [];
  const createdChannels: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.close());
    for (const id of createdChannels.splice(0)) {
      await deleteChannel(id);
    }
  });

  afterAll(async () => {
    await app.close();
    await closeTestDatabase();
  });

  /** Uma Pessoa com Sessão. */
  async function signedIn(): Promise<{ person: TestPerson; token: string }> {
    const person = await createPerson(app);
    return { person, token: await login(app, person) };
  }

  /** Uma conexão da Sessão, fechada no fim do teste. */
  async function connect(token: string): Promise<Socket> {
    const socket = await connectSocket(app, token);
    sockets.push(socket);
    return socket;
  }

  /** Cria um Canal pela rota; ele é apagado no fim do teste. */
  async function createChannel(token: string, type: 'public_channel' | 'private_channel') {
    const response = await request(app.getHttpServer())
      .post('/v1/channels')
      .set('Cookie', sessionCookie(token))
      .send({ name: `tempo real ${Date.now()} ${Math.random()}`, type });
    if (response.status === 201) {
      createdChannels.push((response.body as { id: string }).id);
    }
    return response;
  }

  it('criar um Canal público entrega a Conversa a todas as Pessoas', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const received = Promise.all([nextEvent(aliceSocket), nextEvent(bobSocket)]);

    const response = await createChannel(alice.token, 'public_channel');

    expect(response.status).toBe(201);
    const [inAlice, inBob] = await received;
    expect(inAlice).toEqual(inBob);
    expect(inBob).toEqual<ChatEvent>({
      id: expect.stringMatching(EVENT_ID) as string,
      type: 'conversation.added',
      data: { conversation: response.body },
    });
  });

  it('criar um Canal privado entrega a Conversa só a quem criou', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const shared = await insertChannel({ participants: [alice.person.id, bob.person.id] });
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const inAlice = nextEvent(aliceSocket);
    const inBob = nextEvent(bobSocket);

    const response = await createChannel(alice.token, 'private_channel');

    expect(response.status).toBe(201);
    expect(await inAlice).toMatchObject({ type: 'conversation.added', data: { conversation: response.body } });
    await sendMessage(app, alice.token, shared.id, 'depois do Canal privado').expect(201);
    expect(await inBob).toMatchObject({ type: 'history.item_added', data: { conversation_id: shared.id } });
  });

  /** Convida as Pessoas para o Canal pela rota. */
  function invite(token: string, channelId: string, personIds: string[]) {
    return request(app.getHttpServer())
      .post(`/v1/conversations/${channelId}/participants`)
      .set('Cookie', sessionCookie(token))
      .send({ person_ids: personIds });
  }

  it('o Convite entrega a Conversa a quem foi convidado e o Aviso e a contagem aos Participantes', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const carol = await signedIn();
    const channel = await insertChannel({ type: 'private_channel', participants: [alice.person.id, bob.person.id] });
    const inAlice = nextEvents(await connect(alice.token), 2);
    const inBob = nextEvents(await connect(bob.token), 2);
    const inCarol = nextEvents(await connect(carol.token), 3);

    const response = await invite(alice.token, channel.id, [carol.person.id]);

    expect(response.status).toBe(201);
    const itemAdded = {
      type: 'history.item_added',
      data: { conversation_id: channel.id, item: (response.body as { message: unknown }).message },
    };
    const countChanged = {
      type: 'conversation.participant_count_changed',
      data: { conversation_id: channel.id, participant_count: 3 },
    };
    const [carolEvents, aliceEvents, bobEvents] = await Promise.all([inCarol, inAlice, inBob]);
    expect(carolEvents).toMatchObject([
      {
        type: 'conversation.added',
        data: {
          conversation: { id: channel.id, name: channel.name, description: 'Canal de teste', type: 'private_channel' },
        },
      },
      itemAdded,
      countChanged,
    ]);
    expect(aliceEvents).toMatchObject([itemAdded, countChanged]);
    expect(bobEvents).toEqual(aliceEvents);
  });

  it('o Convite sem Pessoa nova não entrega nada', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const channel = await insertChannel({ type: 'private_channel', participants: [alice.person.id, bob.person.id] });
    const inBob = nextEvent(await connect(bob.token));

    const response = await invite(alice.token, channel.id, [bob.person.id]);

    expect(response.status).toBe(200);
    await sendMessage(app, alice.token, channel.id, 'depois do Convite repetido').expect(201);
    expect(await inBob).toMatchObject({ type: 'history.item_added', data: { item: { kind: 'text' } } });
  });

  /** A Pessoa como as respostas a mostram. */
  function summary({ id, name, username }: TestPerson) {
    return { id, name, username };
  }

  it('a primeira Mensagem da Conversa direta entrega a Conversa às duas Pessoas, e a segunda não', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const conversationId = await insertDirectConversation(alice.person.id, bob.person.id);
    const aliceSocket = await connect(alice.token);
    const bobSocket = await connect(bob.token);
    const first = Promise.all([nextEvents(aliceSocket, 2), nextEvents(bobSocket, 2)]);

    await sendMessage(app, alice.token, conversationId, 'a primeira').expect(201);

    const [aliceEvents, bobEvents] = await first;
    expect(aliceEvents).toMatchObject([
      { type: 'history.item_added' },
      {
        type: 'conversation.added',
        data: { conversation: { id: conversationId, is_self: false, counterpart: summary(bob.person) } },
      },
    ]);
    expect(bobEvents).toMatchObject([
      { type: 'history.item_added' },
      {
        type: 'conversation.added',
        data: { conversation: { id: conversationId, is_self: false, counterpart: summary(alice.person) } },
      },
    ]);
    const second = Promise.all([nextEvents(aliceSocket, 1), nextEvents(bobSocket, 2)]);
    await sendMessage(app, alice.token, conversationId, 'a segunda').expect(201);
    await sendMessage(app, bob.token, conversationId, 'a terceira').expect(201);
    const [[aliceNext], bobNext] = await second;
    expect(aliceNext).toMatchObject({ type: 'history.item_added', data: { item: { body: 'a segunda' } } });
    expect(bobNext).toMatchObject([
      { type: 'history.item_added', data: { item: { body: 'a segunda' } } },
      { type: 'history.item_added', data: { item: { body: 'a terceira' } } },
    ]);
  });

  it('a primeira Mensagem da Conversa consigo mesma entrega a Conversa à Pessoa', async () => {
    const alice = await signedIn();
    const conversationId = await insertDirectConversation(alice.person.id, alice.person.id);
    const received = nextEvents(await connect(alice.token), 2);

    await sendMessage(app, alice.token, conversationId, 'nota para mim').expect(201);

    expect((await received)[1]).toEqual({
      id: expect.stringMatching(EVENT_ID) as string,
      type: 'conversation.added',
      data: { conversation: { id: conversationId, is_self: true, counterpart: summary(alice.person) } },
    });
  });
});
