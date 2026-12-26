import { Inject, Logger, OnModuleDestroy } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { ClsService } from 'nestjs-cls';
import type { ConnectionRefusal } from 'chat-events';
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

/** A origem do handshake não é a da web. */
class ForeignOriginError extends Error {}

/** O que o handshake guarda no socket aceito. */
interface SocketData {
  person: Person;
  sessionId: string;
}

type RealtimeSocket = Socket<object, object, object, SocketData>;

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

  async handleConnection(socket: RealtimeSocket): Promise<void> {
    await socket.join([personRoom(socket.data.person.id), sessionRoom(socket.data.sessionId)]);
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
