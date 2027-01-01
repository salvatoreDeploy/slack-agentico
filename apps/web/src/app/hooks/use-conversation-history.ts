"use client";

import { useCallback, useEffect } from "react";
import useSWRInfinite from "swr/infinite";
import { listHistoryPage } from "../actions/list-history-page";
import { useRealtime } from "../components/realtime-provider";
import { withServerPage, type HistoryPage } from "../utils/history-merge";
import { historyKeyLoader } from "../utils/swr-keys";
import { useSeedFromServer } from "./use-seed-from-server";

/**
 * As páginas do Histórico de uma Conversa no cache do SWR, pela paginação infinita, com a página
 * mais recente do Server Component como dado inicial (spec da F05, "BFF e telas"). Cada leitura nova
 * do servidor (abrir a Conversa de novo, o `revalidatePath` do Convite) substitui a página mais
 * recente do cache, sem nova requisição; as anteriores ficam.
 *
 * Quando o tempo real não sabe o que a aba perdeu (o `lost`), a primeira página é lida de novo e toma
 * o lugar das páginas do cache, com os itens confirmados depois da leitura, e as anteriores saem
 * (LLD, "Leituras e tempo real").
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
  const { onLost } = useRealtime();
  useEffect(
    () =>
      onLost(() => {
        // Numa falha da leitura, o Histórico fica como está. As páginas anteriores saem só dos dados,
        // sem o `setSize`, que os montaria de novo pelo cache de cada página, sem os itens do tempo
        // real, e pediria outra leitura; uma página que faltar vem na próxima revalidação.
        void listHistoryPage(conversationId, null, returnPath)
          .then((result) => {
            if (result.status !== "ok") {
              return;
            }
            void mutate((current) => withServerPage(current?.slice(0, 1), result), { revalidate: false });
          })
          .catch(() => undefined);
      }),
    [onLost, conversationId, returnPath, mutate],
  );
  return response;
}
