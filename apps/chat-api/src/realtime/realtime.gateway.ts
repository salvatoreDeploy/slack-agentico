import { Inject, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { ClsService } from 'nestjs-cls';
import type { ExtendedError, Server, Socket } from 'socket.io';
import { realtimeConfig } from '../config/realtime.config.js';
import { EventsService, personRoom, sessionRoom } from '../events/events.service.js';
import { Person } from '../people/person.entity.js';
import { UnauthenticatedError } from '../sessions/sessions.errors.js';
import { SessionsService } from '../sessions/sessions.service.js';

/** A mensagem do handshake recusado, igual em todos os casos (LLD, "Tempo real"). */
const UNAUTHENTICATED = 'unauthenticated';

/** O que o handshake guarda no socket aceito. */
interface SocketData {
  person: Person;
  sessionId: string;
}

type RealtimeSocket = Socket<object, object, object, SocketData>;

/**
 * A conexão do WebSocket (LLD, "Tempo real"). O handshake confere a origem da web e a Sessão do
 * cookie antes de aceitar; o socket aceito entra nas salas da Pessoa e da Sessão. O servidor vai
 * para o `EventsService`, que publica nas salas.
 */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit<Server>, OnGatewayConnection<RealtimeSocket> {
  private readonly logger = new Logger(RealtimeGateway.name);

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
          // Recusa igual em todos os casos, mas um erro que não é de Sessão, como o banco fora do ar,
          // fica no log.
          if (!(error instanceof UnauthenticatedError)) {
            this.logger.error('Handshake do WebSocket recusado por um erro inesperado.', error instanceof Error ? error.stack : undefined);
          }
          next(new Error(UNAUTHENTICATED));
        },
      );
    });
    this.events.attach(server);
  }

  async handleConnection(socket: RealtimeSocket): Promise<void> {
    await socket.join([personRoom(socket.data.person.id), sessionRoom(socket.data.sessionId)]);
  }

  private async authenticate(socket: RealtimeSocket): Promise<void> {
    const { origin, cookie } = socket.handshake.headers;
    if (origin !== this.config.webOrigin) {
      throw new UnauthenticatedError();
    }
    const { person, sessionId } = await this.cls.run(() => this.sessions.authenticateCookie(cookie));
    socket.data.person = person;
    socket.data.sessionId = sessionId;
  }
}
