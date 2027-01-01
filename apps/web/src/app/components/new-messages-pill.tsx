import { ArrowDown } from "lucide-react";

interface NewMessagesPillProps {
  onClick: () => void;
}

/**
 * O `NewMessagesPill` do design system (frames "Conversa / Lista / Novas mensagens abaixo" e "… com
 * foco"): na base do Histórico, centrada e por cima dele. Não diz quantas Mensagens chegaram, porque
 * contar as não vistas é das Não lidas (PRD da F05, H6).
 */
export function NewMessagesPill({ onClick }: NewMessagesPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute -bottom-2.5 left-1/2 flex h-7 -translate-x-1/2 items-center gap-2 rounded-pill bg-primary px-3 text-small font-bold text-on-primary shadow-2 hover:bg-primary-hover"
    >
      <ArrowDown className="size-4" aria-hidden />
      Novas mensagens
    </button>
  );
}
