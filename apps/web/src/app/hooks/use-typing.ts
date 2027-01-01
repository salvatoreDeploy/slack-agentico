"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { typingKey } from "../utils/swr-keys";
import { activeTyping, type TypingEntry, type TypingPerson } from "../utils/typing";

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
