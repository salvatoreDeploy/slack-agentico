import type { MessageStatus } from "../components/message-item";
import type { HistoryItem, Message } from "../services/chat-api";

/** Uma Mensagem desta aba que o servidor ainda não confirmou. */
export interface PendingMessage {
  message: Message;
  status: Exclude<MessageStatus, "sent">;
}

/** Um item na tela, com o estado do envio. */
export interface ListedItem {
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
