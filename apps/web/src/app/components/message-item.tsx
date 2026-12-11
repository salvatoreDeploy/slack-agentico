import { CircleAlert } from "lucide-react";
import { memo, useRef } from "react";
import type { Message } from "../services/chat-api";
import { cn } from "../utils/cn";
import { formatTime } from "../utils/message-time";
import { Button } from "./button";
import { MessageAuthorAvatar, MessageAuthorName } from "./message-author";
import { MessageText } from "./message-text";

/** O estado de envio de uma Mensagem (design system, "MessageItem"). */
export type MessageStatus = "sent" | "sending" | "failed";

interface MessageItemProps {
  message: Message;
  status: MessageStatus;
  /** Se o horário aparece: só no navegador, que sabe o fuso. */
  showTime: boolean;
  /**
   * A nova tentativa, que o item oferece quando está `failed`. Estável no pai, para o `memo` valer
   * também nas Mensagens com falha.
   */
  onRetry: (message: Message) => void;
}

/**
 * Uma Mensagem no layout `full`: o avatar no "gutter", o nome e o horário, e o texto (frame
 * "Conversa / Estrutura / Canal público"). `sending` fica com a opacidade do frame "Conversa /
 * Mensagem / Enviando"; `failed` mostra o aviso e "Tentar de novo" do frame "Conversa / Mensagem /
 * Falha no envio", sem o "Descartar", que fica fora da F02. O avatar e o nome do autor abrem o
 * painel de perfil (spec da F04).
 * Memorizado, para as Mensagens já confirmadas não renderizarem de novo a cada envio.
 */
export const MessageItem = memo(function MessageItem({ message, status, showTime, onRetry }: MessageItemProps) {
  const authorNameRef = useRef<HTMLButtonElement>(null);
  return (
    <li
      aria-busy={status === "sending" || undefined}
      className={cn("group flex gap-2 px-5 py-1", status === "sending" && "opacity-60")}
    >
      <MessageAuthorAvatar author={message.author} nameRef={authorNameRef} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="flex items-baseline gap-2">
          <MessageAuthorName author={message.author} nameRef={authorNameRef} />
          <time dateTime={message.created_at} className="text-caption text-fg-muted">
            {showTime ? formatTime(message.created_at) : ""}
          </time>
        </p>
        <MessageText text={message.body} />
        {status === "failed" && (
          <p className="flex items-center gap-2 pt-1 text-small text-danger-fg">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {/* Anunciado ao leitor de tela, porque o foco fica no composer quando o envio falha. */}
            <span role="alert">Não foi possível enviar.</span>
            <Button type="button" variant="link" size="inline" onClick={() => onRetry(message)}>
              Tentar de novo
            </Button>
          </p>
        )}
      </div>
    </li>
  );
});
