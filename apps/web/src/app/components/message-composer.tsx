"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useState, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { cn } from "../utils/cn";
import { countGraphemes } from "../utils/graphemes";
import { TypingEmitter, type TypingSignal } from "../utils/typing-emitter";
import { useRealtime } from "./realtime-provider";

/** O id do campo de Mensagem, para quem precisa levar o foco a ele, como o modo de criação do Convite. */
export const MESSAGE_COMPOSER_ID = "message-composer";

/** `tamanho da Mensagem`, em grafemas (LLD, "Valores e configuração"). */
const MESSAGE_MAX_LENGTH = 4000;

/** O contador aparece quando restam estes grafemas ou menos (frame "Conversa / Composer / Perto do limite"). */
const COUNTER_THRESHOLD = 200;

interface MessageComposerProps {
  /** A Conversa do campo, para o Aviso de digitando. */
  conversationId: string;
  /** O texto do campo vazio, que é também o nome acessível: "Mensagem para #geral". */
  placeholder: string;
  onSend: (body: string) => void;
  /** O campo, para quem precisa devolver o foco a ele, como "Tentar de novo". */
  inputRef?: Ref<HTMLTextAreaElement>;
}

/**
 * O composer da Conversa (design system, "MessageComposer"): Enter envia e Shift+Enter quebra a
 * linha. O contador aparece perto do `tamanho da Mensagem` e, acima dele, bloqueia o envio. Um
 * texto vazio depois do corte das pontas não envia. O texto, o envio e a saída da Conversa emitem o
 * Aviso de digitando, pelo `TypingEmitter` (spec da F05, "Aviso de digitando").
 */
export function MessageComposer({ conversationId, placeholder, onSend, inputRef }: MessageComposerProps) {
  const [body, setBody] = useState("");
  const { emitTyping, emitTypingStopped } = useRealtime();
  // Uma instância por campo: o `left` da troca de Conversa zera o estado dela.
  const [typing] = useState(() => new TypingEmitter());

  function signal(emitted: TypingSignal) {
    if (emitted === "typing") {
      emitTyping(conversationId);
    } else if (emitted === "typing_stopped") {
      emitTypingStopped(conversationId);
    }
  }

  // Sair da Conversa, pela troca do campo ou pela desmontagem, encerra o aviso.
  useEffect(
    () => () => {
      if (typing.left() === "typing_stopped") {
        emitTypingStopped(conversationId);
      }
    },
    [typing, conversationId, emitTypingStopped],
  );
  const trimmed = body.trim();
  // O tamanho em UTF-16 nunca é menor que o número de grafemas: abaixo do limiar, a contagem não
  // muda nada na tela e é dispensada a cada tecla.
  const remaining =
    MESSAGE_MAX_LENGTH - (trimmed.length < MESSAGE_MAX_LENGTH - COUNTER_THRESHOLD ? trimmed.length : countGraphemes(trimmed));
  const isOverLimit = remaining < 0;
  const canSend = trimmed.length > 0 && !isOverLimit;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) {
      return;
    }
    onSend(trimmed);
    setBody("");
    signal(typing.sent());
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      submit(event);
    }
  }

  return (
    <form onSubmit={submit} className="px-5 pb-5">
      <div className="flex flex-col rounded-card border border-border-strong bg-surface focus-within:border-fg-muted">
        <textarea
          ref={inputRef}
          id={MESSAGE_COMPOSER_ID}
          aria-label={placeholder}
          placeholder={placeholder}
          rows={1}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            signal(typing.changed(event.target.value, Date.now()));
          }}
          onKeyDown={handleKeyDown}
          className="field-sizing-content max-h-60 min-h-10 resize-none bg-transparent px-3 pt-3 pb-1 text-body text-fg placeholder:text-fg-muted focus-visible:outline-none"
        />
        <div className="flex items-center justify-end gap-3 p-1.5">
          {remaining <= COUNTER_THRESHOLD ? (
            <span aria-live="polite" className={cn("text-caption", isOverLimit ? "text-danger-fg" : "text-fg-muted")}>
              {isOverLimit ? `${-remaining} caracteres acima do limite` : `Restam ${remaining} caracteres`}
            </span>
          ) : (
            <span className="text-caption text-fg-muted">Shift + Enter para nova linha</span>
          )}
          <button
            type="submit"
            aria-label="Enviar mensagem"
            disabled={!canSend}
            className="flex h-7 w-9 items-center justify-center rounded-item bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50"
          >
            <SendHorizontal className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </form>
  );
}
