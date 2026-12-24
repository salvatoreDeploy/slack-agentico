"use client";

import type { ReactNode } from "react";
import { SWRConfig, type SWRConfiguration } from "swr";

/**
 * Sem revalidação automática: os dados iniciais vêm dos Server Components, e abrir a página não lê
 * de novo (spec da F05, "BFF e telas"). Quem atualiza o cache são as leituras novas do servidor e,
 * com o tempo real, os eventos; a revalidação depois de uma queda é da reconexão.
 */
const SWR_OPTIONS: SWRConfiguration = {
  revalidateOnMount: false,
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

/** O cache do SWR da casca, um por aba. */
export function SwrProvider({ children }: { children: ReactNode }) {
  return <SWRConfig value={SWR_OPTIONS}>{children}</SWRConfig>;
}
