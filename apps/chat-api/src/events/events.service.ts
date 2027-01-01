import { Injectable, Logger } from '@nestjs/common';
import type { DurableEvent, EphemeralEvent, EventName } from 'chat-events';
import type { Server } from 'socket.io';
import { EventIdGenerator } from './event-id.js';

/** O nome do evento do protocolo no Socket.IO, o mesmo para todos os tipos. */
const EVENT_NAME: EventName = 'event';

/** A sala do Socket.IO com as conexões da Pessoa. */
export function personRoom(personId: string): string {
  return `person:${personId}`;
}

/** A sala do Socket.IO com as conexões da Sessão. */
export function sessionRoom(sessionId: string): string {
  return `session:${sessionId}`;
}

/**
 * Publica os eventos do tempo real nas salas das Pessoas (LLD, "Tempo real"). O servidor do
 * Socket.IO chega pelo `attach`, que o gateway chama na inicialização. Sem servidor, como no comando
 * de contas, publicar não faz nada.
 */
@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);
  private server: Server | null = null;
  private readonly ids = new EventIdGenerator();

  attach(server: Server): void {
    this.server = server;
  }

  /**
   * Gera o identificador do evento durável e o emite, numa emissão só, às conexões das Pessoas.
   * Quem chama publica depois do commit (ADR 0027).
   */
  publish<TType extends DurableEvent['type']>(
    type: TType,
    data: Extract<DurableEvent, { type: TType }>['data'],
    personIds: readonly string[],
  ): void {
    this.emit({ id: this.ids.next(), type, data } as DurableEvent, personIds);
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
