"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { openDirectConversation as requestOpenDirectConversation } from "../services/chat-api";
import { directConversationPath } from "../utils/conversation-path";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type OpenDirectConversationState = { status: "failed" };

/**
 * Abre a Conversa direta com a Pessoa, a que já existe ou uma nova, e leva a ela (spec da F04,
 * "Chamadas"). Serve a "Nova conversa" e, na tarefa do perfil, a "Enviar mensagem". Só devolve na
 * falha, que a tela mostra. Um 401 apaga o cookie e manda para Entrar com o `voltar` da página de
 * quem chama, conferido como em "Sessão no cliente" (LLD).
 */
export async function openDirectConversation(
  personId: string,
  returnPath: string,
): Promise<OpenDirectConversationState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await requestOpenDirectConversation(token, personId)
    : ({ status: "unauthenticated" } as const);
  switch (result.status) {
    case "opened":
      redirect(directConversationPath(result.conversation.id));
    case "unauthenticated":
      cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
      redirect(signInPath(safeReturnPath(returnPath)));
    case "failed":
      return result;
  }
}
