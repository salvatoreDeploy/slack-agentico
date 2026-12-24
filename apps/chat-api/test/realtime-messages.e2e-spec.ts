import { INestApplication } from '@nestjs/common';
import type { ChatEvent, HistoryItemAddedEvent } from 'chat-events';
import { randomUUID } from 'node:crypto';
import { Socket } from 'socket.io-client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createPerson, login, sessionCookie, TestPerson } from './support/auth-routes.js';
import { insertChannel, insertDirectConversation } from './support/conversation-rows.js';
import { createTestApp } from './support/create-test-app.js';
import { connectSocket, nextEvent } from './support/realtime-client.js';
import { closeTestDatabase } from './support/test-database.js';

const EVENT_ID = /^\d+-\d+$/;

describe('history.item_added no envio da Mensagem (e2e)', () => {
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

  function send(token: string, conversationId: string, body: string, clientMessageId: string = randomUUID()) {
    return request(app.getHttpServer())
      .post(`/v1/conversations/${conversationId}/messages`)
      .set('Cookie', sessionCookie(token))
      .send({ client_message_id: clientMessageId, body });
  }

  function itemAdded(event: ChatEvent): HistoryItemAddedEvent {
    expect(event.type).toBe('history.item_added');
    return event as HistoryItemAddedEvent;
  }

  it('entrega o history.item_added aos Participantes, também na outra conexão de quem enviou', async () => {
    const alice = await signedIn();
    const bob = await signedIn();
    const channel = await insertChannel({ participants: [alice.person.id, bob.person.id] });
    const aliceOtherTab = await connect(await login(app, alice.person));
    const bobSocket = await connect(bob.token);
    const received = Promise.all([nextEvent(aliceOtherTab), nextEvent(bobSocket)]);

    const response = await send(alice.token, channel.id, 'chegou na hora');

    expect(response.status).toBe(201);
    const [inOtherTab, inBob] = await received;
    expect(inOtherTab).toEqual(inBob);
    expect(inBob).toEqual({
      id: expect.stringMatching(EVENT_ID),
      type: 'history.item_added',
      data: { conversation_id: channel.id, item: response.body },
    });
  });

  it('não repete o evento quando o client_message_id se repete', async () => {
    const alice = await signedIn();
    const channel = await insertChannel({ participants: [alice.person.id] });
    const socket = await connect(alice.token);
    const clientMessageId = randomUUID();
    const first = nextEvent(socket);
    await send(alice.token, channel.id, 'uma vez', clientMessageId).expect(201);
    await first;
    const next = nextEvent(socket);

    const response = await send(alice.token, channel.id, 'uma vez', clientMessageId);

    expect(response.status).toBe(200);
    await send(alice.token, channel.id, 'a seguinte').expect(201);
    expect(itemAdded(await next).data.item).toMatchObject({ body: 'a seguinte' });
  });

  const outsideConversations: [string, (aliceId: string, carolId: string) => Promise<string>][] = [
    [
      'do Canal privado',
      async (aliceId, carolId) =>
        (await insertChannel({ type: 'private_channel', participants: [aliceId, carolId] })).id,
    ],
    ['da Conversa direta', (aliceId, carolId) => insertDirectConversation(aliceId, carolId)],
  ];

  it.each(outsideConversations)('não entrega a quem não participa %s', async (_case, conversationOf) => {
    const alice = await signedIn();
    const carol = await signedIn();
    const outsider = await signedIn();
    const conversationId = await conversationOf(alice.person.id, carol.person.id);
    const shared = await insertChannel({ participants: [alice.person.id, outsider.person.id] });
    const outsiderSocket = await connect(outsider.token);
    const next = nextEvent(outsiderSocket);

    const response = await send(alice.token, conversationId, 'só para quem participa');

    expect(response.status).toBe(201);
    await send(alice.token, shared.id, 'a seguinte').expect(201);
    expect(itemAdded(await next).data.conversation_id).toBe(shared.id);
  });
});
