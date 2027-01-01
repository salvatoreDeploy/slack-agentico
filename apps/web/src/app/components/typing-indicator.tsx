"use client";

import { useTypingPeople } from "../hooks/use-typing";
import { typingText } from "../utils/typing";

/**
 * A linha do Aviso de digitando, entre o Histórico e o campo de Mensagem (frame `Conversa / Lista /
 * Digitando`): altura fixa, vazia sem ninguém escrevendo, para não empurrar nada, e lida pelo leitor
 * de tela sem mover o foco.
 */
export function TypingIndicator({ conversationId }: { conversationId: string }) {
  const people = useTypingPeople(conversationId);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Aviso de digitando"
      className="h-5 shrink-0 truncate px-5 text-caption text-fg-muted"
    >
      {typingText(people)}
    </div>
  );
}
