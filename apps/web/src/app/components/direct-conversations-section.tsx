"use client";

import type { DirectConversationListItem } from "../services/chat-api";
import { directConversationPath } from "../utils/conversation-path";
import { withOpenConversation } from "../utils/direct-conversation-order";
import { Avatar } from "./avatar";
import { NewConversationDialog } from "./new-conversation-dialog";
import { useOpenDirectConversation } from "./open-direct-conversation-context";
import { SidebarRow } from "./sidebar-row";
import { SidebarSection } from "./sidebar-section";

interface DirectConversationsSectionProps {
  /** As Conversas diretas com Mensagem, na ordem da API. */
  directConversations: DirectConversationListItem[];
  viewerId: string;
}

/**
 * A seção Conversas diretas da barra lateral (spec da F04, "Barra lateral"): as linhas na ordem da
 * API, com a Conversa aberta e ainda vazia na posição dela, e "Nova conversa" no fim. A linha da
 * Conversa encerrada, sem a outra Pessoa, entra com a tarefa 05.
 */
export function DirectConversationsSection({ directConversations, viewerId }: DirectConversationsSectionProps) {
  const open = useOpenDirectConversation();
  const rows = withOpenConversation(directConversations, open);
  return (
    <SidebarSection title="Conversas diretas">
      {rows.map(({ id, is_self: isSelf, counterpart }) =>
        counterpart ? (
          <li key={id}>
            <SidebarRow
              href={directConversationPath(id)}
              icon={<Avatar id={counterpart.id} name={counterpart.name} className="size-5 rounded-control text-micro" />}
            >
              {counterpart.name}
              {isSelf && <span className="ml-1 opacity-70"> (você)</span>}
            </SidebarRow>
          </li>
        ) : null,
      )}
      <li>
        <NewConversationDialog viewerId={viewerId} />
      </li>
    </SidebarSection>
  );
}
