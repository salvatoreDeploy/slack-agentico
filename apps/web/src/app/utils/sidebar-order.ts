import type { Channel, DirectConversationListItem } from "../services/chat-api";

const NAME_COLLATOR = new Intl.Collator("pt-BR");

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
  return a.name < b.name ? -1 : Number(a.name > b.name);
}

/**
 * A ordem da lista de Conversas diretas da barra lateral, a mesma da API (spec da F04, "Rotas da API
 * do chat"): a Conversa consigo mesma primeiro, depois as outras pelo nome da outra Pessoa, com o
 * @usuário como desempate, e as encerradas por último. A API é a dona da ordem; a web só a usa para
 * posicionar a Conversa aberta e vazia, que a API não traz, e a que chega pelo tempo real.
 */
function compareDirectConversations(a: DirectConversationListItem, b: DirectConversationListItem): number {
  if (a.is_self !== b.is_self) {
    return a.is_self ? -1 : 1;
  }
  if (!a.counterpart || !b.counterpart) {
    return Number(!a.counterpart) - Number(!b.counterpart);
  }
  return (
    NAME_COLLATOR.compare(a.counterpart.name, b.counterpart.name) ||
    NAME_COLLATOR.compare(a.counterpart.username, b.counterpart.username)
  );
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
