"use client";

import type {
  ChatEvent,
  ClientEvents,
  ConnectionRefusal,
  EventName,
  HandshakeAuth,
  SyncName,
  SyncPayload,
} from "chat-events";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useSWRConfig, type ScopedMutator } from "swr";
import type { Channel, DirectConversationListItem } from "../services/chat-api";
import { withConfirmed, type HistoryPage } from "../utils/history-merge";
import { RealtimeSync } from "../utils/realtime-sync";
import { expiredSessionPath } from "../utils/return-path";
import { withChannel, withDirectConversation } from "../utils/sidebar-order";
import {
  CHANNELS_KEY,
  DIRECT_CONVERSATIONS_KEY,
  historyCacheKey,
  isParticipantCountKey,
  participantCountKey,
  typingKey,
} from "../utils/swr-keys";
import { withoutTyping, withTyping, type TypingEntry } from "../utils/typing";

/** O nome em que todo evento do tempo real chega (LLD, "Tempo real"). */
const EVENT_NAME: EventName = "event";

/** O nome da resposta do servidor a cada conexão (LLD, "Interfaces"). */
const SYNC_NAME: SyncName = "sync";

/** A recusa do handshake por Sessão inválida, a única que é fim da Sessão. */
const UNAUTHENTICATED: ConnectionRefusal = "unauthenticated";

/** `espera da faixa de conexão`: 2 s de conexão caída (LLD, "Valores e configuração"). */
const CONNECTION_BANNER_DELAY_MS = 2_000;

interface RealtimeActions {
  /** Fecha a conexão desta aba, como antes de sair, para o `session.ended` não levar a Entrar. */
  close: () => void;
  /**
   * Assina a revalidação de quando o servidor não sabe o que a aba perdeu (o `lost`), para quem
   * guarda o que as chaves da barra lateral não cobrem, como o Histórico. Devolve como cancelar.
   */
  onLost: (listener: () => void) => () => void;
  /**
   * Emite o Aviso de digitando da Conversa (spec da F05, "Aviso de digitando"). Com a conexão caída,
   * a emissão se perde, em vez de chegar velha na reconexão.
   */
  emitTyping: (conversationId: string) => void;
  /** Emite o fim do Aviso de digitando da Conversa, como o `emitTyping`. */
  emitTypingStopped: (conversationId: string) => void;
}

const RealtimeContext = createContext<RealtimeActions | null>(null);

/** Se a conexão está caída há a `espera da faixa de conexão`. */
const RealtimeDownContext = createContext(false);

/**
 * A Sessão acabou: a página vai, por navegação completa, ao Route Handler que confere a Sessão de
 * novo, apaga o cookie e manda para Entrar com a página atual no `voltar` (LLD, "Sessão no
 * cliente").
 */
function goToExpiredSession(): void {
  window.location.assign(expiredSessionPath(window.location.pathname + window.location.search));
}

/** Muda os Avisos de digitando de uma Conversa no cache. */
function mutateTyping(
  mutate: ScopedMutator,
  conversationId: string,
  change: (list: TypingEntry[]) => TypingEntry[],
): void {
  void mutate<TypingEntry[]>(typingKey(conversationId), (list) => change(list ?? []), { revalidate: false });
}

/** Aplica um evento ao cache do SWR, sem nova leitura. */
function applyEvent(mutate: ScopedMutator, event: ChatEvent): void {
  if (event.type === "typing.started") {
    const { conversation_id, person } = event.data;
    mutateTyping(mutate, conversation_id, (list) => withTyping(list, person, Date.now()));
  } else if (event.type === "typing.stopped") {
    const { conversation_id, person_id } = event.data;
    mutateTyping(mutate, conversation_id, (list) => withoutTyping(list, person_id));
  } else if (event.type === "history.item_added") {
    const { conversation_id, item } = event.data;
    void mutate<HistoryPage[]>(historyCacheKey(conversation_id), (pages) => withConfirmed(pages, item), {
      revalidate: false,
    });
    // A Mensagem de quem escrevia encerra o aviso dela.
    if (item.kind === "text") {
      mutateTyping(mutate, conversation_id, (list) => withoutTyping(list, item.author.id));
    }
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
}

/**
 * A conexão do tempo real da casca: abre o WebSocket direto na API do chat, com o cookie de sessão,
 * e aplica cada evento ao cache do SWR, sem nova leitura (spec da F05, "BFF e telas"): a Mensagem e o
 * Aviso no Histórico, a Conversa nova na barra lateral e a contagem de Participantes.
 *
 * Cada conexão informa o último evento aplicado e espera o `sync`, pela `RealtimeSync`: o `replay`
 * entra antes dos eventos que chegaram enquanto isso, e o `lost` revalida as listas da barra lateral,
 * a contagem e, por quem assina o `onLost`, o Histórico (LLD, "Leituras e tempo real"). A primeira
 * conexão da aba responde `lost`, e a mesma revalidação cobre o intervalo entre a página carregar e a
 * conexão abrir.
 *
 * O `session.ended` e a conexão recusada com `unauthenticated` levam a Entrar ("Fim da Sessão"). Fica
 * dentro do `SwrProvider`, para escrever no cache da casca, e fecha a conexão quando a casca sai.
 */
export function RealtimeProvider({ url, children }: { url: string; children: ReactNode }) {
  const { mutate } = useSWRConfig();
  const socketRef = useRef<Socket<object, ClientEvents> | null>(null);
  const lostListeners = useRef(new Set<() => void>());
  const [isDown, setIsDown] = useState(false);

  useEffect(() => {
    const sync = new RealtimeSync({
      apply: (event) => applyEvent(mutate, event),
      revalidate: () => {
        void mutate(CHANNELS_KEY);
        void mutate(DIRECT_CONVERSATIONS_KEY);
        void mutate(isParticipantCountKey);
        lostListeners.current.forEach((listener) => listener());
      },
    });
    // A cada tentativa, o handshake leva o último evento aplicado.
    const auth = (send: (data: HandshakeAuth) => void) =>
      send(sync.lastEventId === null ? {} : { last_event_id: sync.lastEventId });
    const socket = io(url, { withCredentials: true, auth });
    socketRef.current = socket;

    // A faixa aparece quando a conexão fica caída pela espera, também na primeira, que não abre.
    let downTimer: ReturnType<typeof setTimeout> | undefined;
    const waitForDown = () => {
      clearTimeout(downTimer);
      downTimer = setTimeout(() => setIsDown(true), CONNECTION_BANNER_DELAY_MS);
    };
    waitForDown();
    socket.on("connect", () => {
      clearTimeout(downTimer);
      setIsDown(false);
      sync.connected();
    });
    socket.on("disconnect", waitForDown);
    socket.on(SYNC_NAME, (payload: SyncPayload) => sync.synced(payload));
    socket.on(EVENT_NAME, (event: ChatEvent) => sync.receive(event));
    // Só a Sessão inválida leva a Entrar. A recusa `connection_refused` (origem errada, erro
    // inesperado) deixa a página sem o tempo real, e a faixa na tela, porque levar a Entrar a faria
    // voltar e ser recusada de novo, sem fim; um erro de rede segue a reconexão automática do Socket.IO.
    socket.on("connect_error", (error) => {
      if (error.message === UNAUTHENTICATED) {
        goToExpiredSession();
      }
    });
    return () => {
      clearTimeout(downTimer);
      socket.close();
      socketRef.current = null;
    };
  }, [url, mutate]);

  const actions = useMemo<RealtimeActions>(
    () => ({
      close: () => socketRef.current?.close(),
      onLost: (listener) => {
        lostListeners.current.add(listener);
        return () => lostListeners.current.delete(listener);
      },
      emitTyping: (conversationId) => socketRef.current?.volatile.emit("typing", { conversation_id: conversationId }),
      emitTypingStopped: (conversationId) =>
        socketRef.current?.volatile.emit("typing_stopped", { conversation_id: conversationId }),
    }),
    [],
  );

  return (
    <RealtimeContext.Provider value={actions}>
      <RealtimeDownContext.Provider value={isDown}>{children}</RealtimeDownContext.Provider>
    </RealtimeContext.Provider>
  );
}

/** As ações da conexão do tempo real da casca. */
export function useRealtime(): RealtimeActions {
  const actions = useContext(RealtimeContext);
  if (!actions) {
    throw new Error("useRealtime fora do RealtimeProvider.");
  }
  return actions;
}

/** Se a conexão do tempo real está caída há a `espera da faixa de conexão`. */
export function useIsRealtimeDown(): boolean {
  return useContext(RealtimeDownContext);
}
