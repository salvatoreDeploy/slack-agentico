import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChannelConversation } from "../../../../components/channel-conversation";
import { ChannelParticipants } from "../../../../components/channel-participants";
import { ConversationHeader } from "../../../../components/conversation-header";
import { ConversationIntro } from "../../../../components/conversation-intro";
import { ConversationNotFound } from "../../../../components/conversation-not-found";
import { CreatedChannelInvite } from "../../../../components/created-channel-invite";
import {
  getConversation,
  getMe,
  listMessages,
  listParticipants,
  type ParticipantsResult,
} from "../../../../services/chat-api";
import { channelPath, directConversationPath, INVITE_ON_CREATE_PARAM } from "../../../../utils/conversation-path";
import { redirectToExpiredSession } from "../../../../utils/session-redirect";
import { sessionToken } from "../../../../utils/session-token";

export async function generateMetadata({ params }: PageProps<"/canais/[id]">): Promise<Metadata> {
  const result = await getConversation((await sessionToken()) ?? "", (await params).id);
  return { title: result.status === "ok" && result.conversation.name ? `#${result.conversation.name}` : "Conversa não encontrada" };
}

/**
 * Os Participantes, só no Canal privado, lidos logo depois da Conversa, sem esperar o histórico
 * nem a Pessoa da Sessão; no Canal público, `null`. O `cache()` do `getConversation` reaproveita a
 * chamada da página.
 */
async function participantsOf(token: string, id: string): Promise<ParticipantsResult | null> {
  const result = await getConversation(token, id);
  if (result.status !== "ok" || result.conversation.type !== "private_channel") {
    return null;
  }
  return listParticipants(token, id);
}

/**
 * O Canal: o cabeçalho, o histórico com o começo do Canal e o composer (spec da F02, "BFF e
 * telas"); no Canal privado, a contagem de Participantes no cabeçalho e, com `?convidar=1`, logo
 * depois de criar, "Convidar pessoas" no modo de criação (spec da F03). O id de uma Conversa direta
 * leva ao endereço dela (spec da F04). Uma Conversa que a API não mostra (id malformado, inexistente
 * ou sem participação) vira o estado "Conversa não encontrada", dentro da casca.
 */
export default async function ChannelPage({ params, searchParams }: PageProps<"/canais/[id]">) {
  const { id } = await params;
  const isJustCreated = (await searchParams)[INVITE_ON_CREATE_PARAM] === "1";
  const token = (await sessionToken()) ?? "";
  const [result, page, me, participants] = await Promise.all([
    getConversation(token, id),
    listMessages(token, id),
    getMe(token),
    participantsOf(token, id),
  ]);
  if (
    result.status === "unauthenticated" ||
    page.status === "unauthenticated" ||
    me.status === "unauthenticated" ||
    participants?.status === "unauthenticated"
  ) {
    return redirectToExpiredSession();
  }
  if (result.status === "not_found" || page.status === "not_found" || participants?.status === "not_found") {
    return <ConversationNotFound />;
  }
  const { conversation } = result;
  if (conversation.type === "direct_conversation") {
    redirect(directConversationPath(conversation.id));
  }
  return (
    <>
      <ConversationHeader
        name={conversation.name}
        description={conversation.description}
        type={conversation.type}
        actions={
          participants?.status === "ok" && (
            <ChannelParticipants
              conversationId={conversation.id}
              channelName={conversation.name}
              count={conversation.participant_count}
              participants={participants.participants}
              viewerId={me.person.id}
            />
          )
        }
      />
      {isJustCreated && conversation.type === "private_channel" && (
        <CreatedChannelInvite conversationId={conversation.id} channelName={conversation.name} />
      )}
      <ChannelConversation
        key={conversation.id}
        conversationId={conversation.id}
        listLabel={`Mensagens de #${conversation.name}`}
        placeholder={`Mensagem para #${conversation.name}`}
        returnPath={channelPath(conversation.id)}
        author={me.person}
        initialPage={{ messages: page.messages, hasMore: page.hasMore }}
        intro={
          page.hasMore ? null : (
            <ConversationIntro
              name={conversation.name}
              description={conversation.description}
              type={conversation.type}
              createdBy={conversation.created_by}
              createdAt={conversation.created_at}
            />
          )
        }
      />
    </>
  );
}
