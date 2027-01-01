"use server";

import { getConversation } from "../services/chat-api";
import { readWithSession } from "../utils/read-with-session";

/**
 * A contagem de Participantes da Conversa, lida no cliente para o cache do SWR, na revalidação de
 * depois de uma queda (LLD, "Leituras e tempo real"). Um 401 manda para Entrar com o `voltar` de quem
 * chama; a Conversa que não está mais acessível, uma falha de rede ou um 5xx lançam o erro, que o SWR
 * guarda, e a contagem fica como estava.
 */
export async function readParticipantCount(conversationId: string, returnPath: string): Promise<number> {
  const result = await readWithSession(returnPath, (token) => getConversation(token, conversationId));
  if (result.status !== "ok") {
    throw new Error("A Conversa não foi encontrada.");
  }
  return result.conversation.participant_count;
}
