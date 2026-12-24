"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  listChannels,
  listDirectConversations,
  type Channel,
  type DirectConversationListItem,
} from "../services/chat-api";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

/**
 * A leitura de uma lista da barra lateral pela Sessão do cookie. Um 401 apaga o cookie e manda para
 * Entrar com o `voltar` de quem chama, conferido como em "Sessão no cliente" (LLD).
 */
async function readWithSession<T>(
  returnPath: string,
  read: (token: string) => Promise<{ status: "ok" } & T | { status: "unauthenticated" }>,
): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token ? await read(token) : ({ status: "unauthenticated" } as const);
  if (result.status === "unauthenticated") {
    cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    redirect(signInPath(safeReturnPath(returnPath)));
  }
  return result;
}

/**
 * Os Canais da barra lateral, lidos no cliente para o cache do SWR (spec da F05, "BFF e telas"). Uma
 * falha de rede ou um 5xx lança o erro, que o SWR guarda.
 */
export async function listChannelsForSidebar(returnPath: string): Promise<Channel[]> {
  const { channels } = await readWithSession(returnPath, listChannels);
  return channels;
}

/** As Conversas diretas da barra lateral, lidas no cliente para o cache do SWR, como os Canais. */
export async function listDirectConversationsForSidebar(returnPath: string): Promise<DirectConversationListItem[]> {
  const { directConversations } = await readWithSession(returnPath, listDirectConversations);
  return directConversations;
}
