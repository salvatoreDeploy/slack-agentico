"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { invitePeople as requestInvitePeople } from "../services/chat-api";
import { channelPath } from "../utils/conversation-path";
import { signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type InvitePeopleState = { status: "invited" } | { status: "failed" };

/**
 * O Convite do diálogo "Convidar pessoas" (spec da F03, "BFF e telas"). No sucesso, revalida o
 * caminho do Canal: a página relida traz o Aviso no histórico, a contagem e a lista novos. Um 401
 * apaga o cookie e manda para Entrar com o `voltar` do Canal (LLD, "Sessão no cliente").
 */
export async function invitePeople(conversationId: string, personIds: string[]): Promise<InvitePeopleState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await requestInvitePeople(token, conversationId, personIds)
    : ({ status: "unauthenticated" } as const);
  switch (result.status) {
    case "invited":
      revalidatePath(channelPath(conversationId));
      return result;
    case "unauthenticated":
      cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
      redirect(signInPath(channelPath(conversationId)));
    case "failed":
      return result;
  }
}
