"use client";

import { Fragment, useCallback, useRef, useState, type ReactNode } from "react";
import { sendMessage } from "../actions/send-message";
import { useIsClient } from "../hooks/use-is-client";
import type { HistoryItem, Message } from "../services/chat-api";
import { dayKey, dayLabel } from "../utils/message-time";
import { DayDivider } from "./day-divider";
import { InviteNoticeItem } from "./invite-notice-item";
import { MessageComposer } from "./message-composer";
import { MessageItem, type MessageStatus } from "./message-item";
import { useIsUnlistedDirectConversation } from "./open-direct-conversation-context";

/**
 * A identidade de um item do histórico que não muda da confirmação em diante. Na Mensagem, o autor
 * com o id gerado no cliente, o par único no banco (LLD, "Concorrência e idempotência"); no Aviso,
 * que só vem do servidor, o id.
 */
function itemKey(item: HistoryItem): string {
  return item.kind === "text" ? `${item.author.id}:${item.client_message_id}` : `invite:${item.id}`;
}

/** Uma Mensagem enviada nesta visita, com o estado do envio. */
interface ListedMessage {
  message: Message;
  status: MessageStatus;
}

/** Um item na tela: um do servidor, com a Mensagem já enviada, ou uma Mensagem desta visita. */
type ListedItem = { item: HistoryItem; status: MessageStatus };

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
  /** As Mensagens e os Avisos no histórico que vieram do servidor, na ordem. */
  initialMessages: HistoryItem[];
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
 * da F04). As Mensagens enviadas nesta visita
 * ficam no estado local, sobre as que vieram do servidor ("Estado do cliente"). O Aviso no
 * histórico só vem do servidor e entra no separador de dia como qualquer item (spec da F03). O
 * horário e os separadores de dia só aparecem no navegador, que sabe o fuso.
 */
export function ChannelConversation({
  conversationId,
  listLabel,
  placeholder,
  returnPath,
  author,
  initialMessages,
  intro,
  closedNotice,
}: ChannelConversationProps) {
  const [sent, setSent] = useState<ListedMessage[]>([]);
  const isClient = useIsClient();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  // A primeira Mensagem da Conversa direta que a barra lateral ainda não lista revalida a casca.
  const revalidateSidebar = useIsUnlistedDirectConversation(conversationId);

  const setStatus = useCallback((pending: Message, next: ListedMessage) => {
    setSent((current) =>
      current.map((item) => (item.message.client_message_id === pending.client_message_id ? next : item)),
    );
  }, []);

  /** Chama a Server Action com o `client_message_id` da Mensagem: a nova tentativa não duplica. */
  const deliver = useCallback(
    async (pending: Message) => {
      const result = await sendMessage(
        conversationId,
        pending.client_message_id,
        pending.body,
        returnPath,
        revalidateSidebar,
      ).catch(
        () => ({ status: "failed" }) as const,
      );
      setStatus(
        pending,
        result.status === "sent" ? { message: result.message, status: "sent" } : { message: pending, status: "failed" },
      );
    },
    [conversationId, returnPath, revalidateSidebar, setStatus],
  );

  function send(body: string) {
    const clientMessageId = crypto.randomUUID();
    const pending: Message = {
      id: clientMessageId,
      conversation_id: conversationId,
      kind: "text",
      client_message_id: clientMessageId,
      author,
      body,
      created_at: new Date().toISOString(),
    };
    setSent((current) => [...current, { message: pending, status: "sending" }]);
    void deliver(pending);
  }

  /** "Tentar de novo": volta a Mensagem a `sending` e devolve o foco ao composer. */
  const retry = useCallback(
    (pending: Message) => {
      setStatus(pending, { message: pending, status: "sending" });
      composerRef.current?.focus();
      void deliver(pending);
    },
    [deliver, setStatus],
  );

  // Ao voltar a um Canal, o Next preserva este estado e a página traz de novo do servidor as
  // Mensagens enviadas na visita anterior: as que já vieram do servidor saem do estado local.
  const fromServer = new Set(initialMessages.map(itemKey));
  const listed: ListedItem[] = [
    ...initialMessages.map((item) => ({ item, status: "sent" as const })),
    ...sent.filter(({ message }) => !fromServer.has(itemKey(message))).map(({ message, status }) => ({ item: message, status })),
  ];
  const now = new Date();
  let previousDay: string | undefined;

  return (
    <>
      <div className="flex flex-1 flex-col-reverse overflow-y-auto">
        <div className="flex flex-col pb-2">
          {intro}
          <ol aria-label={listLabel} className="flex flex-col">
            {listed.map(({ item, status }) => {
              const date = new Date(item.created_at);
              const day = dayKey(date);
              const startsDay = isClient && day !== previousDay;
              previousDay = day;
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
