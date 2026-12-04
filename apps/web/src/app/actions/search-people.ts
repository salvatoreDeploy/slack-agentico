"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { searchPeople as requestSearchPeople, type PersonSearchResult } from "../services/chat-api";
import { channelPath } from "../utils/conversation-path";
import { signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type SearchPeopleState = { status: "ok"; people: PersonSearchResult[] } | { status: "failed" };

/**
 * A busca de Pessoas do diálogo "Convidar pessoas" (spec da F03, "BFF e telas"). Só lê: não
 * revalida a página. Um 401 apaga o cookie e manda para Entrar com o `voltar` do Canal (LLD,
 * "Sessão no cliente").
 */
export async function searchPeople(conversationId: string, term: string): Promise<SearchPeopleState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await requestSearchPeople(token, conversationId, term)
    : ({ status: "unauthenticated" } as const);
  switch (result.status) {
    case "ok":
      return result;
    case "unauthenticated":
      cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
      redirect(signInPath(channelPath(conversationId)));
    case "unavailable":
      return { status: "failed" };
  }
}
