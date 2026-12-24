"use client";

import { Fragment, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { sendMessage } from "../actions/send-message";
import { useConversationHistory } from "../hooks/use-conversation-history";
import { useIsClient } from "../hooks/use-is-client";
import type { Message } from "../services/chat-api";
import { itemKey, mergeHistory, withConfirmed, type HistoryPage, type PendingMessage } from "../utils/history-merge";
import { dayKey, dayLabel } from "../utils/message-time";
import { DayDivider } from "./day-divider";
import { InviteNoticeItem } from "./invite-notice-item";
import { MessageComposer } from "./message-composer";
import { MessageItem } from "./message-item";
import { useIsUnlistedDirectConversation } from "./open-direct-conversation-context";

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

  const { data: pages = [initialPage], mutate } = useConversationHistory(conversationId, initialPage, returnPath);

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

  // A lista e o começo de cada dia, refeitos só quando o cache ou os pendentes mudam.
  const rows = useMemo(() => {
    const listed = mergeHistory(
      pages.map(({ messages }) => messages),
      pending,
    );
    const dates = listed.map(({ item }) => new Date(item.created_at));
    const days = dates.map(dayKey);
    return listed.map((entry, index) => ({ ...entry, date: dates[index], startsDay: days[index] !== days[index - 1] }));
  }, [pages, pending]);
  const now = new Date();

  return (
    <>
      <div className="flex flex-1 flex-col-reverse overflow-y-auto">
        <div className="flex flex-col pb-2">
          {intro}
          <ol aria-label={listLabel} className="flex flex-col">
            {rows.map(({ item, status, date, startsDay }) => (
              <Fragment key={itemKey(item)}>
                {isClient && startsDay && (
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
            ))}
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
