import { unstable_serialize } from "swr/infinite";
import type { HistoryPage } from "./history-merge";

/**
 * As chaves do cache do SWR das leituras que o tempo real altera (spec da F05, "BFF e telas"). Ficam
 * num módulo só, para quem aplica um evento ao cache usar a mesma chave de quem lê.
 */

/** A lista de Canais da barra lateral. */
export const CHANNELS_KEY = ["channels"] as const;

/** A lista de Conversas diretas da barra lateral. */
export const DIRECT_CONVERSATIONS_KEY = ["direct-conversations"] as const;

const PARTICIPANT_COUNT = "participant-count";

/** A contagem de Participantes do Canal privado, no cabeçalho. */
export function participantCountKey(conversationId: string) {
  return [PARTICIPANT_COUNT, conversationId] as const;
}

/** Se a chave é a de uma contagem de Participantes, para revalidar todas de uma vez. */
export function isParticipantCountKey(key: unknown): boolean {
  return Array.isArray(key) && key[0] === PARTICIPANT_COUNT;
}

/**
 * Os Avisos de digitando de uma Conversa, que só os eventos escrevem: sem leitura no servidor e fora
 * da revalidação do `lost` (LLD, "Leituras e tempo real").
 */
export function typingKey(conversationId: string) {
  return ["typing", conversationId] as const;
}

/** Uma página do Histórico de uma Conversa: a mais recente sem `before`, ou a anterior a esse id. */
export function historyPageKey(conversationId: string, before: string | null) {
  return ["history", conversationId, before] as const;
}

/**
 * As chaves das páginas do Histórico, para a paginação infinita: a mais recente primeiro, e cada uma
 * depois a anterior ao item mais antigo da última, até a que vem com `has_more: false`.
 */
export function historyKeyLoader(conversationId: string) {
  return (index: number, previous: HistoryPage | null) => {
    if (index === 0) {
      return historyPageKey(conversationId, null);
    }
    const oldest = previous?.hasMore ? previous.messages[0] : undefined;
    return oldest ? historyPageKey(conversationId, oldest.id) : null;
  };
}

/** A chave em que o cache guarda as páginas do Histórico de uma Conversa, para o `mutate` global. */
export function historyCacheKey(conversationId: string): string {
  return unstable_serialize(historyKeyLoader(conversationId));
}
