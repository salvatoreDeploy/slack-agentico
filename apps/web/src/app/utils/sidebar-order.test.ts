import { describe, expect, it } from "vitest";
import type { Channel, DirectConversationListItem } from "../services/chat-api";
import { withChannel, withDirectConversation, withOpenConversation } from "./sidebar-order";

function channel(name: string): Channel {
  return { id: `c-${name}`, name, description: null, type: "public_channel" };
}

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

// O Canal que chega pelo tempo real entra na posição da ordem da API, byte a byte (LLD, "Índice das
// rotas"). Os nomes são os do teste da ordem na API (test/channels.e2e-spec.ts).
describe("withChannel", () => {
  it.each([
    ["o hífen antes dos dígitos", ["ordem2", "ordema"], "ordem-b", ["ordem-b", "ordem2", "ordema"]],
    ["os dígitos antes das letras", ["ordem-b", "ordema"], "ordem2", ["ordem-b", "ordem2", "ordema"]],
    ["as letras no fim", ["ordem-b", "ordem2"], "ordema", ["ordem-b", "ordem2", "ordema"]],
    ["o nome mais curto antes", ["geral-2"], "geral", ["geral", "geral-2"]],
  ])("acrescenta o Canal na posição da ordem de nome, byte a byte: %s", (_case, names, added, expected) => {
    expect(withChannel(names.map(channel), channel(added)).map(({ name }) => name)).toEqual(expected);
  });

  it("ignora a Conversa que já está na lista", () => {
    const list = [channel("geral"), channel("vendas")];

    expect(withChannel(list, { ...channel("vendas") })).toBe(list);
  });
});

describe("withDirectConversation", () => {
  it("acrescenta a Conversa direta pela ordem da lista", () => {
    const list = [item("ana", "Ana Lima"), item("zeca", "Zeca Dias")];

    expect(withDirectConversation(list, item("bia", "Bia Costa")).map(({ id }) => id)).toEqual([
      "ana",
      "bia",
      "zeca",
    ]);
  });

  it("ignora a Conversa que já está na lista", () => {
    const list = [item("ana", "Ana Lima")];

    expect(withDirectConversation(list, item("ana", "Ana Lima"))).toBe(list);
  });
});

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
