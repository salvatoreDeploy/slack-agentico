import type { ChatEvent, DurableEvent } from "chat-events";
import { describe, expect, it } from "vitest";
import { RealtimeSync } from "./realtime-sync";

function durable(id: string): DurableEvent {
  return { id, type: "conversation.participant_count_changed", data: { conversation_id: "c", participant_count: 1 } };
}

const ENDED: ChatEvent = { id: null, type: "session.ended", data: {} };

/** Uma sincronização que junta o que aplica e quantas revalidações pede. */
function recorded() {
  const applied: (string | null)[] = [];
  let revalidations = 0;
  const sync = new RealtimeSync({
    apply: (event) => applied.push(event.id),
    revalidate: () => {
      revalidations += 1;
    },
  });
  return { sync, applied, revalidations: () => revalidations };
}

describe("RealtimeSync", () => {
  it("segura os eventos até o sync e aplica o replay antes deles", () => {
    const { sync, applied } = recorded();
    sync.connected();
    sync.receive(durable("10-0"));
    sync.receive(durable("11-0"));
    expect(applied).toEqual([]);

    sync.synced({ status: "replay", events: [durable("8-0"), durable("9-0")] });

    expect(applied).toEqual(["8-0", "9-0", "10-0", "11-0"]);
    expect(sync.lastEventId).toBe("11-0");
  });

  it("descarta o evento com identificador igual ou anterior ao último aplicado", () => {
    const { sync, applied } = recorded();
    sync.connected();
    sync.receive(durable("10-0"));

    sync.synced({ status: "replay", events: [durable("9-0"), durable("10-0")] });
    sync.receive(durable("10-0"));
    sync.receive(durable("9-5"));
    sync.receive(durable("10-1"));

    expect(applied).toEqual(["9-0", "10-0", "10-1"]);
  });

  it("no lost, pede a revalidação e aplica os eventos que esperavam", () => {
    const { sync, applied, revalidations } = recorded();
    sync.connected();
    sync.receive(durable("10-0"));

    sync.synced({ status: "lost" });

    expect(revalidations()).toBe(1);
    expect(applied).toEqual(["10-0"]);
  });

  it("depois do sync, aplica os eventos na hora, e numa nova conexão volta a segurá-los", () => {
    const { sync, applied } = recorded();
    sync.connected();
    sync.synced({ status: "lost" });
    sync.receive(durable("10-0"));
    expect(applied).toEqual(["10-0"]);

    sync.connected();
    sync.receive(durable("12-0"));

    expect(applied).toEqual(["10-0"]);
    expect(sync.lastEventId).toBe("10-0");
  });

  it("os eventos efêmeros passam direto", () => {
    const { sync, applied } = recorded();
    sync.connected();

    sync.receive(ENDED);

    expect(applied).toEqual([null]);
  });
});
