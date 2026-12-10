import type { DirectConversation } from "../services/chat-api";
import { Avatar } from "./avatar";

interface DirectConversationHeaderProps {
  /** A outra Pessoa da Conversa direta, ou a própria Pessoa na Conversa consigo mesma. */
  counterpart: NonNullable<DirectConversation["counterpart"]>;
  isSelf: boolean;
}

/**
 * O cabeçalho da Conversa direta: o avatar, o nome, com "(você)" na Conversa consigo mesma, e o
 * @usuário, sem Status nem Presença (frame "Conversa / Estrutura / Conversa direta").
 */
export function DirectConversationHeader({ counterpart, isSelf }: DirectConversationHeaderProps) {
  return (
    <header className="flex h-header shrink-0 items-center gap-3 border-b border-border-subtle px-5">
      <Avatar id={counterpart.id} name={counterpart.name} className="size-6 text-caption" />
      <h1 className="truncate text-body text-fg">
        {counterpart.name}
        {isSelf && " (você)"}
      </h1>
      <p className="hidden truncate text-body text-fg-muted sm:block">@{counterpart.username}</p>
    </header>
  );
}
