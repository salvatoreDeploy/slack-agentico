/** `intervalo do Aviso de digitando`: 3 s (LLD, "Valores e configuração"). */
export const TYPING_INTERVAL_MS = 3_000;

/** O que o campo de Mensagem emite agora, ou `null` para nada. */
export type TypingSignal = "typing" | "typing_stopped" | null;

/**
 * Quando o campo de Mensagem de uma Conversa emite o Aviso de digitando (spec da F05, "Aviso de
 * digitando"): `typing` enquanto o texto tem conteúdo e muda, no máximo um por `intervalo do Aviso
 * de digitando`, e `typing_stopped` ao esvaziar, ao enviar e ao sair da Conversa, só depois de um
 * `typing`. O relógio chega em cada chamada.
 */
export class TypingEmitter {
  /** A hora do último `typing` sem `typing_stopped` depois, ou `null`. */
  private lastTypingAt: number | null = null;

  /** O texto do campo mudou. */
  changed(text: string, now: number): TypingSignal {
    if (text.trim() === "") {
      return this.stopped();
    }
    if (this.lastTypingAt !== null && now - this.lastTypingAt < TYPING_INTERVAL_MS) {
      return null;
    }
    this.lastTypingAt = now;
    return "typing";
  }

  /** A Mensagem foi enviada, ou a Pessoa saiu da Conversa. */
  stopped(): TypingSignal {
    if (this.lastTypingAt === null) {
      return null;
    }
    this.lastTypingAt = null;
    return "typing_stopped";
  }
}
