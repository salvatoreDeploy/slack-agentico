"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DirectConversationListItem } from "../services/chat-api";

interface OpenDirectConversationState {
  /** A Conversa direta aberta na página, registrada por ela. */
  open: DirectConversationListItem | null;
  setOpen: (update: (current: DirectConversationListItem | null) => DirectConversationListItem | null) => void;
  /** Os ids das Conversas diretas que vieram da API para a barra lateral. */
  listedIds: ReadonlySet<string>;
}

const OpenDirectConversationContext = createContext<OpenDirectConversationState | null>(null);

function useOpenDirectConversationState(): OpenDirectConversationState {
  const state = useContext(OpenDirectConversationContext);
  if (!state) {
    throw new Error("O contexto da Conversa direta aberta falta na casca.");
  }
  return state;
}

interface OpenDirectConversationProviderProps {
  listedIds: string[];
  children: ReactNode;
}

/**
 * Guarda a Conversa direta aberta, para a barra lateral mostrar a linha dela enquanto a API ainda
 * não a traz, porque ela não tem Mensagem (spec da F04, "Barra lateral"). Nada é gravado: ao sair
 * da Conversa, a linha some.
 */
export function OpenDirectConversationProvider({ listedIds, children }: OpenDirectConversationProviderProps) {
  const [open, setOpen] = useState<DirectConversationListItem | null>(null);
  const listedKey = listedIds.join(",");
  const value = useMemo(
    () => ({ open, setOpen, listedIds: new Set(listedKey === "" ? [] : listedKey.split(",")) }),
    [open, listedKey],
  );
  return <OpenDirectConversationContext value={value}>{children}</OpenDirectConversationContext>;
}

/** A Conversa direta aberta na página, ou `null` fora de uma. */
export function useOpenDirectConversation(): DirectConversationListItem | null {
  return useOpenDirectConversationState().open;
}

/**
 * Se a Conversa é a direta aberta e ainda fora da lista da API: a primeira Mensagem nela revalida a
 * casca, para a linha passar a vir da API.
 */
export function useIsUnlistedDirectConversation(conversationId: string): boolean {
  const { open, listedIds } = useOpenDirectConversationState();
  return open?.id === conversationId && !listedIds.has(conversationId);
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
