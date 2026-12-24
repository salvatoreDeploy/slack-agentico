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
  // Um cache por casca montada, e não o global do módulo: sair leva para fora da casca, e quem entra
  // depois, na mesma aba, não vê o que a Pessoa anterior leu.
  provider: () => new Map(),
};

/** O cache do SWR da casca, que vive enquanto ela está montada. */
export function SwrProvider({ children }: { children: ReactNode }) {
  return <SWRConfig value={SWR_OPTIONS}>{children}</SWRConfig>;
}
