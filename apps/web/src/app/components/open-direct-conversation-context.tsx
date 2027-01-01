"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DirectConversationListItem } from "../services/chat-api";

interface OpenDirectConversationState {
  /** A Conversa direta aberta na página, registrada por ela. */
  open: DirectConversationListItem | null;
  setOpen: (update: (current: DirectConversationListItem | null) => DirectConversationListItem | null) => void;
}

const OpenDirectConversationContext = createContext<OpenDirectConversationState | null>(null);

function useOpenDirectConversationState(): OpenDirectConversationState {
  const state = useContext(OpenDirectConversationContext);
  if (!state) {
    throw new Error("O contexto da Conversa direta aberta falta na casca.");
  }
  return state;
}

/**
 * Guarda a Conversa direta aberta, para a barra lateral mostrar a linha dela enquanto a API ainda
 * não a traz, porque ela não tem Mensagem (spec da F04, "Barra lateral"). Nada é gravado: ao sair
 * da Conversa, a linha some.
 */
export function OpenDirectConversationProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<DirectConversationListItem | null>(null);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <OpenDirectConversationContext value={value}>{children}</OpenDirectConversationContext>;
}

/** A Conversa direta aberta na página, ou `null` fora de uma. */
export function useOpenDirectConversation(): DirectConversationListItem | null {
  return useOpenDirectConversationState().open;
}

/** Registra a Conversa direta da página enquanto ela está aberta. */
export function RegisterOpenDirectConversation({ conversation }: { conversation: DirectConversationListItem }) {
  const { setOpen } = useOpenDirectConversationState();
  const { id, is_self: isSelf, counterpart } = conversation;
  const counterpartId = counterpart?.id;
  const counterpartName = counterpart?.name;
  const counterpartUsername = counterpart?.username;
  useEffect(() => {
    const registered: DirectConversationListItem = {
      id,
      is_self: isSelf,
      counterpart:
        counterpartId && counterpartName !== undefined && counterpartUsername !== undefined
          ? { id: counterpartId, name: counterpartName, username: counterpartUsername }
          : null,
    };
    setOpen(() => registered);
    return () => setOpen((current) => (current?.id === id ? null : current));
  }, [setOpen, id, isSelf, counterpartId, counterpartName, counterpartUsername]);
  return null;
}
