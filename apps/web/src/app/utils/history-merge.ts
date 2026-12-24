import type { MessageStatus } from "../components/message-item";
import type { HistoryItem, Message, MessagePageResult } from "../services/chat-api";

/** Uma página do Histórico no cache do SWR, em ordem crescente. */
export type HistoryPage = Omit<Extract<MessagePageResult, { status: "ok" }>, "status">;

/** Uma Mensagem desta aba que o servidor ainda não confirmou. */
export interface PendingMessage {
  message: Message;
  status: Exclude<MessageStatus, "sent">;
}

/** Um item na tela, com o estado do envio. */
interface ListedItem {
  item: HistoryItem;
  status: MessageStatus;
}

/**
 * A identidade de um item do histórico que não muda da confirmação em diante. Na Mensagem, o autor
 * com o id gerado no cliente, o par único no banco (LLD, "Concorrência e idempotência"); no Aviso,
 * que só vem do servidor, o id.
 */
export function itemKey(item: HistoryItem): string {
  return item.kind === "text" ? `${item.author.id}:${item.client_message_id}` : `invite:${item.id}`;
}

/** Põe um item confirmado na página mais recente; a junção o leva ao lugar do id dele. */
export function withConfirmed(pages: HistoryPage[] | undefined, item: HistoryItem): HistoryPage[] | undefined {
  if (!pages?.length) {
    return pages;
  }
  const [newest, ...older] = pages;
  return [{ ...newest, messages: [...newest.messages, item] }, ...older];
}

/**
 * Põe uma leitura nova do servidor no lugar da página mais recente do cache (spec da F05, "BFF e
 * telas"). Ficam os itens do cache mais novos que a leitura, confirmados depois que ela foi feita. As
 * páginas anteriores só ficam se a nova ainda encosta nelas: se ela começa depois da mais recente do
 * cache, entre as duas haveria um buraco no Histórico.
 */
export function withServerPage(pages: HistoryPage[] | undefined, serverPage: HistoryPage): HistoryPage[] {
  if (!pages?.length) {
    return [serverPage];
  }
  const [newest, ...older] = pages;
  const serverNewest = serverPage.messages.at(-1)?.id;
  const confirmedLater = newest.messages.filter(({ id }) => serverNewest === undefined || id > serverNewest);
  const merged = { ...serverPage, messages: [...serverPage.messages, ...confirmedLater] };
  const serverOldest = serverPage.messages[0]?.id;
  const cachedOldest = newest.messages[0]?.id;
  const reachesOlder = serverOldest !== undefined && cachedOldest !== undefined && serverOldest <= cachedOldest;
  return reachesOlder ? [merged, ...older] : [merged];
}

/**
 * Junta as páginas do Histórico e as Mensagens desta aba ainda não confirmadas (spec da F05, "Juntar
 * o Histórico"). Cada item aparece uma vez, pela identidade. Os confirmados ficam em ordem de id (UUID
 * v7, a ordem de recebimento pelo servidor), e os pendentes no fim, na ordem de envio.
 */
export function mergeHistory(pages: readonly (readonly HistoryItem[])[], pending: readonly PendingMessage[]): ListedItem[] {
  const confirmed = new Map<string, HistoryItem>();
  for (const page of pages) {
    for (const item of page) {
      confirmed.set(itemKey(item), item);
    }
  }
  const sorted = [...confirmed.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [
    ...sorted.map((item) => ({ item, status: "sent" as const })),
    ...pending
      .filter(({ message }) => !confirmed.has(itemKey(message)))
      .map(({ message, status }) => ({ item: message, status })),
  ];
}
