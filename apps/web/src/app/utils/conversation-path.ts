/** O nome do Canal com que o Workspace nasce, para onde `/` leva (spec da F02, "BFF e telas"). */
export const GENERAL_CHANNEL_NAME = "geral";

/** O endereço de um Canal: o id, e não o nome (LLD, "Cliente"). */
export function channelPath(id: string): string {
  return `/canais/${id}`;
}

/** O parâmetro que abre "Convidar pessoas" no modo de criação (spec da F03, "BFF e telas"). */
export const INVITE_ON_CREATE_PARAM = "convidar";

/** O endereço do Canal privado logo depois de criado, que abre "Convidar pessoas" em seguida. */
export function createdChannelPath(id: string): string {
  return `${channelPath(id)}?${INVITE_ON_CREATE_PARAM}=1`;
}

/** O endereço de uma Conversa direta: o id, como o do Canal (spec da F04, "Endereço"). */
export function directConversationPath(id: string): string {
  return `/conversas/${id}`;
}

/** O endereço certo de uma Conversa, pelo tipo dela: o do Canal ou o da Conversa direta. */
export function conversationPath(conversation: { id: string; type: string }): string {
  return conversation.type === "direct_conversation" ? directConversationPath(conversation.id) : channelPath(conversation.id);
}
