"use server";

import {
  listChannels,
  listDirectConversations,
  type Channel,
  type DirectConversationListItem,
} from "../services/chat-api";
import { readWithSession } from "../utils/read-with-session";

/**
 * Os Canais da barra lateral, lidos no cliente para o cache do SWR (spec da F05, "BFF e telas"). Um
 * 401 manda para Entrar com o `voltar` de quem chama; uma falha de rede ou um 5xx lança o erro, que o
 * SWR guarda.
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
