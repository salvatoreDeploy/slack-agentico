"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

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
  // O último item visto no fim. Uma página anterior muda o primeiro item, e a confirmação de uma
  // Mensagem desta aba mantém a chave: só um item novo no fim, com a lista longe dele, mostra a pílula.
  const [seenKey, setSeenKey] = useState(lastKey);
  if (isAtEnd && lastKey !== seenKey) {
    setSeenKey(lastKey);
  }
  const hasNewItems = !isAtEnd && lastKey !== seenKey;

  // A altura e a rolagem depois do último render ou da última rolagem, com o último item de então.
  const geometry = useRef<{ height: number; top: number; key: string | undefined } | null>(null);

  // Um item novo no fim, com a Pessoa lendo acima, não mexe na tela. O Chrome e o Firefox ancoram a
  // rolagem sozinhos; sem a ancoragem (o Safari), a posição contada a partir do fim não muda, e o que
  // está na tela subiria a altura do item: a lista devolve essa altura à rolagem.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const previous = geometry.current;
    if (previous && lastKey !== previous.key && Math.abs(previous.top) > END_TOLERANCE_PX) {
      const grown = scroller.scrollHeight - previous.height;
      if (grown > 0 && Math.abs(scroller.scrollTop - previous.top) < 1) {
        scroller.scrollTop = previous.top - grown;
      }
    }
    geometry.current = { height: scroller.scrollHeight, top: scroller.scrollTop, key: lastKey };
  });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const onScroll = () => {
      if (geometry.current) {
        geometry.current = { ...geometry.current, height: scroller.scrollHeight, top: scroller.scrollTop };
      }
      setIsAtEnd(Math.abs(scroller.scrollTop) <= END_TOLERANCE_PX);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [scrollerRef]);

  const scrollToEnd = useCallback(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
    setIsAtEnd(true);
  }, [scrollerRef]);

  return { hasNewItems, scrollToEnd };
}
