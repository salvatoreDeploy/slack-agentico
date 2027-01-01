import { Inject, Logger, OnModuleDestroy } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  Ack,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { ClsService } from 'nestjs-cls';
import type {
  ClientEvents,
  ConnectionRefusal,
  HandshakeAuth,
  SyncName,
  SyncPayload,
  TypingPayload,
} from 'chat-events';
import type { ExtendedError, Server, Socket } from 'socket.io';
import { realtimeConfig } from '../config/realtime.config.js';
import { ConversationNotFoundError } from '../conversations/conversations.errors.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { EventsService, messageOf, personRoom, sessionRoom } from '../events/events.service.js';
import { Person } from '../people/person.entity.js';
import { Public } from '../sessions/public.decorator.js';
import { UnauthenticatedError } from '../sessions/sessions.errors.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { SESSION_CHECK_INTERVAL_MS } from './realtime-rules.js';

/** A recusa da Sessão inválida, sem distinguir os casos, que o cliente leva a Entrar (LLD, "Segurança"). */
const UNAUTHENTICATED: ConnectionRefusal = 'unauthenticated';

/** A recusa da origem errada e do erro inesperado, que não é fim da Sessão (LLD, "Segurança"). */
const CONNECTION_REFUSED: ConnectionRefusal = 'connection_refused';

/** O nome da resposta a cada conexão, fora do envelope dos eventos (LLD, "Interfaces"). */
const SYNC_NAME: SyncName = 'sync';

/** A origem do handshake não é a da web. */
class ForeignOriginError extends Error {}

/** O que o handshake guarda no socket aceito. */
interface SocketData {
  person: Person;
  sessionId: string;
  /** As Conversas em que a participação já foi conferida: no MVP, ninguém deixa de participar. */
  participations: Set<string>;
  /** As Conversas do último `typing` sem `typing_stopped`, avisadas como paradas na queda. */
  typingIn: Set<string>;
  /** O fim do último passo do Aviso de digitando, para os seguintes rodarem na ordem em que chegaram. */
  typingQueue: Promise<void>;
}

/** O que o gateway emite direto ao socket, fora das salas. */
type SocketEvents = Record<SyncName, (sync: SyncPayload) => void>;

type RealtimeSocket = Socket<ClientEvents, SocketEvents, object, SocketData>;

/** O `conversation_id` da carga de um evento do cliente, ou `null` fora da forma. */
function conversationIdOf(payload: unknown): string | null {
  const id = (payload as Partial<TypingPayload> | null)?.conversation_id;
  return typeof id === 'string' ? id : null;
}

/**
 * A conexão do WebSocket (LLD, "Tempo real"). O handshake confere a origem da web e a Sessão do
 * cookie antes de aceitar; o socket aceito entra nas salas da Pessoa e da Sessão. O servidor vai
 * para o `EventsService`, que publica nas salas. A cada `intervalo da conferência das Sessões
 * conectadas`, o gateway encerra as conexões das Sessões que deixaram de valer fora de uma requisição
 * (LLD, "Processos de segundo plano"). O `@Public()` tira os eventos do cliente do `SessionGuard`, que
 * lê a requisição HTTP: a Sessão da conexão já foi conferida no handshake.
 */
@Public()
@WebSocketGateway()
export class RealtimeGateway
  implements OnGatewayInit<Server>, OnGatewayConnection<RealtimeSocket>, OnGatewayDisconnect<RealtimeSocket>, OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name);
  private server: Server | null = null;
  private checkTimer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(realtimeConfig.KEY) private readonly config: ConfigType<typeof realtimeConfig>,
    private readonly sessions: SessionsService,
    private readonly conversations: ConversationsService,
    private readonly events: EventsService,
    private readonly cls: ClsService,
  ) {}

  afterInit(server: Server): void {
    server.use((socket: RealtimeSocket, next: (error?: ExtendedError) => void) => {
      this.authenticate(socket).then(
        () => next(),
        (error: unknown) => {
          // Só a Sessão inválida é `unauthenticated`: com a origem errada ou o banco fora do ar, levar
          // a Entrar faria a página voltar e ser recusada de novo, sem fim. O erro inesperado fica
          // no log.
          if (error instanceof UnauthenticatedError) {
            next(new Error(UNAUTHENTICATED));
            return;
          }
          if (!(error instanceof ForeignOriginError)) {
            this.logger.error('Handshake do WebSocket recusado por um erro inesperado.', error instanceof Error ? error.stack : undefined);
          }
          next(new Error(CONNECTION_REFUSED));
        },
      );
    });
    this.events.attach(server);
    this.server = server;
    this.checkTimer = setInterval(() => void this.checkConnectedSessions(), SESSION_CHECK_INTERVAL_MS);
    this.checkTimer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.checkTimer);
  }

  /**
   * Põe a conexão nas salas e, depois, responde o `sync` com o que ela perdeu desde o
   * `last_event_id` do handshake (spec da F05, "Reconexão"). Um evento publicado entre as duas
   * chega pelos dois caminhos, e o cliente o descarta pelo identificador.
   */
  async handleConnection(socket: RealtimeSocket): Promise<void> {
    await socket.join([personRoom(socket.data.person.id), sessionRoom(socket.data.sessionId)]);
    const { last_event_id: lastEventId } = socket.handshake.auth as HandshakeAuth;
    const sync = await this.events.readSince(
      socket.data.person.id,
      typeof lastEventId === 'string' ? lastEventId : undefined,
    );
    socket.emit(SYNC_NAME, sync);
  }

  /** Na queda da conexão, as Conversas em que ela escrevia recebem `typing.stopped`. */
  handleDisconnect(socket: RealtimeSocket): void {
    void this.inTypingOrder(socket, async () => {
      for (const conversationId of socket.data.typingIn) {
        await this.announceStopped(socket, conversationId);
      }
    });
  }

  /**
   * A conferência das Sessões conectadas: junta os ids das Sessões das conexões abertas, pergunta
   * numa leitura só quais ainda valem, sem renovar, e encerra as outras com `session.ended`. Uma
   * falha fica no log, e as conexões continuam até a próxima conferência.
   */
  async checkConnectedSessions(): Promise<void> {
    if (!this.server) {
      return;
    }
    const sockets = [...this.server.sockets.sockets.values()] as RealtimeSocket[];
    const connected = [...new Set(sockets.map((socket) => socket.data.sessionId))];
    if (connected.length === 0) {
      return;
    }
    try {
      const valid = new Set(await this.cls.run(() => this.sessions.findValidSessionIds(connected)));
      this.events.endSessions(connected.filter((id) => !valid.has(id)));
    } catch (error) {
      this.logger.error('A conferência das Sessões conectadas falhou.', error instanceof Error ? error.stack : undefined);
    }
  }

  private async authenticate(socket: RealtimeSocket): Promise<void> {
    const { origin, cookie } = socket.handshake.headers;
    if (origin !== this.config.webOrigin) {
      throw new ForeignOriginError();
    }
    const { person, sessionId } = await this.cls.run(() => this.sessions.authenticateCookie(cookie));
    socket.data.person = person;
    socket.data.sessionId = sessionId;
    socket.data.participations = new Set();
    socket.data.typingIn = new Set();
    socket.data.typingQueue = Promise.resolve();
  }

  /**
   * O `typing` do cliente (spec da F05, "Aviso de digitando"): repassado como `typing.started` aos
   * outros Participantes, se a Pessoa participa. O ack sai sem dados depois de repassar ou ignorar,
   * para a confirmação não revelar a Conversa (LLD, "Interfaces").
   */
  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() socket: RealtimeSocket, @MessageBody() payload: unknown, @Ack() ack?: () => void): Promise<void> {
    await this.inTypingOrder(socket, () => this.startTyping(socket, conversationIdOf(payload)));
    ack?.();
  }

  /** O `typing_stopped` do cliente, repassado só numa Conversa em que a conexão escrevia. O ack, como o do `typing`. */
  @SubscribeMessage('typing_stopped')
  async typingStopped(
    @ConnectedSocket() socket: RealtimeSocket,
    @MessageBody() payload: unknown,
    @Ack() ack?: () => void,
  ): Promise<void> {
    await this.inTypingOrder(socket, async () => {
      const conversationId = conversationIdOf(payload);
      if (conversationId !== null && socket.data.typingIn.delete(conversationId)) {
        await this.announceStopped(socket, conversationId);
      }
    });
    ack?.();
  }

  /**
   * Roda o passo do Aviso de digitando depois dos anteriores da mesma conexão. Sem a fila, um
   * `typing_stopped` ou a queda que chega enquanto o `typing` ainda consulta o banco não acharia a
   * Conversa, e o `typing.started` sairia depois, sem nada que o encerre. O passo nunca lança.
   */
  private inTypingOrder(socket: RealtimeSocket, step: () => Promise<void>): Promise<void> {
    socket.data.typingQueue = socket.data.typingQueue.then(step);
    return socket.data.typingQueue;
  }

  private async startTyping(socket: RealtimeSocket, conversationId: string | null): Promise<void> {
    try {
      if (conversationId === null || !(await this.participates(socket, conversationId))) {
        return;
      }
      socket.data.typingIn.add(conversationId);
      const { id, name } = socket.data.person;
      this.events.emitEphemeral(
        'typing.started',
        { conversation_id: conversationId, person: { id, name } },
        await this.othersIn(conversationId, id),
      );
    } catch (error) {
      this.logger.warn(`O Aviso de digitando não foi repassado: ${messageOf(error)}`);
    }
  }

  private async announceStopped(socket: RealtimeSocket, conversationId: string): Promise<void> {
    const personId = socket.data.person.id;
    try {
      this.events.emitEphemeral(
        'typing.stopped',
        { conversation_id: conversationId, person_id: personId },
        await this.othersIn(conversationId, personId),
      );
    } catch (error) {
      this.logger.warn(`O fim do Aviso de digitando não foi repassado: ${messageOf(error)}`);
    }
  }

  /**
   * Se a Pessoa da conexão participa da Conversa. A participação conferida fica guardada; a recusa
   * não, para o Convite recebido depois valer.
   */
  private async participates(socket: RealtimeSocket, conversationId: string): Promise<boolean> {
    if (socket.data.participations.has(conversationId)) {
      return true;
    }
    try {
      await this.cls.run(() => this.conversations.assertParticipant(conversationId, socket.data.person.id));
    } catch (error) {
      if (error instanceof ConversationNotFoundError) {
        return false;
      }
      throw error;
    }
    socket.data.participations.add(conversationId);
    return true;
  }

  /** Os Participantes da Conversa, menos a Pessoa: nenhuma aba dela recebe o próprio aviso. */
  private async othersIn(conversationId: string, personId: string): Promise<string[]> {
    const ids = await this.cls.run(() => this.conversations.listParticipantIds(conversationId));
    return ids.filter((id) => id !== personId);
  }
}
