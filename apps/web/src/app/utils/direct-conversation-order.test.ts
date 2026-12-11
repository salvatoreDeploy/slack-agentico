import { describe, expect, it } from "vitest";
import type { DirectConversationListItem } from "../services/chat-api";
import { withOpenConversation } from "./direct-conversation-order";

function item(id: string, name: string | null, username = name?.toLowerCase() ?? "", isSelf = false): DirectConversationListItem {
  return { id, is_self: isSelf, counterpart: name === null ? null : { id: `p-${id}`, name, username } };
}

const SELF = item("self", "Zélia Própria", "zelia", true);
const ANA = item("ana", "Ana Lima");
const MARTA_A = item("marta-a", "Marta Souza", "marta");
const MARTA_B = item("marta-b", "Marta Souza", "marta2");
const ZECA = item("zeca", "Zeca Dias");
const CLOSED = item("closed", null);
const LIST = [SELF, ANA, MARTA_A, ZECA, CLOSED];

// A Conversa aberta e vazia entra na posição da ordem da API (spec da F04, "Barra lateral").
describe("withOpenConversation", () => {
  it.each([
    ["no meio, pelo nome", item("bia", "Bia Costa"), ["self", "ana", "bia", "marta-a", "zeca", "closed"]],
    ["sem diferenciar acento e caixa", item("eli", "élio rocha"), ["self", "ana", "eli", "marta-a", "zeca", "closed"]],
    ["pelo @usuário, no empate de nome", MARTA_B, ["self", "ana", "marta-a", "marta-b", "zeca", "closed"]],
    ["antes das encerradas", item("zulu", "Zuleica Neto"), ["self", "ana", "marta-a", "zeca", "zulu", "closed"]],
    ["a consigo mesma em primeiro", item("me", "Zé", "ze", true), ["me", "self", "ana", "marta-a", "zeca", "closed"]],
  ])("põe a Conversa aberta %s", (_case, open, expected) => {
    expect(withOpenConversation(LIST, open).map(({ id }) => id)).toEqual(expected);
  });

  it("não repete a Conversa que já está na lista", () => {
    expect(withOpenConversation(LIST, { ...ANA })).toBe(LIST);
  });

  it("sem Conversa aberta, devolve a lista da API", () => {
    expect(withOpenConversation(LIST, null)).toBe(LIST);
  });

  it("na lista vazia, a Conversa aberta é a única", () => {
    expect(withOpenConversation([], ANA)).toEqual([ANA]);
  });
});
