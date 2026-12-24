"use client";

import { useCallback } from "react";
import useSWRInfinite from "swr/infinite";
import { listHistoryPage } from "../actions/list-history-page";
import { withServerPage, type HistoryPage } from "../utils/history-merge";
import { historyKeyLoader } from "../utils/swr-keys";
import { useSeedFromServer } from "./use-seed-from-server";

/**
 * As páginas do Histórico de uma Conversa no cache do SWR, pela paginação infinita, com a página
 * mais recente do Server Component como dado inicial (spec da F05, "BFF e telas"). Cada leitura nova
 * do servidor (abrir a Conversa de novo, o `revalidatePath` do Convite) substitui a página mais
 * recente do cache, sem nova requisição; as anteriores ficam.
 */
export function useConversationHistory(conversationId: string, initialPage: HistoryPage, returnPath: string) {
  const response = useSWRInfinite(
    historyKeyLoader(conversationId),
    async ([, id, before]): Promise<HistoryPage> => {
      const result = await listHistoryPage(id, before, returnPath);
      if (result.status !== "ok") {
        throw new Error("A Conversa não foi encontrada.");
      }
      return result;
    },
    { fallbackData: [initialPage], revalidateFirstPage: false },
  );
  const { mutate } = response;
  const seed = useCallback(
    (page: HistoryPage) => void mutate((current) => withServerPage(current, page), { revalidate: false }),
    [mutate],
  );
  useSeedFromServer(initialPage, seed);
  return response;
}
