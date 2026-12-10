"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { searchPeople as requestSearchPeople, type PersonSearchResult } from "../services/chat-api";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type SearchPeopleState = { status: "ok"; people: PersonSearchResult[] } | { status: "failed" };

/**
 * A busca de Pessoas: a do diálogo "Convidar pessoas", com o Canal (spec da F03, "BFF e telas"), e
 * a de "Nova conversa", sem ele, no Workspace todo (spec da F04). Só lê: não revalida a página. Um
 * 401 apaga o cookie e manda para Entrar com o `voltar` da página de quem chama, conferido como em
 * "Sessão no cliente" (LLD).
 */
export async function searchPeople(
  term: string,
  conversationId: string | null,
  returnPath: string,
): Promise<SearchPeopleState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await requestSearchPeople(token, term, conversationId)
    : ({ status: "unauthenticated" } as const);
  switch (result.status) {
    case "ok":
      return result;
    case "unauthenticated":
      cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
      redirect(signInPath(safeReturnPath(returnPath)));
    case "unavailable":
      return { status: "failed" };
  }
}
