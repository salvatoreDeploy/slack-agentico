import type { Channel, DirectConversationListItem } from "../services/chat-api";
import { compareDirectConversations } from "./direct-conversation-order";

/**
 * A lista com o item na posição da ordem, se o id dele ainda não está nela; senão, a mesma lista.
 * A lista já vem ordenada e não é reordenada: o item entra antes do primeiro que vem depois dele.
 */
function withItem<T extends { id: string }>(list: T[], item: T, compare: (a: T, b: T) => number): T[] {
  if (list.some(({ id }) => id === item.id)) {
    return list;
  }
  const index = list.findIndex((other) => compare(item, other) < 0);
  return index === -1 ? [...list, item] : [...list.slice(0, index), item, ...list.slice(index)];
}

/**
 * A ordem da lista de Canais, a mesma da API: o nome byte a byte, como o `COLLATE "C"` (LLD, "Índice
 * das rotas"). O nome só tem `a-z`, `0-9` e `-`, então o código de cada caractere basta.
 */
function compareChannels(a: Channel, b: Channel): number {
  if (a.name === b.name) {
    return 0;
  }
  return a.name < b.name ? -1 : 1;
}

/** A lista de Canais da barra lateral com o Canal que chegou pelo tempo real, na posição da ordem. */
export function withChannel(list: Channel[], channel: Channel): Channel[] {
  return withItem(list, channel, compareChannels);
}

/** A lista de Conversas diretas da barra lateral com a Conversa, na posição da ordem da F04. */
export function withDirectConversation(
  list: DirectConversationListItem[],
  conversation: DirectConversationListItem,
): DirectConversationListItem[] {
  return withItem(list, conversation, compareDirectConversations);
}

/**
 * A lista com a Conversa direta aberta e ainda vazia, que a API não traz, na posição da ordem (spec
 * da F04, "Barra lateral").
 */
export function withOpenConversation(
  list: DirectConversationListItem[],
  open: DirectConversationListItem | null,
): DirectConversationListItem[] {
  return open ? withDirectConversation(list, open) : list;
}
