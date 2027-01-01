"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

/**
 * A distância do fim, em pixels, até onde a lista ainda conta como no fim: absorve o arredondamento
 * da rolagem, e não é regra do produto (plano da F05-T08, "Fim da lista").
 */
const END_TOLERANCE_PX = 8;

/**
 * A posição do Histórico em relação ao fim e a pílula "Novas mensagens" (spec da F05, "BFF e telas").
 * O contêiner é `flex-col-reverse`, e a rolagem conta a partir do fim: 0 é o fim, e ler acima deixa
 * o `scrollTop` negativo. A pílula aparece quando o último item muda com a lista longe do fim, e some
 * quando a lista chega ao fim.
 */
export function useHistoryScroll(scrollerRef: RefObject<HTMLElement | null>, lastKey: string | undefined) {
  const [isAtEnd, setIsAtEnd] = useState(true);
  const [hasNewItems, setHasNewItems] = useState(false);
  const [seenKey, setSeenKey] = useState(lastKey);

  // O último item mudou: uma página anterior muda o primeiro, e a confirmação de uma Mensagem desta
  // aba mantém a chave, então só um item novo no fim mostra a pílula.
  if (lastKey !== seenKey) {
    setSeenKey(lastKey);
    if (!isAtEnd) {
      setHasNewItems(true);
    }
  }

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const onScroll = () => {
      const atEnd = Math.abs(scroller.scrollTop) <= END_TOLERANCE_PX;
      setIsAtEnd(atEnd);
      if (atEnd) {
        setHasNewItems(false);
      }
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [scrollerRef]);

  const scrollToEnd = useCallback(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
    setIsAtEnd(true);
    setHasNewItems(false);
  }, [scrollerRef]);

  return { hasNewItems, scrollToEnd };
}
