import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChannelConversation } from "../../../../components/channel-conversation";
import { ConversationNotFound } from "../../../../components/conversation-not-found";
import { DirectConversationHeader } from "../../../../components/direct-conversation-header";
import { DirectConversationIntro } from "../../../../components/direct-conversation-intro";
import { RegisterOpenDirectConversation } from "../../../../components/open-direct-conversation-context";
import { getConversation, getMe, listMessages } from "../../../../services/chat-api";
import { channelPath, directConversationPath } from "../../../../utils/conversation-path";
import { redirectToExpiredSession } from "../../../../utils/session-redirect";
import { sessionToken } from "../../../../utils/session-token";
import { UNKNOWN_PERSON_NAME } from "../../../../utils/unknown-person";

/** O aviso no lugar do campo de Mensagem na Conversa direta encerrada (PRD da F04, H2). */
const CLOSED_NOTICE = "Esta Pessoa não está mais no Workspace. A conversa fica só para leitura.";

export async function generateMetadata({ params }: PageProps<"/conversas/[id]">): Promise<Metadata> {
  const result = await getConversation((await sessionToken()) ?? "", (await params).id);
  if (result.status !== "ok") {
    return { title: "Conversa não encontrada" };
  }
  return { title: result.conversation.counterpart?.name ?? UNKNOWN_PERSON_NAME };
}

/** O primeiro nome da outra Pessoa, ou "você" na Conversa consigo mesma, como no frame. */
function addresseeOf(name: string, isSelf: boolean): string {
  return isSelf ? "você" : (name.trim().split(/\s+/)[0] ?? name);
}

/**
 * A Conversa direta: o cabeçalho com a outra Pessoa, o histórico com o começo da Conversa direta e
 * o composer (spec da F04, "BFF e telas"). Na encerrada, sem a outra Pessoa, "alguém", só as
 * Mensagens de quem ficou, sem o começo da Conversa, e o aviso no lugar do composer. O id de um
 * Canal leva ao endereço do Canal, e uma Conversa que a API não mostra vira o estado "Conversa não
 * encontrada", como no Canal.
 */
export default async function DirectConversationPage({ params }: PageProps<"/conversas/[id]">) {
  const { id } = await params;
  const token = (await sessionToken()) ?? "";
  const [result, page, me] = await Promise.all([getConversation(token, id), listMessages(token, id), getMe(token)]);
  if (result.status === "unauthenticated" || page.status === "unauthenticated" || me.status === "unauthenticated") {
    return redirectToExpiredSession();
  }
  if (result.status === "not_found" || page.status === "not_found") {
    return <ConversationNotFound />;
  }
  const { conversation } = result;
  if (conversation.type !== "direct_conversation") {
    redirect(channelPath(conversation.id));
  }
  const { counterpart, is_self: isSelf } = conversation;
  return (
    <>
      <RegisterOpenDirectConversation conversation={{ id: conversation.id, is_self: isSelf, counterpart }} />
      <DirectConversationHeader counterpart={counterpart} isSelf={isSelf} />
      <ChannelConversation
        key={conversation.id}
        conversationId={conversation.id}
        listLabel={`Mensagens com ${counterpart?.name ?? UNKNOWN_PERSON_NAME}`}
        placeholder={counterpart ? `Mensagem para ${addresseeOf(counterpart.name, isSelf)}` : ""}
        returnPath={directConversationPath(conversation.id)}
        author={me.person}
        initialPage={{ messages: page.messages, hasMore: page.hasMore }}
        intro={page.hasMore || !counterpart ? null : <DirectConversationIntro counterpart={counterpart} isSelf={isSelf} />}
        closedNotice={counterpart ? undefined : CLOSED_NOTICE}
      />
    </>
  );
}
