"use client";

import { useCallback } from "react";
import useSWR, { type Key } from "swr";
import { useSeedFromServer } from "./use-seed-from-server";

/**
 * Uma leitura do cache do SWR com o dado inicial vindo de um Server Component (spec da F05, "BFF e
 * telas"). Cada leitura nova do servidor substitui o que está no cache; o `fallbackData` sozinho
 * ficaria com o cache antigo ao voltar à página. Sem `fetcher`, o dado só muda pelo servidor e pelos
 * eventos do tempo real.
 */
export function useServerSeededSWR<T>(key: Key, serverData: T, fetcher: (() => Promise<T>) | null = null) {
  const response = useSWR<T>(key, fetcher, { fallbackData: serverData });
  const { mutate } = response;
  const seed = useCallback((next: T) => void mutate(next, { revalidate: false }), [mutate]);
  useSeedFromServer(serverData, seed);
  return response;
}
