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
