"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useSWRInfinite from "swr/infinite";
import { listHistoryPage } from "../actions/list-history-page";
import { useRealtime } from "../components/realtime-provider";
import { withOlderPage, withServerPage, type HistoryPage } from "../utils/history-merge";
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
 *
 * A página anterior é lida pela Server Action e acrescentada às páginas do cache, sem o `setSize`:
 * ele montaria as páginas de novo pelo cache de cada uma, e a mais recente, que veio do Server
 * Component, seria lida de novo e perderia os itens do tempo real.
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
  const [older, setOlder] = useState<OlderPageState>("idle");
  const isLoadingOlder = useRef(false);
  const loadOlder = useCallback(
    (before: string) => {
      if (isLoadingOlder.current) {
        return;
      }
      isLoadingOlder.current = true;
      setOlder("loading");
      listHistoryPage(conversationId, before, returnPath)
        .then((result) => {
          if (result.status !== "ok") {
            throw new Error("A Conversa não foi encontrada.");
          }
          void mutate((current) => withOlderPage(current, before, result), { revalidate: false });
          setOlder("idle");
        })
        .catch(() => setOlder("failed"))
        .finally(() => {
          isLoadingOlder.current = false;
        });
    },
    [conversationId, returnPath, mutate],
  );
  // Só os campos que a lista usa: ler os outros getters do SWR faria a lista renderizar a cada mudança deles.
  return { data: response.data, mutate, older, loadOlder };
}

/** A leitura da página anterior: nenhuma em curso, em curso ou a última falhou. */
export type OlderPageState = "idle" | "loading" | "failed";
