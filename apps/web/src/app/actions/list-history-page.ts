"use server";

import { listMessages, type MessagePageResult } from "../services/chat-api";
import { readWithSession } from "../utils/read-with-session";

export type ListHistoryPageState = Exclude<MessagePageResult, { status: "unauthenticated" }>;

/**
 * Lê uma página do Histórico no cliente, para o cache do SWR (spec da F05, "BFF e telas"): a mais
 * recente sem `before`, ou a anterior a esse id. Só lê: não revalida a página. Um 401 manda para
 * Entrar com o `voltar` de quem chama; uma falha de rede ou um 5xx lança o erro, que o SWR guarda.
 */
export async function listHistoryPage(
  conversationId: string,
  before: string | null,
  returnPath: string,
): Promise<ListHistoryPageState> {
  return readWithSession(returnPath, (token) => listMessages(token, conversationId, before ?? undefined));
}
