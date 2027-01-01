import { compareEventIds, type ChatEvent, type SyncPayload } from "chat-events";

interface RealtimeSyncActions {
  /** Aplica o evento ao cache. */
  apply: (event: ChatEvent) => void;
  /** Revalida o que a aba mostra, quando o servidor não sabe o que ela perdeu. */
  revalidate: () => void;
}

/**
 * A ordem em que os eventos do tempo real entram no cache (spec da F05, "Reconexão"). A cada conexão,
 * os eventos duráveis esperam o `sync`: o `replay` é aplicado antes deles, e o `lost` pede a
 * revalidação. Todo evento com identificador igual ou anterior ao último aplicado é descartado, para
 * o que chega pelo `replay` e pela sala não entrar duas vezes. Os efêmeros passam direto.
 */
export class RealtimeSync {
  private last: string | null = null;
  private waiting: ChatEvent[] | null = null;

  constructor(private readonly actions: RealtimeSyncActions) {}

  /** O último evento durável aplicado, que a próxima conexão informa no handshake. */
  get lastEventId(): string | null {
    return this.last;
  }

  /** A conexão abriu: os eventos duráveis esperam o `sync` dela. */
  connected(): void {
    this.waiting = [];
  }

  /** Um evento que chegou pela sala. */
  receive(event: ChatEvent): void {
    if (event.id !== null && this.waiting) {
      this.waiting.push(event);
      return;
    }
    this.applyInOrder(event);
  }

  /** O `sync` da conexão: o `replay` entra antes dos eventos que esperavam; o `lost` revalida. */
  synced(sync: SyncPayload): void {
    if (sync.status === "replay") {
      sync.events.forEach((event) => this.applyInOrder(event));
    } else {
      this.actions.revalidate();
    }
    const waiting = this.waiting ?? [];
    this.waiting = null;
    waiting.forEach((event) => this.applyInOrder(event));
  }

  private applyInOrder(event: ChatEvent): void {
    if (event.id !== null) {
      if (this.last !== null && compareEventIds(event.id, this.last) <= 0) {
        return;
      }
      this.last = event.id;
    }
    this.actions.apply(event);
  }
}
