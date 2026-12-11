"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/** O painel aberto: a Pessoa, o endereço em que abriu e o botão que o abriu, para devolver o foco. */
export interface OpenProfile {
  personId: string;
  openedAt: string;
  trigger: HTMLElement | null;
  /** Muda a cada abertura, inclusive da mesma Pessoa, para o painel ler o perfil de novo. */
  request: number;
}

interface ProfilePanelActions {
  open: (personId: string, trigger: HTMLElement | null) => void;
  close: () => void;
}

const ProfilePanelStateContext = createContext<OpenProfile | null>(null);
const ProfilePanelActionsContext = createContext<ProfilePanelActions | null>(null);

/**
 * O estado do painel de perfil, na casca (spec da F04, "Painel de perfil"). O painel fica aberto só
 * no endereço em que abriu: a troca de endereço zera o estado durante a renderização, então voltar
 * ao endereço não o reabre. As ações ficam num contexto à parte, estáveis no mesmo endereço, para as
 * Mensagens, que só abrem o painel, não renderizarem de novo a cada abertura.
 */
export function ProfilePanelProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [openProfile, setOpenProfile] = useState<OpenProfile | null>(null);
  if (openProfile !== null && openProfile.openedAt !== pathname) {
    setOpenProfile(null);
  }
  const actions = useMemo<ProfilePanelActions>(
    () => ({
      open: (personId, trigger) =>
        setOpenProfile((previous) => ({
          personId,
          openedAt: pathname,
          trigger,
          request: (previous?.request ?? 0) + 1,
        })),
      close: () => setOpenProfile(null),
    }),
    [pathname],
  );

  return (
    <ProfilePanelActionsContext value={actions}>
      <ProfilePanelStateContext value={openProfile}>{children}</ProfilePanelStateContext>
    </ProfilePanelActionsContext>
  );
}

/** O painel aberto, ou `null`. */
export function useOpenProfile(): OpenProfile | null {
  return useContext(ProfilePanelStateContext);
}

/** Abrir e fechar o painel de perfil. */
export function useProfilePanel(): ProfilePanelActions {
  const actions = useContext(ProfilePanelActionsContext);
  if (actions === null) {
    throw new Error("useProfilePanel fora do ProfilePanelProvider.");
  }
  return actions;
}
