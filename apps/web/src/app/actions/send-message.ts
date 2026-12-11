"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sendMessage as requestSendMessage, type Message } from "../services/chat-api";
import { safeReturnPath, signInPath } from "../utils/return-path";
import { sessionCookieOptions } from "../utils/session-cookie";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

export type SendMessageState = { status: "sent"; message: Message } | { status: "failed" };

/**
 * Envia uma Mensagem pelo composer, no Canal ou na Conversa direta (spec da F02, "Envio
 * otimista"). Um 401 apaga o cookie e manda para Entrar com o `voltar` da Conversa, que vem de quem
 * chama e passa pela conferência de "Sessão no cliente" (LLD). Com `revalidateSidebar`, a primeira
 * Mensagem numa Conversa direta que a barra lateral ainda não lista revalida a casca, e a linha
 * passa a vir da API (spec da F04, "Barra lateral").
 */
export async function sendMessage(
  conversationId: string,
  clientMessageId: string,
  body: string,
  returnPath: string,
  revalidateSidebar = false,
): Promise<SendMessageState> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const result = token
    ? await requestSendMessage(token, conversationId, clientMessageId, body)
    : ({ status: "unauthenticated" } as const);
  if (result.status === "unauthenticated") {
    cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    redirect(signInPath(safeReturnPath(returnPath)));
  }
  if (result.status === "sent" && revalidateSidebar) {
    revalidatePath("/", "layout");
  }
  return result;
}
