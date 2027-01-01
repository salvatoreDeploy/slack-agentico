import { Inject, Logger, OnModuleDestroy } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { ClsService } from 'nestjs-cls';
import type { ConnectionRefusal, HandshakeAuth, SyncName, SyncPayload } from 'chat-events';
import type { ExtendedError, Server, Socket } from 'socket.io';
import { realtimeConfig } from '../config/realtime.config.js';
import { EventsService, personRoom, sessionRoom } from '../events/events.service.js';
import { Person } from '../people/person.entity.js';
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
}

/** O que o gateway emite direto ao socket, fora das salas. */
type SocketEvents = Record<SyncName, (sync: SyncPayload) => void>;

type RealtimeSocket = Socket<object, SocketEvents, object, SocketData>;

/**
 * A conexão do WebSocket (LLD, "Tempo real"). O handshake confere a origem da web e a Sessão do
 * cookie antes de aceitar; o socket aceito entra nas salas da Pessoa e da Sessão. O servidor vai
 * para o `EventsService`, que publica nas salas. A cada `intervalo da conferência das Sessões
 * conectadas`, o gateway encerra as conexões das Sessões que deixaram de valer fora de uma requisição
 * (LLD, "Processos de segundo plano").
 */
@WebSocketGateway()
export class RealtimeGateway
  implements OnGatewayInit<Server>, OnGatewayConnection<RealtimeSocket>, OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name);
  private server: Server | null = null;
  private checkTimer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(realtimeConfig.KEY) private readonly config: ConfigType<typeof realtimeConfig>,
    private readonly sessions: SessionsService,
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
  }
}
