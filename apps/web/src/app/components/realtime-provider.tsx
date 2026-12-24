"use client";

import type { ChatEvent, EventName } from "chat-events";
import { useEffect } from "react";
import { io } from "socket.io-client";
import { useSWRConfig } from "swr";
import { withConfirmed, type HistoryPage } from "../utils/history-merge";
import { historyCacheKey } from "../utils/swr-keys";

/** O nome em que todo evento do tempo real chega (LLD, "Tempo real"). */
const EVENT_NAME: EventName = "event";

/**
 * A conexão do tempo real da casca: abre o WebSocket direto na API do chat, com o cookie de sessão,
 * e aplica cada evento ao cache do SWR, sem nova leitura (spec da F05, "BFF e telas"). Fica dentro
 * do `SwrProvider`, para escrever no cache da casca, e fecha a conexão quando a casca sai.
 */
export function RealtimeProvider({ url }: { url: string }) {
  const { mutate } = useSWRConfig();

  useEffect(() => {
    const socket = io(url, { withCredentials: true });
    socket.on(EVENT_NAME, (event: ChatEvent) => {
      if (event.type === "history.item_added") {
        const { conversation_id, item } = event.data;
        void mutate<HistoryPage[]>(historyCacheKey(conversation_id), (pages) => withConfirmed(pages, item), {
          revalidate: false,
        });
      }
    });
    return () => {
      socket.close();
    };
  }, [url, mutate]);

  return null;
}
