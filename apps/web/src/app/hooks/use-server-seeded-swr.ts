"use client";

import { useEffect } from "react";
import useSWR, { type Key } from "swr";

/**
 * Uma leitura do cache do SWR com o dado inicial vindo de um Server Component (spec da F05, "BFF e
 * telas"). Cada leitura nova do servidor (abrir a página de novo, um `revalidatePath`) substitui o que
 * está no cache, sem nova requisição; o `fallbackData` sozinho ficaria com o cache antigo.
 */
export function useServerSeededSWR<T>(key: Key, serverData: T, fetcher: () => Promise<T>) {
  const response = useSWR<T>(key, fetcher, { fallbackData: serverData });
  const { mutate } = response;
  useEffect(() => {
    void mutate(serverData, { revalidate: false });
  }, [mutate, serverData]);
  return response;
}
