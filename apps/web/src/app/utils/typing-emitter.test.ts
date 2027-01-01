import { describe, expect, it } from "vitest";
import { TypingEmitter } from "./typing-emitter";

describe("TypingEmitter", () => {
  it("pede typing na primeira mudança e de novo só depois de 3 segundos", () => {
    const emitter = new TypingEmitter();

    const signals = [
      emitter.changed("o", 0),
      emitter.changed("oi", 1_000),
      emitter.changed("oi,", 2_999),
      emitter.changed("oi, t", 3_000),
    ];

    expect(signals).toEqual(["typing", null, null, "typing"]);
  });

  it("pede typing_stopped quando o campo fica vazio depois de um typing", () => {
    const emitter = new TypingEmitter();
    emitter.changed("oi", 0);

    const signal = emitter.changed("", 500);

    expect(signal).toBe("typing_stopped");
  });

  it("não pede nada quando o campo fica vazio sem typing antes", () => {
    const emitter = new TypingEmitter();

    expect(emitter.changed("", 0)).toBeNull();
  });

  it("pede typing_stopped ao enviar e ao sair da Conversa depois de um typing", () => {
    const sentEmitter = new TypingEmitter();
    const leftEmitter = new TypingEmitter();
    sentEmitter.changed("oi", 0);
    leftEmitter.changed("oi", 0);

    expect([sentEmitter.sent(), leftEmitter.left()]).toEqual(["typing_stopped", "typing_stopped"]);
  });

  it("não pede nada ao enviar ou sair sem typing antes", () => {
    const emitter = new TypingEmitter();

    expect([emitter.sent(), emitter.left()]).toEqual([null, null]);
  });

  it("volta a pedir typing logo depois de um envio", () => {
    const emitter = new TypingEmitter();
    emitter.changed("oi", 0);
    emitter.sent();

    expect(emitter.changed("e", 100)).toBe("typing");
  });
});
