"use client";

import { useEffect, useRef } from "react";

/**
 * Grava no cache do SWR cada leitura nova do servidor (abrir a página, um `revalidatePath`), uma vez
 * só, sem nova requisição (spec da F05, "BFF e telas"). A gravação ao montar põe o dado no cache, e
 * não só no `fallbackData`, para quem o muda depois (uma Mensagem confirmada, um evento) achar o que
 * mudar. Depois, o cache muda sem a mesma leitura do servidor ser gravada de novo por cima.
 */
export function useSeedFromServer<T>(serverData: T, seed: (serverData: T) => void) {
  const seeded = useRef<T | null>(null);
  useEffect(() => {
    if (seeded.current !== serverData) {
      seeded.current = serverData;
      seed(serverData);
    }
  }, [serverData, seed]);
}
