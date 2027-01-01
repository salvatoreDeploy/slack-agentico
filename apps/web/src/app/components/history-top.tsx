import { CircleAlert } from "lucide-react";
import type { OlderPageState } from "../hooks/use-conversation-history";
import { Button } from "./button";
import { Spinner } from "./spinner";

interface HistoryTopProps {
  state: OlderPageState;
  onRetry: () => void;
}

/**
 * O topo do Histórico enquanto a página anterior carrega ou depois da falha (frames "Conversa / Lista
 * / Carregando anteriores" e "Conversa / Lista / Falha ao carregar anteriores"). Sem leitura em
 * curso nem falha, não mostra nada.
 */
export function HistoryTop({ state, onRetry }: HistoryTopProps) {
  if (state === "loading") {
    return (
      <div className="flex h-12 shrink-0 items-center justify-center">
        <Spinner label="Carregando mensagens anteriores" />
      </div>
    );
  }
  if (state === "failed") {
    return (
      <div className="flex h-12 shrink-0 items-center justify-center gap-2 text-small text-danger-fg">
        <CircleAlert className="size-4 shrink-0" aria-hidden />
        <span role="alert">Não foi possível carregar as mensagens anteriores.</span>
        <Button type="button" variant="link" size="inline" onClick={onRetry}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  return null;
}
