import type { DirectConversation } from "../services/chat-api";
import { Avatar } from "./avatar";

interface DirectConversationIntroProps {
  counterpart: NonNullable<DirectConversation["counterpart"]>;
  isSelf: boolean;
}

/**
 * O começo da Conversa direta, no fim da área da Conversa: o avatar da outra Pessoa e o convite à
 * primeira Mensagem, ou o texto do espaço próprio na Conversa consigo mesma (frames "Conversa /
 * Lista / Início da conversa direta" e "Início da conversa consigo mesma").
 */
export function DirectConversationIntro({ counterpart, isSelf }: DirectConversationIntroProps) {
  return (
    <section aria-label="Começo da conversa" className="flex flex-col gap-2 px-5 pt-8 pb-4">
      <Avatar id={counterpart.id} name={counterpart.name} className="size-12 rounded-card text-body" />
      <p className="text-body text-fg-muted">
        {isSelf
          ? "Este é o seu espaço. Escreva notas e rascunhos que só você vê."
          : `Este é o começo da sua conversa direta com ${counterpart.name} (@${counterpart.username}). Escreva a primeira mensagem.`}
      </p>
    </section>
  );
}
