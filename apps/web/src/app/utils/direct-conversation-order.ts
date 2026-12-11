import type { DirectConversationListItem } from "../services/chat-api";

const NAME_COLLATOR = new Intl.Collator("pt-BR");

/**
 * A ordem da lista de Conversas diretas da barra lateral, a mesma da API (spec da F04, "Rotas da API
 * do chat"): a Conversa consigo mesma primeiro, depois as outras pelo nome da outra Pessoa, com o
 * @usuário como desempate, e as encerradas por último. A API é a dona da ordem; a web só a usa para
 * posicionar a Conversa aberta e vazia, que a API não traz.
 */
export function compareDirectConversations(a: DirectConversationListItem, b: DirectConversationListItem): number {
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

/**
 * A lista com a Conversa aberta na posição da ordem, se ela ainda não está nela. A lista da API já
 * vem ordenada e não é reordenada: a Conversa entra antes da primeira que vem depois dela.
 */
export function withOpenConversation(
  list: DirectConversationListItem[],
  open: DirectConversationListItem | null,
): DirectConversationListItem[] {
  if (!open || list.some((item) => item.id === open.id)) {
    return list;
  }
  const index = list.findIndex((item) => compareDirectConversations(open, item) < 0);
  return index === -1 ? [...list, open] : [...list.slice(0, index), open, ...list.slice(index)];
}
