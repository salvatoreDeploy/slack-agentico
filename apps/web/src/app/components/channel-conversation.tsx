"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import useSWRInfinite from "swr/infinite";
import { listHistoryPage } from "../actions/list-history-page";
import { sendMessage } from "../actions/send-message";
import { useIsClient } from "../hooks/use-is-client";
import type { HistoryItem, Message } from "../services/chat-api";
import { itemKey, mergeHistory, type PendingMessage } from "../utils/history-merge";
import { dayKey, dayLabel } from "../utils/message-time";
import { historyPageKey, type HistoryPageKey } from "../utils/swr-keys";
import { DayDivider } from "./day-divider";
import { InviteNoticeItem } from "./invite-notice-item";
import { MessageComposer } from "./message-composer";
import { MessageItem } from "./message-item";
import { useIsUnlistedDirectConversation } from "./open-direct-conversation-context";

/** Uma página do Histórico no cache do SWR, em ordem crescente. */
export interface HistoryPage {
  messages: HistoryItem[];
  hasMore: boolean;
}

/** Põe a Mensagem confirmada na página mais recente do cache; a junção a leva ao lugar do id dela. */
function withConfirmed(pages: HistoryPage[] | undefined, message: Message): HistoryPage[] | undefined {
  if (!pages || pages.length === 0) {
    return pages;
  }
  const [newest, ...older] = pages;
  return [{ ...newest, messages: [...newest.messages, message] }, ...older];
}

interface ChannelConversationProps {
  conversationId: string;
  /** O nome acessível da lista de Mensagens: "Mensagens de #geral". */
  listLabel: string;
  /** O texto do campo de Mensagem: "Mensagem para #geral". */
  placeholder: string;
  /** O endereço da Conversa, para o `voltar` de uma Sessão que venceu no envio. */
  returnPath: string;
  /** A Pessoa da Sessão, autora das Mensagens que ela envia. */
  author: Message["author"];
  /** A página mais recente do Histórico, lida pelo Server Component: o dado inicial do cache. */
  initialPage: HistoryPage;
  /** O começo da Conversa, mostrado acima da primeira Mensagem quando não há páginas anteriores. */
  intro: ReactNode;
  /**
   * O aviso da Conversa só para leitura, no lugar do campo de Mensagem, como na Conversa direta
   * encerrada (PRD da F04, H2).
   */
  closedNotice?: string;
}

/**
 * O histórico e o composer de uma Conversa, Canal ou Conversa direta (specs da F02, "BFF e telas", e
 * da F04). O Histórico vem do cache do SWR, pela paginação infinita, com a página mais recente do
 * servidor como dado inicial; as Mensagens desta aba ainda não confirmadas ficam no estado do
 * componente, e a junção das duas monta a lista (spec da F05, "Juntar o Histórico"). O Aviso no
 * histórico só vem do servidor e entra no separador de dia como qualquer item (spec da F03). O
 * horário e os separadores de dia só aparecem no navegador, que sabe o fuso.
 */
export function ChannelConversation({
  conversationId,
  listLabel,
  placeholder,
  returnPath,
  author,
  initialPage,
  intro,
  closedNotice,
}: ChannelConversationProps) {
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const isClient = useIsClient();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  // A primeira Mensagem da Conversa direta que a barra lateral ainda não lista revalida a casca.
  const revalidateSidebar = useIsUnlistedDirectConversation(conversationId);

  const { data: pages, mutate } = useSWRInfinite<HistoryPage, Error, (index: number, previous: HistoryPage | null) => HistoryPageKey | null>(
    (index, previous) => {
      if (index === 0) {
        return historyPageKey(conversationId, null);
      }
      const oldest = previous?.hasMore ? previous.messages[0] : undefined;
      return oldest ? historyPageKey(conversationId, oldest.id) : null;
    },
    async ([, id, before]) => {
      const result = await listHistoryPage(id, before, returnPath);
      if (result.status !== "ok") {
        throw new Error("A Conversa não foi encontrada.");
      }
      return { messages: result.messages, hasMore: result.hasMore };
    },
    { fallbackData: [initialPage], revalidateFirstPage: false },
  );

  // Cada leitura nova do servidor (abrir a Conversa de novo, o `revalidatePath` do Convite) substitui
  // a página mais recente do cache; as anteriores ficam (spec da F05, "BFF e telas").
  useEffect(() => {
    void mutate((current) => [initialPage, ...(current?.slice(1) ?? [])], { revalidate: false });
  }, [mutate, initialPage]);

  const setStatus = useCallback((message: Message, status: PendingMessage["status"]) => {
    setPending((current) =>
      current.map((item) => (item.message.client_message_id === message.client_message_id ? { message, status } : item)),
    );
  }, []);

  /** Chama a Server Action com o `client_message_id` da Mensagem: a nova tentativa não duplica. */
  const deliver = useCallback(
    async (message: Message) => {
      const result = await sendMessage(
        conversationId,
        message.client_message_id,
        message.body,
        returnPath,
        revalidateSidebar,
      ).catch(() => ({ status: "failed" }) as const);
      if (result.status !== "sent") {
        setStatus(message, "failed");
        return;
      }
      void mutate((current) => withConfirmed(current, result.message), { revalidate: false });
      setPending((current) => current.filter((item) => item.message.client_message_id !== message.client_message_id));
    },
    [conversationId, returnPath, revalidateSidebar, setStatus, mutate],
  );

  function send(body: string) {
    const clientMessageId = crypto.randomUUID();
    const message: Message = {
      id: clientMessageId,
      conversation_id: conversationId,
      kind: "text",
      client_message_id: clientMessageId,
      author,
      body,
      created_at: new Date().toISOString(),
    };
    setPending((current) => [...current, { message, status: "sending" }]);
    void deliver(message);
  }

  /** "Tentar de novo": volta a Mensagem a `sending` e devolve o foco ao composer. */
  const retry = useCallback(
    (message: Message) => {
      setStatus(message, "sending");
      composerRef.current?.focus();
      void deliver(message);
    },
    [deliver, setStatus],
  );

  const listed = mergeHistory((pages ?? [initialPage]).map(({ messages }) => messages), pending);
  const now = new Date();

  return (
    <>
      <div className="flex flex-1 flex-col-reverse overflow-y-auto">
        <div className="flex flex-col pb-2">
          {intro}
          <ol aria-label={listLabel} className="flex flex-col">
            {listed.map(({ item, status }, index) => {
              const date = new Date(item.created_at);
              const day = dayKey(date);
              const previous = listed[index - 1];
              const startsDay = isClient && (!previous || dayKey(new Date(previous.item.created_at)) !== day);
              return (
                <Fragment key={itemKey(item)}>
                  {startsDay && (
                    <li>
                      <DayDivider label={dayLabel(date, now)} />
                    </li>
                  )}
                  {item.kind === "text" ? (
                    <MessageItem message={item} status={status} showTime={isClient} onRetry={retry} />
                  ) : (
                    <InviteNoticeItem notice={item} />
                  )}
                </Fragment>
              );
            })}
          </ol>
        </div>
      </div>
      {closedNotice ? (
        <p className="border-t border-border px-5 pt-4 pb-6 text-center text-small text-fg-muted">{closedNotice}</p>
      ) : (
        <MessageComposer placeholder={placeholder} onSend={send} inputRef={composerRef} />
      )}
    </>
  );
}
