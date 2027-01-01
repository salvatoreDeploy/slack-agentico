import { Injectable, Logger } from '@nestjs/common';
import type { DurableEvent, EphemeralEvent, EventName, SyncPayload } from 'chat-events';
import type { Server } from 'socket.io';
import { EventIdGenerator } from './event-id.js';
import { EventStreams } from './event-streams.js';
import { RECONNECTION_RETENTION_MS } from './events-rules.js';

/** O nome do evento do protocolo no Socket.IO, o mesmo para todos os tipos. */
const EVENT_NAME: EventName = 'event';

/** O formato do identificador dos eventos duráveis, `<ms>-<seq>`. */
const EVENT_ID = /^(\d+)-\d+$/;

/** O `sync` de quando não se sabe o que a conexão perdeu. */
const LOST: SyncPayload = { status: 'lost' };

/** A sala do Socket.IO com as conexões da Pessoa. */
export function personRoom(personId: string): string {
  return `person:${personId}`;
}

/** A sala do Socket.IO com as conexões da Sessão. */
export function sessionRoom(sessionId: string): string {
  return `session:${sessionId}`;
}

/** A mensagem de uma falha, para o log. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** O milissegundo de um identificador `<ms>-<seq>`, ou `null` fora do formato. */
function msOf(id: string): number | null {
  const match = EVENT_ID.exec(id);
  return match ? Number(match[1]) : null;
}

/**
 * Publica os eventos do tempo real nas salas das Pessoas e nos eventos de reconexão, e lê estes na
 * reconexão (LLD, "Tempo real"). O servidor do Socket.IO chega pelo `attach`, que o gateway chama na
 * inicialização. Sem servidor, como no comando de contas, a emissão não faz nada.
 */
@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);
  private server: Server | null = null;
  private readonly ids = new EventIdGenerator();
  /**
   * O milissegundo do identificador do último evento cuja gravação falhou: uma reconexão de antes
   * dele pode ter perdido esse evento, de qualquer destinatário.
   */
  private lastFailureMs: number | null = null;

  constructor(private readonly streams: EventStreams) {}

  attach(server: Server): void {
    this.server = server;
  }

  /**
   * Gera o identificador do evento durável, grava-o no stream de cada Pessoa e o emite, numa emissão
   * só, às conexões delas. A gravação vem antes, para a conexão que entra nas salas depois da emissão
   * achá-lo na leitura. Com a gravação falhando, o evento é emitido assim mesmo, e a falha vai para o
   * log como `warn`, sem o `data`. Quem chama publica depois do commit (ADR 0027).
   */
  async publish<TType extends DurableEvent['type']>(
    type: TType,
    data: Extract<DurableEvent, { type: TType }>['data'],
    personIds: readonly string[],
  ): Promise<void> {
    if (personIds.length === 0) {
      return;
    }
    const event = { id: this.ids.next(), type, data } as DurableEvent;
    try {
      await this.streams.append(event, personIds);
    } catch (error) {
      this.lastFailureMs = msOf(event.id);
      this.logger.warn(
        `O evento ${event.id} (${event.type}) não foi gravado nos eventos de reconexão: ${messageOf(error)}`,
      );
    }
    this.emit(event, personIds);
  }

  /**
   * O `sync` da conexão da Pessoa (spec da F05, "Reconexão"): os eventos posteriores ao
   * `last_event_id`, em ordem, ou `lost` quando não há identificador, quando ele está fora do formato
   * ou da `retenção dos eventos de reconexão`, quando é de antes da última falha de gravação, quando
   * não está mais no stream da Pessoa (todo evento aplicado foi gravado nele, então a falta dele é
   * perda, como a de um Redis que reiniciou sem os dados) ou quando o Redis não responde.
   */
  async readSince(personId: string, lastEventId: string | undefined): Promise<SyncPayload> {
    const ms = lastEventId === undefined ? null : msOf(lastEventId);
    if (lastEventId === undefined || ms === null || ms < Date.now() - RECONNECTION_RETENTION_MS) {
      return LOST;
    }
    if (this.lastFailureMs !== null && ms <= this.lastFailureMs) {
      return LOST;
    }
    try {
      const [first, ...rest] = await this.streams.readFrom(personId, lastEventId);
      return first?.id === lastEventId ? { status: 'replay', events: rest.map(({ event }) => event) } : LOST;
    } catch (error) {
      this.logger.warn(`Os eventos de reconexão não foram lidos: ${messageOf(error)}`);
      return LOST;
    }
  }

  /**
   * Roda a publicação de quem grava, depois do commit (ADR 0027): as leituras dos destinatários e as
   * emissões. Uma falha fica no log, com a mensagem de quem chama, e não muda a resposta, porque o
   * dado já está gravado.
   */
  async publishAfterCommit(failureMessage: string, publish: () => Promise<void>): Promise<void> {
    try {
      await publish();
    } catch (error) {
      this.logger.error(failureMessage, error instanceof Error ? error.stack : undefined);
    }
  }

  /** Emite um evento efêmero, sem identificador, às conexões das Pessoas. */
  emitEphemeral<TType extends EphemeralEvent['type']>(
    type: TType,
    data: Extract<EphemeralEvent, { type: TType }>['data'],
    personIds: readonly string[],
  ): void {
    this.emit({ id: null, type, data } as EphemeralEvent, personIds);
  }

  /**
   * Encerra as Sessões no tempo real: emite o `session.ended` às salas delas e, em seguida,
   * desconecta as conexões. Sem fechar o transporte à força, o pacote de desconexão vai depois do
   * evento, na mesma conexão, e o cliente recebe os dois na ordem. Quem chama encerra depois do
   * commit (ADR 0027).
   */
  endSessions(sessionIds: readonly string[]): void {
    if (!this.server || sessionIds.length === 0) {
      return;
    }
    const rooms = sessionIds.map(sessionRoom);
    const ended: EphemeralEvent = { id: null, type: 'session.ended', data: {} };
    this.server.to(rooms).emit(EVENT_NAME, ended);
    this.server.in(rooms).disconnectSockets();
  }

  private emit(envelope: DurableEvent | EphemeralEvent, personIds: readonly string[]): void {
    if (!this.server || personIds.length === 0) {
      return;
    }
    this.server.to(personIds.map(personRoom)).emit(EVENT_NAME, envelope);
  }
}
