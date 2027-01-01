import { describe, expect, it } from "vitest";
import type { Channel, DirectConversationListItem } from "../services/chat-api";
import { withChannel, withDirectConversation } from "./sidebar-order";

function channel(name: string): Channel {
  return { id: `c-${name}`, name, description: null, type: "public_channel" };
}

function direct(id: string, name: string): DirectConversationListItem {
  return { id, is_self: false, counterpart: { id: `p-${id}`, name, username: name.toLowerCase() } };
}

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
    const list = [direct("ana", "Ana Lima"), direct("zeca", "Zeca Dias")];

    expect(withDirectConversation(list, direct("bia", "Bia Costa")).map(({ id }) => id)).toEqual([
      "ana",
      "bia",
      "zeca",
    ]);
  });

  it("ignora a Conversa que já está na lista", () => {
    const list = [direct("ana", "Ana Lima")];

    expect(withDirectConversation(list, direct("ana", "Ana Lima"))).toBe(list);
  });
});
