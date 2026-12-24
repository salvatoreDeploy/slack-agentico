"use client";

import { usePathname } from "next/navigation";
import { listDirectConversationsForSidebar } from "../actions/list-sidebar";
import { useServerSeededSWR } from "../hooks/use-server-seeded-swr";
import type { DirectConversationListItem } from "../services/chat-api";
import { directConversationPath } from "../utils/conversation-path";
import { DIRECT_CONVERSATIONS_KEY } from "../utils/swr-keys";
import { withOpenConversation } from "../utils/direct-conversation-order";
import { UNKNOWN_PERSON_NAME } from "../utils/unknown-person";
import { Avatar, UnknownAvatar } from "./avatar";
import { NewConversationDialog } from "./new-conversation-dialog";
import { useOpenDirectConversation } from "./open-direct-conversation-context";
import { SidebarRow } from "./sidebar-row";
import { SidebarSection } from "./sidebar-section";

const ROW_AVATAR_SIZE = "size-5 rounded-control text-micro";

interface DirectConversationsSectionProps {
  /** As Conversas diretas com Mensagem, na ordem da API. */
  directConversations: DirectConversationListItem[];
  viewerId: string;
}

/**
 * A seção Conversas diretas da barra lateral (spec da F04, "Barra lateral"): as linhas na ordem da
 * API, com a Conversa aberta e ainda vazia na posição dela, e "Nova conversa" no fim. A Conversa
 * encerrada vem por último, como "alguém". Lê do cache do SWR, com a lista do layout como dado
 * inicial (spec da F05, "BFF e telas").
 */
export function DirectConversationsSection({
  directConversations: serverDirectConversations,
  viewerId,
}: DirectConversationsSectionProps) {
  const pathname = usePathname();
  const { data: directConversations = serverDirectConversations } = useServerSeededSWR(
    DIRECT_CONVERSATIONS_KEY,
    serverDirectConversations,
    () => listDirectConversationsForSidebar(pathname),
  );
  const open = useOpenDirectConversation();
  const rows = withOpenConversation(directConversations, open);
  return (
    <SidebarSection title="Conversas diretas">
      {rows.map(({ id, is_self: isSelf, counterpart }) => (
        <li key={id}>
          <SidebarRow
            href={directConversationPath(id)}
            icon={
              counterpart ? (
                <Avatar id={counterpart.id} name={counterpart.name} className={ROW_AVATAR_SIZE} />
              ) : (
                <UnknownAvatar className={ROW_AVATAR_SIZE} />
              )
            }
          >
            {counterpart ? counterpart.name : UNKNOWN_PERSON_NAME}
            {isSelf && <span className="ml-1 opacity-70"> (você)</span>}
          </SidebarRow>
        </li>
      ))}
      <li>
        <NewConversationDialog viewerId={viewerId} />
      </li>
    </SidebarSection>
  );
}
