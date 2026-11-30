import { Hash, Lock } from "lucide-react";
import type { ChannelType } from "../services/chat-api";
import { cn } from "../utils/cn";

interface ChannelIconProps {
  type: ChannelType;
  className?: string;
}

/**
 * O ícone do Canal: o `#` do Canal público, decorativo, e o cadeado do Canal privado, com o nome
 * acessível "Canal privado", porque só ele diz ao leitor de tela que o Canal é privado.
 */
export function ChannelIcon({ type, className }: ChannelIconProps) {
  const classes = cn("size-4 shrink-0", className);
  return type === "private_channel" ? (
    <Lock className={classes} role="img" aria-label="Canal privado" />
  ) : (
    <Hash className={classes} aria-hidden />
  );
}
