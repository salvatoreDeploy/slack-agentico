import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChannelConversation } from "../../../../components/channel-conversation";
import { ChannelParticipants } from "../../../../components/channel-participants";
import { ConversationHeader } from "../../../../components/conversation-header";
import { ConversationIntro } from "../../../../components/conversation-intro";
import { CreatedChannelInvite } from "../../../../components/created-channel-invite";
import { EmptyState } from "../../../../components/empty-state";
import {
  getConversation,
  getMe,
  listMessages,
  listParticipants,
  type ParticipantsResult,
} from "../../../../services/chat-api";
import { INVITE_ON_CREATE_PARAM } from "../../../../utils/conversation-path";
import { HOME_PATH } from "../../../../utils/return-path";
import { redirectToExpiredSession } from "../../../../utils/session-redirect";
import { sessionToken } from "../../../../utils/session-token";

export async function generateMetadata({ params }: PageProps<"/canais/[id]">): Promise<Metadata> {
  const result = await getConversation((await sessionToken()) ?? "", (await params).id);
  return { title: result.status === "ok" ? `#${result.conversation.name}` : "Conversa não encontrada" };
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
 * depois de criar, "Convidar pessoas" no modo de criação (spec da F03). Uma Conversa
 * que a API não mostra (id malformado, inexistente ou sem participação) vira o estado "Conversa
 * não encontrada", dentro da casca.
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
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={<SearchX className="size-6" aria-hidden />}
          title="Conversa não encontrada"
          description="Ela não existe ou você não participa dela."
          action={
            <Link href={HOME_PATH} className="text-body text-link hover:text-link-hover hover:underline">
              Voltar ao início
            </Link>
          }
        />
      </div>
    );
  }
  const { conversation } = result;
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
        channelName={conversation.name}
        author={me.person}
        initialMessages={page.messages}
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
