/**
 * As chaves do cache do SWR das leituras que o tempo real altera (spec da F05, "BFF e telas"). Ficam
 * num módulo só, para quem aplica um evento ao cache usar a mesma chave de quem lê.
 */

/** A lista de Canais da barra lateral. */
export const CHANNELS_KEY = ["channels"] as const;

/** A lista de Conversas diretas da barra lateral. */
export const DIRECT_CONVERSATIONS_KEY = ["direct-conversations"] as const;

/** Uma página do Histórico de uma Conversa: a mais recente sem `before`, ou a anterior a esse id. */
export function historyPageKey(conversationId: string, before: string | null) {
  return ["history", conversationId, before] as const;
}

export type HistoryPageKey = ReturnType<typeof historyPageKey>;
