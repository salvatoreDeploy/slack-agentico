import { describe, expect, it } from "vitest";
import type { HistoryItem, InviteNotice, Message } from "../services/chat-api";
import { mergeHistory, withConfirmed, withServerPage, type HistoryPage } from "./history-merge";

const ANA = { id: "p-ana", name: "Ana Lima", username: "ana" };

/** Uma Mensagem de Ana; o `id` em UUID v7 ordena pela hora de recebimento. */
function message(id: string, clientMessageId = `c-${id}`): Message {
  return {
    id,
    conversation_id: "conv",
    kind: "text",
    client_message_id: clientMessageId,
    author: ANA,
    body: `texto ${id}`,
    created_at: "2026-12-24T10:00:00.000Z",
  };
}

function notice(id: string): InviteNotice {
  return { id, conversation_id: "conv", kind: "invite", created_at: "2026-12-24T10:00:00.000Z", actor: ANA, invitees: [] };
}

function ids(listed: { item: HistoryItem }[]): string[] {
  return listed.map(({ item }) => item.id);
}

// A junção do Histórico (spec da F05, "BFF e telas", "Juntar o Histórico").
describe("mergeHistory", () => {
  it("mostra uma vez só o item repetido em duas páginas", () => {
    const listed = mergeHistory([[message("0002"), notice("0003")], [message("0001"), message("0002"), notice("0003")]], []);
    expect(ids(listed)).toEqual(["0001", "0002", "0003"]);
  });

  it("ordena os confirmados pelo id, mesmo com as páginas fora de ordem", () => {
    const listed = mergeHistory([[message("0005"), message("0004")], [message("0002"), notice("0003")]], []);
    expect(ids(listed)).toEqual(["0002", "0003", "0004", "0005"]);
  });

  it("deixa as Mensagens enviando e com falha no fim, na ordem de envio", () => {
    const listed = mergeHistory(
      [[message("0001"), message("0009")]],
      [
        { message: message("p-b"), status: "failed" },
        { message: message("p-a"), status: "sending" },
      ],
    );
    expect(listed.map(({ item, status }) => `${item.id}:${status}`)).toEqual([
      "0001:sent",
      "0009:sent",
      "p-b:failed",
      "p-a:sending",
    ]);
  });

  it("tira a Mensagem pendente que já veio confirmada pelo servidor", () => {
    const listed = mergeHistory([[message("0001"), message("0002", "c-pendente")]], [
      { message: message("c-pendente", "c-pendente"), status: "sending" },
    ]);
    expect(listed.map(({ item, status }) => `${item.id}:${status}`)).toEqual(["0001:sent", "0002:sent"]);
  });

  it("põe no lugar do id a Mensagem que a nova tentativa devolveu já gravada", () => {
    // O servidor gravou a Mensagem na primeira vez (0002), e a resposta se perdeu (história 15).
    const listed = mergeHistory([[message("0002", "c-retry"), message("0001"), message("0003")]], []);
    expect(ids(listed)).toEqual(["0001", "0002", "0003"]);
  });
});

function page(items: HistoryItem[], hasMore = true): HistoryPage {
  return { messages: items, hasMore };
}

// A leitura nova do servidor no cache (spec da F05, "BFF e telas").
describe("withServerPage", () => {
  it("põe a página do servidor no lugar da mais recente, com as anteriores atrás", () => {
    const cached = [page([message("0004"), message("0005")]), page([message("0001"), message("0003")])];
    const pages = withServerPage(cached, page([message("0004"), message("0005"), notice("0006")]));
    expect(pages.map(({ messages }) => messages.map(({ id }) => id))).toEqual([
      ["0004", "0005", "0006"],
      ["0001", "0003"],
    ]);
  });

  it("mantém a Mensagem confirmada depois da leitura do servidor", () => {
    // A página do servidor foi lida antes de a Mensagem 0007 ser gravada.
    const cached = [page([message("0005"), message("0007")])];
    const pages = withServerPage(cached, page([message("0005"), notice("0006")]));
    expect(pages[0].messages.map(({ id }) => id)).toEqual(["0005", "0006", "0007"]);
  });

  it("com páginas anteriores no cache, mantém os itens da mais recente anteriores à leitura", () => {
    // O cache tem 0003 a 0004 e, atrás, 0001 a 0002; a leitura nova começa em 0004, e o 0003 não
    // está em nenhuma página do servidor já lida.
    const cached = [page([message("0003"), message("0004")]), page([message("0001"), message("0002")])];

    const pages = withServerPage(cached, page([message("0004"), message("0005")]));

    expect(pages.map(({ messages }) => messages.map(({ id }) => id))).toEqual([
      ["0003", "0004", "0005"],
      ["0001", "0002"],
    ]);
  });

  it("com o cache vazio, a página do servidor é a única", () => {
    expect(withServerPage(undefined, page([message("0001")], false))).toEqual([page([message("0001")], false)]);
  });
});

// O item confirmado chega pela resposta do envio e pelo evento do tempo real (spec da F05).
describe("withConfirmed", () => {
  it("põe o item novo na página mais recente", () => {
    const pages = [page([message("0002")]), page([message("0001")], false)];

    const result = withConfirmed(pages, message("0003"));

    expect(result?.map(({ messages }) => messages.map(({ id }) => id))).toEqual([["0002", "0003"], ["0001"]]);
  });

  it("não repete o item que uma página já tem, pela identidade", () => {
    const pages = [page([message("0002", "c-ja")]), page([message("0001")], false)];

    const result = withConfirmed(pages, message("0002", "c-ja"));

    expect(result).toBe(pages);
  });
});
