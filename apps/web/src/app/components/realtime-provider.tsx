"use client";

import type { ChatEvent, ConnectionRefusal, EventName } from "chat-events";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useSWRConfig } from "swr";
import type { Channel, DirectConversationListItem } from "../services/chat-api";
import { withConfirmed, type HistoryPage } from "../utils/history-merge";
import { expiredSessionPath } from "../utils/return-path";
import { withChannel, withDirectConversation } from "../utils/sidebar-order";
import { CHANNELS_KEY, DIRECT_CONVERSATIONS_KEY, historyCacheKey, participantCountKey } from "../utils/swr-keys";

/** O nome em que todo evento do tempo real chega (LLD, "Tempo real"). */
const EVENT_NAME: EventName = "event";

/** A recusa do handshake por Sessão inválida, a única que é fim da Sessão. */
const UNAUTHENTICATED: ConnectionRefusal = "unauthenticated";

interface RealtimeActions {
  /** Fecha a conexão desta aba, como antes de sair, para o `session.ended` não levar a Entrar. */
  close: () => void;
}

const RealtimeContext = createContext<RealtimeActions | null>(null);

/**
 * A Sessão acabou: a página vai, por navegação completa, ao Route Handler que confere a Sessão de
 * novo, apaga o cookie e manda para Entrar com a página atual no `voltar` (LLD, "Sessão no
 * cliente").
 */
function goToExpiredSession(): void {
  window.location.assign(expiredSessionPath(window.location.pathname + window.location.search));
}

/**
 * A conexão do tempo real da casca: abre o WebSocket direto na API do chat, com o cookie de sessão,
 * e aplica cada evento ao cache do SWR, sem nova leitura (spec da F05, "BFF e telas"): a Mensagem e o
 * Aviso no Histórico, a Conversa nova na barra lateral e a contagem de Participantes. O
 * `session.ended` e a conexão recusada com `unauthenticated` levam a Entrar ("Fim da Sessão"). Fica
 * dentro do `SwrProvider`, para escrever no cache da casca, e fecha a conexão quando a casca sai.
 */
export function RealtimeProvider({ url, children }: { url: string; children: ReactNode }) {
  const { mutate } = useSWRConfig();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(url, { withCredentials: true });
    socketRef.current = socket;
    socket.on(EVENT_NAME, (event: ChatEvent) => {
      if (event.type === "history.item_added") {
        const { conversation_id, item } = event.data;
        void mutate<HistoryPage[]>(historyCacheKey(conversation_id), (pages) => withConfirmed(pages, item), {
          revalidate: false,
        });
      } else if (event.type === "conversation.added") {
        // A lista fica como está se ainda não está no cache: a barra lateral a grava ao montar.
        const { conversation } = event.data;
        if ("type" in conversation) {
          void mutate<Channel[]>(CHANNELS_KEY, (list) => list && withChannel(list, conversation), {
            revalidate: false,
          });
        } else {
          void mutate<DirectConversationListItem[]>(
            DIRECT_CONVERSATIONS_KEY,
            (list) => list && withDirectConversation(list, conversation),
            { revalidate: false },
          );
        }
      } else if (event.type === "conversation.participant_count_changed") {
        const { conversation_id, participant_count } = event.data;
        void mutate(participantCountKey(conversation_id), participant_count, { revalidate: false });
      } else if (event.type === "session.ended") {
        goToExpiredSession();
      }
    });
    // Só a Sessão inválida leva a Entrar. A recusa `connection_refused` (origem errada, erro
    // inesperado) deixa a página sem o tempo real, porque levar a Entrar a faria voltar e ser recusada
    // de novo, sem fim; um erro de rede segue a reconexão automática do Socket.IO.
    socket.on("connect_error", (error) => {
      if (error.message === UNAUTHENTICATED) {
        goToExpiredSession();
      }
    });
    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [url, mutate]);

  const actions = useMemo<RealtimeActions>(() => ({ close: () => socketRef.current?.close() }), []);

  return <RealtimeContext.Provider value={actions}>{children}</RealtimeContext.Provider>;
}

/** As ações da conexão do tempo real da casca. */
export function useRealtime(): RealtimeActions {
  const actions = useContext(RealtimeContext);
  if (!actions) {
    throw new Error("useRealtime fora do RealtimeProvider.");
  }
  return actions;
}
