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

/**
 * Põe um item confirmado na página mais recente; a junção o leva ao lugar do id dele. O item que uma
 * página já tem, pela identidade, fica como está: a resposta do envio e o evento do tempo real
 * trazem a mesma Mensagem.
 */
export function withConfirmed(pages: HistoryPage[] | undefined, item: HistoryItem): HistoryPage[] | undefined {
  const key = itemKey(item);
  if (!pages?.length || pages.some((page) => page.messages.some((listed) => itemKey(listed) === key))) {
    return pages;
  }
  const [newest, ...older] = pages;
  return [{ ...newest, messages: [...newest.messages, item] }, ...older];
}

/**
 * Põe uma leitura nova do servidor no lugar da página mais recente do cache (spec da F05, "BFF e
 * telas"). Ficam os itens do cache mais novos que a leitura, confirmados depois que ela foi feita, e
 * as páginas anteriores, como estão. Com páginas anteriores no cache, ficam também os itens da mais
 * recente anteriores à leitura: sem eles, a próxima página do cache começaria depois de um buraco.
 */
export function withServerPage(pages: HistoryPage[] | undefined, serverPage: HistoryPage): HistoryPage[] {
  if (!pages?.length) {
    return [serverPage];
  }
  const [newest, ...older] = pages;
  const serverOldest = serverPage.messages[0]?.id;
  const serverNewest = serverPage.messages.at(-1)?.id;
  const confirmedLater = newest.messages.filter(({ id }) => serverNewest === undefined || id > serverNewest);
  const beforeRead =
    older.length > 0 && serverOldest !== undefined ? newest.messages.filter(({ id }) => id < serverOldest) : [];
  const merged = { ...serverPage, messages: [...beforeRead, ...serverPage.messages, ...confirmedLater] };
  return [merged, ...older];
}

/**
 * Acrescenta a página anterior à do item mais antigo `before`. Se as páginas do cache mudaram
 * enquanto ela era lida (a revalidação do `lost` descarta as anteriores), a página não cabe mais e
 * fica de fora.
 */
export function withOlderPage(pages: HistoryPage[] | undefined, before: string, olderPage: HistoryPage): HistoryPage[] | undefined {
  if (pages?.at(-1)?.messages[0]?.id !== before) {
    return pages;
  }
  return [...pages, olderPage];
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
