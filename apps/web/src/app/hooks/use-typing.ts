"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useRealtime } from "../components/realtime-provider";
import { typingKey } from "../utils/swr-keys";
import { activeTyping, type TypingEntry, type TypingPerson } from "../utils/typing";
import { TypingEmitter, type TypingSignal } from "../utils/typing-emitter";

const NO_ONE: TypingEntry[] = [];

/**
 * As Pessoas escrevendo na Conversa, pelos Avisos de digitando que o tempo real põe no cache (spec
 * da F05, "Aviso de digitando"). Cada aviso sai quando vence: o hook agenda um novo render para o
 * próximo vencimento.
 */
export function useTypingPeople(conversationId: string): TypingPerson[] {
  const { data = NO_ONE } = useSWR<TypingEntry[]>(typingKey(conversationId), null);
  const [now, setNow] = useState(() => Date.now());
  const active = useMemo(() => activeTyping(data, now), [data, now]);

  useEffect(() => {
    if (active.length === 0) {
      return;
    }
    const next = Math.min(...active.map(({ until }) => until));
    const timer = setTimeout(() => setNow(Date.now()), next - Date.now());
    return () => clearTimeout(timer);
  }, [active]);

  return useMemo(() => active.map(({ person }) => person), [active]);
}

/** O que o campo de Mensagem avisa ao tempo real: o texto mudou, ou a Mensagem foi enviada. */
export interface TypingSignals {
  changed: (text: string) => void;
  sent: () => void;
}

/**
 * Emite o Aviso de digitando do campo de Mensagem da Conversa, pelo `TypingEmitter` (spec da F05,
 * "Aviso de digitando"). Sair da Conversa, pela troca dela ou pela desmontagem, encerra o aviso.
 */
export function useTypingSignals(conversationId: string): TypingSignals {
  const { emitTyping } = useRealtime();
  // Uma instância por campo: o `stopped` da troca de Conversa zera o estado dela.
  const [emitter] = useState(() => new TypingEmitter());

  useEffect(
    () => () => {
      const signal = emitter.stopped();
      if (signal) {
        emitTyping(signal, conversationId);
      }
    },
    [emitter, conversationId, emitTyping],
  );

  return useMemo(() => {
    const emit = (signal: TypingSignal) => {
      if (signal) {
        emitTyping(signal, conversationId);
      }
    };
    return {
      changed: (text) => emit(emitter.changed(text, Date.now())),
      sent: () => emit(emitter.stopped()),
    };
  }, [emitter, conversationId, emitTyping]);
}
