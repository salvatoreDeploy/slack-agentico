"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { sendMessage } from "../actions/send-message";
import { useConversationHistory } from "../hooks/use-conversation-history";
import { useHistoryScroll } from "../hooks/use-history-scroll";
import { useIsClient } from "../hooks/use-is-client";
import type { Message } from "../services/chat-api";
import { itemKey, mergeHistory, withConfirmed, type HistoryPage, type PendingMessage } from "../utils/history-merge";
import { dayKey, dayLabel } from "../utils/message-time";
import { DayDivider } from "./day-divider";
import { HistoryTop } from "./history-top";
import { InviteNoticeItem } from "./invite-notice-item";
import { MessageComposer } from "./message-composer";
import { MessageItem } from "./message-item";
import { NewMessagesPill } from "./new-messages-pill";
import { TypingIndicator } from "./typing-indicator";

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
  /** O começo da Conversa, mostrado acima da primeira Mensagem depois da última página do Histórico. */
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

  const scrollerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data: pages = [initialPage],
    mutate,
    older,
    loadOlder,
  } = useConversationHistory(conversationId, initialPage, returnPath);
  const lastPage = pages.at(-1) ?? initialPage;
  const oldestId = lastPage.hasMore ? lastPage.messages[0]?.id : undefined;

  // O sentinela no topo pede a página anterior quando aparece, a uma tela de distância, pela rolagem
  // do mouse ou do teclado. O observador é refeito a cada página e a cada fim de leitura: o novo
  // confere a posição na hora, para o sentinela que continua na tela pedir a próxima. Depois de uma
  // falha, só o "Tentar de novo" pede de novo.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const sentinel = sentinelRef.current;
    if (!scroller || !sentinel || !oldestId || older !== "idle") {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Um pedido por observador: o próximo nasce depois da leitura, com o `older` de volta a `idle`.
        if (entry?.isIntersecting) {
          observer.disconnect();
          loadOlder(oldestId);
        }
      },
      { root: scroller, rootMargin: "100% 0px 0px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [oldestId, older, loadOlder]);

  const setStatus = useCallback((message: Message, status: PendingMessage["status"]) => {
    setPending((current) =>
      current.map((item) => (item.message.client_message_id === message.client_message_id ? { message, status } : item)),
    );
  }, []);

  /** Chama a Server Action com o `client_message_id` da Mensagem: a nova tentativa não duplica. */
  const deliver = useCallback(
    async (message: Message) => {
      const result = await sendMessage(conversationId, message.client_message_id, message.body, returnPath).catch(
        () => ({ status: "failed" }) as const,
      );
      if (result.status !== "sent") {
        setStatus(message, "failed");
        return;
      }
      void mutate((current) => withConfirmed(current, result.message), { revalidate: false });
      setPending((current) => current.filter((item) => item.message.client_message_id !== message.client_message_id));
    },
    [conversationId, returnPath, setStatus, mutate],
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
    // A Mensagem enviada nesta aba leva ao fim, antes de entrar, para não mostrar a pílula.
    scrollToEnd();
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
  // O último item confirmado: as Mensagens desta aba enviando ou com falha ficam sempre no fim e
  // esconderiam os itens que chegam antes delas.
  const lastConfirmed = rows.findLast(({ status }) => status === "sent");
  const { hasNewItems, scrollToEnd } = useHistoryScroll(scrollerRef, lastConfirmed && itemKey(lastConfirmed.item));

  /** "Tentar de novo" no topo: o botão sai com a nova leitura, e o foco vai ao Histórico, onde a Pessoa estava. */
  function retryOlder(before: string) {
    scrollerRef.current?.focus({ preventScroll: true });
    loadOlder(before);
  }

  /** A pílula leva ao fim e o foco ao campo de Mensagem, onde a Pessoa continua; sem campo, ao Histórico. */
  function goToEnd() {
    scrollToEnd();
    (composerRef.current ?? scrollerRef.current)?.focus();
  }

  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollerRef}
          role="region"
          aria-label="Histórico"
          tabIndex={0}
          className="flex flex-1 flex-col-reverse overflow-y-auto focus-visible:-outline-offset-2"
        >
          <div className="flex flex-col pb-2">
            <div ref={sentinelRef} aria-hidden />
            {oldestId && <HistoryTop state={older} onRetry={() => retryOlder(oldestId)} />}
            {lastPage.hasMore ? null : intro}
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
        {hasNewItems && <NewMessagesPill onClick={goToEnd} />}
      </div>
      {closedNotice ? (
        <p className="border-t border-border px-5 pt-4 pb-6 text-center text-small text-fg-muted">{closedNotice}</p>
      ) : (
        <>
          <TypingIndicator conversationId={conversationId} />
          <MessageComposer conversationId={conversationId} placeholder={placeholder} onSend={send} inputRef={composerRef} />
        </>
      )}
    </>
  );
}
