"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listMessages, type HistoryItem } from "../services/chat-api";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type ListHistoryPageState = { status: "ok"; messages: HistoryItem[]; hasMore: boolean } | { status: "not_found" };

/**
 * Lê uma página do Histórico no cliente, para o cache do SWR (spec da F05, "BFF e telas"): a mais
 * recente sem `before`, ou a anterior a esse id. Só lê: não revalida a página. Um 401 apaga o cookie e
 * manda para Entrar com o `voltar` de quem chama, conferido como em "Sessão no cliente" (LLD). Uma
 * falha de rede ou um 5xx lança o erro, que o SWR guarda.
 */
export async function listHistoryPage(
  conversationId: string,
  before: string | null,
  returnPath: string,
): Promise<ListHistoryPageState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await listMessages(token, conversationId, before ?? undefined)
    : ({ status: "unauthenticated" } as const);
  if (result.status === "unauthenticated") {
    cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    redirect(signInPath(safeReturnPath(returnPath)));
  }
  return result;
}
