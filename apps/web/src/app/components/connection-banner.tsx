"use client";

import { WifiOff } from "lucide-react";
import { useIsRealtimeDown } from "./realtime-provider";

/** O texto da faixa (PRD da F05, H8). */
export const CONNECTION_BANNER_TEXT = "Sem conexão. Tentando reconectar…";

/**
 * A faixa de conexão, no topo da coluna da Conversa (frame `Casca / Banner de reconexão`): aparece
 * quando o tempo real fica caído pela `espera da faixa de conexão` e some ao reconectar (spec da F05,
 * "BFF e telas"). O `role="status"` existe desde o começo, vazio, para o leitor de tela anunciar o
 * texto quando ele entra, sem mover o foco.
 */
export function ConnectionBanner() {
  const isDown = useIsRealtimeDown();
  return (
    <div role="status">
      {isDown && (
        <p className="flex items-center justify-center gap-2 bg-warning px-4 py-1 text-small font-bold text-on-warning">
          <WifiOff className="size-4" aria-hidden />
          {CONNECTION_BANNER_TEXT}
        </p>
      )}
    </div>
  );
}
