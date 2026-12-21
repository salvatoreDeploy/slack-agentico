import type { DirectConversation } from "../services/chat-api";
import { UNKNOWN_PERSON_NAME } from "../utils/unknown-person";
import { Avatar, UnknownAvatar } from "./avatar";

interface DirectConversationHeaderProps {
  /**
   * A outra Pessoa da Conversa direta, a própria Pessoa na Conversa consigo mesma, ou `null` na
   * Conversa encerrada.
   */
  counterpart: DirectConversation["counterpart"];
  isSelf: boolean;
}

const AVATAR_SIZE = "size-6 text-caption";

/**
 * O cabeçalho da Conversa direta: o avatar, o nome, com "(você)" na Conversa consigo mesma, e o
 * @usuário, sem Status nem Presença (frame "Conversa / Estrutura / Conversa direta"). Na encerrada,
 * "alguém", sem @usuário (frame "Conversa direta encerrada").
 */
export function DirectConversationHeader({ counterpart, isSelf }: DirectConversationHeaderProps) {
  return (
    <header className="flex h-header shrink-0 items-center gap-3 border-b border-border-subtle px-5">
      {counterpart ? (
        <Avatar id={counterpart.id} name={counterpart.name} className={AVATAR_SIZE} />
      ) : (
        <UnknownAvatar className={AVATAR_SIZE} />
      )}
      <h1 className="truncate text-body text-fg">
        {counterpart ? counterpart.name : UNKNOWN_PERSON_NAME}
        {isSelf && " (você)"}
      </h1>
      {counterpart && <p className="hidden truncate text-body text-fg-muted sm:block">@{counterpart.username}</p>}
    </header>
  );
}
