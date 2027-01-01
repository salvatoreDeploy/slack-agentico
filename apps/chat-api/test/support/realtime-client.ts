import { INestApplication } from '@nestjs/common';
import type { ChatEvent, ClientEvents, EventName, HandshakeAuth, SyncName, SyncPayload } from 'chat-events';
import { io, Socket } from 'socket.io-client';
import { sessionCookie } from './auth-routes.js';
import { TEST_WEB_ORIGIN } from './test-web-origin.js';

/** Quanto `connectSocket` e `nextEvent` esperam antes de falhar. */
const WAIT_MS = 2_000;

/** O nome em que todo evento do protocolo chega. */
const EVENT_NAME: EventName = 'event';

/** O nome da resposta do servidor a cada conexão. */
const SYNC_NAME: SyncName = 'sync';

export interface ConnectOptions {
  /** O cabeçalho `Origin` do handshake; o padrão é o `WEB_ORIGIN` dos testes. */
  origin?: string;
  /** O `last_event_id` do handshake, o último evento que a conexão anterior aplicou. */
  lastEventId?: string;
}

/** Um socket aceito e o `sync` que o servidor respondeu a ele. */
export interface SyncedSocket {
  socket: Socket;
  sync: SyncPayload;
}

/**
 * Abre um socket na aplicação com o cookie de sessão do `token` (sem cookie quando `null`) e
 * resolve com o `sync`, que o servidor emite depois de pôr a conexão nas salas: a partir daí, o
 * socket recebe o que for publicado. Rejeita com o erro do handshake quando a API recusa. Quem
 * chama fecha o socket no fim do teste.
 */
export async function connectWithSync(
  app: INestApplication,
  token: string | null,
  options: ConnectOptions = {},
): Promise<SyncedSocket> {
  const headers: Record<string, string> = { origin: options.origin ?? TEST_WEB_ORIGIN };
  if (token !== null) {
    headers.cookie = sessionCookie(token);
  }
  const auth: HandshakeAuth = options.lastEventId === undefined ? {} : { last_event_id: options.lastEventId };
  const socket = io(await app.getUrl(), {
    transports: ['websocket'],
    extraHeaders: headers,
    auth,
    reconnection: false,
    timeout: WAIT_MS,
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.close();
      reject(new Error(`o sync não chegou em ${WAIT_MS} ms`));
    }, WAIT_MS);
    socket.once(SYNC_NAME, (sync: SyncPayload) => {
      clearTimeout(timer);
      resolve({ socket, sync });
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      socket.close();
      reject(error);
    });
  });
}

/** Como o `connectWithSync`, só com o socket. */
export async function connectSocket(
  app: INestApplication,
  token: string | null,
  options: ConnectOptions = {},
): Promise<Socket> {
  const { socket } = await connectWithSync(app, token, options);
  return socket;
}

/** O próximo evento do protocolo que chega no socket; falha se nada chega no prazo. */
export async function nextEvent(socket: Socket): Promise<ChatEvent> {
  const [event] = await nextEvents(socket, 1);
  return event;
}

/** Os próximos `count` eventos do protocolo, na ordem de chegada; falha se não chegam no prazo. */
export function nextEvents(socket: Socket, count: number): Promise<ChatEvent[]> {
  return new Promise((resolve, reject) => {
    const events: ChatEvent[] = [];
    const timer = setTimeout(() => {
      socket.off(EVENT_NAME, onEvent);
      reject(new Error(`chegaram ${events.length} de ${count} eventos em ${WAIT_MS} ms`));
    }, WAIT_MS);
    function onEvent(event: ChatEvent) {
      events.push(event);
      if (events.length === count) {
        clearTimeout(timer);
        socket.off(EVENT_NAME, onEvent);
        resolve(events);
      }
    }
    socket.on(EVENT_NAME, onEvent);
  });
}

/**
 * Espera o servidor desconectar o socket (motivo `io server disconnect`); falha se nada acontece no
 * prazo ou se a desconexão tem outro motivo. Chame antes do Act, para não perder a desconexão.
 */
export function serverDisconnect(socket: Socket): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('disconnect', onDisconnect);
      reject(new Error(`o servidor não desconectou em ${WAIT_MS} ms`));
    }, WAIT_MS);
    function onDisconnect(reason: string) {
      clearTimeout(timer);
      if (reason === 'io server disconnect') {
        resolve();
      } else {
        reject(new Error(`desconectou por outro motivo: ${reason}`));
      }
    }
    socket.once('disconnect', onDisconnect);
  });
}

/**
 * Emite um evento do cliente e espera a confirmação do servidor, que chega depois de ele repassar
 * ou ignorar a emissão: um evento que chega em seguida prova o que a emissão não entregou.
 */
export function emitWithAck<TName extends keyof ClientEvents>(
  socket: Socket,
  name: TName,
  payload: Parameters<ClientEvents[TName]>[0],
): Promise<void> {
  return socket.timeout(WAIT_MS).emitWithAck(name, payload);
}
