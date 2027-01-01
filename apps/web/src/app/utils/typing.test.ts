import { describe, expect, it } from "vitest";
import { activeTyping, typingText, withoutTyping, withTyping } from "./typing";

const REGINA = { id: "regina", name: "Regina Fonseca" };
const LUIZ = { id: "luiz", name: "Luiz Carlos" };
const ANA = { id: "ana", name: "Ana Souza" };

function namesAt(list: ReturnType<typeof withTyping>, now: number): string[] {
  return activeTyping(list, now).map(({ person }) => person.name);
}

describe("Aviso de digitando na tela", () => {
  it("o aviso vence 5 segundos depois do último typing.started", () => {
    const list = withTyping([], REGINA, 1_000);

    expect([namesAt(list, 5_999), namesAt(list, 6_000)]).toEqual([["Regina Fonseca"], []]);
  });

  it("um novo typing.started renova o prazo, sem repetir a Pessoa", () => {
    const list = withTyping(withTyping([], REGINA, 0), REGINA, 4_000);

    expect(namesAt(list, 8_000)).toEqual(["Regina Fonseca"]);
  });

  it("renovar o aviso não muda a ordem dos nomes", () => {
    const list = withTyping(withTyping(withTyping([], REGINA, 0), LUIZ, 0), REGINA, 1_000);

    expect(namesAt(list, 2_000)).toEqual(["Regina Fonseca", "Luiz Carlos"]);
  });

  it("o typing.stopped, ou uma Mensagem da Pessoa, tira só o aviso dela", () => {
    const list = withTyping(withTyping([], REGINA, 0), LUIZ, 0);

    expect(namesAt(withoutTyping(list, "regina"), 100)).toEqual(["Luiz Carlos"]);
  });

  it("o texto diz o nome de uma Pessoa", () => {
    expect(typingText([REGINA])).toBe("Regina Fonseca está digitando…");
  });

  it("o texto diz o nome de duas Pessoas", () => {
    expect(typingText([REGINA, LUIZ])).toBe("Regina Fonseca e Luiz Carlos estão digitando…");
  });

  it("o texto resume três ou mais Pessoas", () => {
    expect(typingText([REGINA, LUIZ, ANA])).toBe("Várias Pessoas estão digitando…");
  });

  it("sem ninguém escrevendo, o texto fica vazio", () => {
    expect(typingText([])).toBe("");
  });
});
