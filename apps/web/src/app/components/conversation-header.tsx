import type { ReactNode } from "react";
import type { ChannelType } from "../services/chat-api";
import { ChannelIcon } from "./channel-icon";

interface ConversationHeaderProps {
  name: string;
  description: string | null;
  type: ChannelType;
  /** As ações do fim do cabeçalho, como a contagem de Participantes do Canal privado. */
  actions?: ReactNode;
}

/**
 * O cabeçalho do Canal: o ícone do tipo, o nome e a descrição, que some abaixo de 640 px (design
 * system). O ícone fica fora do título, para o cadeado não entrar no nome do título. As ações
 * ficam no fim, à direita.
 */
export function ConversationHeader({ name, description, type, actions }: ConversationHeaderProps) {
  return (
    <header className="flex h-header shrink-0 items-center gap-3 border-b border-border-subtle px-5">
      <div className="flex items-center gap-1 text-fg">
        <ChannelIcon type={type} />
        <h1 className="text-title font-black">{name}</h1>
      </div>
      {description && <p className="hidden truncate text-small text-fg-muted sm:block">{description}</p>}
      {actions && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
