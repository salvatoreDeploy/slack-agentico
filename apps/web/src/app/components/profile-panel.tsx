"use client";

import { MessageSquare, X } from "lucide-react";
import { unstable_rethrow, usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { getProfile, type GetProfileState } from "../actions/get-profile";
import { openDirectConversation } from "../actions/open-direct-conversation";
import type { PersonProfile } from "../services/chat-api";
import { cn } from "../utils/cn";
import { focusComposerWhenReady } from "../utils/focus-composer";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { MESSAGE_COMPOSER_ID } from "./message-composer";
import { useOpenProfile, useProfilePanel } from "./profile-panel-context";

// Textos dos frames "Painel de perfil / <Estado>" do Pencil, donos do microtexto.
const TITLE = "Perfil";
const NOT_FOUND = "Este perfil não está mais disponível.";
const LOAD_FAILED_TITLE = "Não foi possível carregar o perfil";
const LOAD_FAILED_DESCRIPTION = "Verifique sua conexão e tente de novo.";
const OPEN_FAILED = "Não foi possível abrir a conversa. Tente de novo.";
/** Os campos que chegam com a F09, com o rótulo e "—" até lá (PRD da F04, H4). */
const EMPTY_FIELDS = ["Cargo", "Telefone", "Status", "Presença"] as const;
const EMPTY_VALUE = "—";

/**
 * O painel de perfil, à direita da Conversa (spec da F04, "Painel de perfil"): não é modal, e a
 * Conversa continua usável com ele aberto. Abrir, também trocando de Pessoa, leva o foco ao título;
 * Esc dentro do painel e "Fechar perfil" o fecham e devolvem o foco ao botão que o abriu. O corpo
 * remonta a cada abertura, e a leitura do perfil recomeça.
 */
export function ProfilePanel() {
  const openProfile = useOpenProfile();
  const { close } = useProfilePanel();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const request = openProfile?.request;

  useEffect(() => {
    if (request !== undefined) {
      titleRef.current?.focus();
    }
  }, [request]);

  if (openProfile === null) {
    return null;
  }

  function closeAndReturnFocus() {
    const trigger = openProfile?.trigger;
    close();
    if (trigger?.isConnected) {
      trigger.focus();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAndReturnFocus();
    }
  }

  return (
    <aside
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      className="flex w-panel shrink-0 animate-slide-in flex-col border-l border-border-subtle bg-surface"
    >
      <header className="flex h-header shrink-0 items-center justify-between border-b border-border-subtle pr-2 pl-5">
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="text-title font-black text-fg focus:outline-none">
          {TITLE}
        </h2>
        <button
          type="button"
          onClick={closeAndReturnFocus}
          className={cn(
            "flex size-9 items-center justify-center rounded-control text-fg-muted transition-colors duration-100",
            "hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          )}
        >
          <X className="size-5" aria-hidden />
          <span className="sr-only">Fechar perfil</span>
        </button>
      </header>
      <ProfileBody key={openProfile.request} personId={openProfile.personId} onOpened={close} />
    </aside>
  );
}

interface ProfileBodyProps {
  personId: string;
  /** Fecha o painel depois de abrir a Conversa direta. */
  onOpened: () => void;
}

/** O corpo do painel: Carregando, o perfil, Pessoa não encontrada ou o erro ao carregar. */
function ProfileBody({ personId, onOpened }: ProfileBodyProps) {
  const returnPath = usePathname();
  const [result, setResult] = useState<GetProfileState | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // A resposta que chega depois de outra leitura começar é descartada.
    let isCurrent = true;
    void getProfile(personId, returnPath)
      .catch(() => ({ status: "failed" }) as const)
      .then((loaded) => {
        if (isCurrent) {
          setResult(loaded);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [personId, returnPath, attempt]);

  if (result === null) {
    return (
      <div role="status" aria-label="Carregando o perfil" aria-busy className="flex flex-col gap-4 p-5">
        <span className="size-24 rounded-panel bg-surface-inset" />
        <span className="h-6 w-48 rounded bg-surface-inset" />
        <span className="h-4 w-32 rounded bg-surface-inset" />
      </div>
    );
  }

  if (result.status === "not_found") {
    return (
      <div className="flex flex-col items-center px-11 py-17 text-center">
        <p className="text-body text-fg">{NOT_FOUND}</p>
      </div>
    );
  }

  if (result.status === "failed") {
    return (
      <div className="flex flex-col items-center gap-3 px-11 py-17 text-center">
        <div role="alert" className="flex flex-col gap-1">
          <p className="text-body font-bold text-fg">{LOAD_FAILED_TITLE}</p>
          <p className="text-body text-fg-muted">{LOAD_FAILED_DESCRIPTION}</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setResult(null);
            setAttempt((current) => current + 1);
          }}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  return <Profile person={result.person} returnPath={returnPath} onOpened={onOpened} />;
}

interface ProfileProps {
  person: PersonProfile;
  /** A página em que o painel abriu, para o `voltar` de uma Sessão que venceu. */
  returnPath: string;
  onOpened: () => void;
}

/**
 * O perfil e "Enviar mensagem", que abre a Conversa direta pela Server Action de "Nova conversa".
 * Num endereço novo, a casca fecha o painel e o foco vai ao campo de Mensagem quando ele aparece.
 * No mesmo endereço, como no perfil da outra Pessoa da Conversa direta aberta, o painel fecha
 * quando a transição termina sem falha.
 */
function Profile({ person, returnPath, onOpened }: ProfileProps) {
  const [isOpening, startOpening] = useTransition();
  const [openFailed, setOpenFailed] = useState(false);
  const hasRequestedOpen = useRef(false);
  const stopWaitingComposer = useRef<() => void>(() => {});

  useEffect(() => {
    if (!isOpening && hasRequestedOpen.current) {
      hasRequestedOpen.current = false;
      stopWaitingComposer.current();
      onOpened();
      document.getElementById(MESSAGE_COMPOSER_ID)?.focus();
    }
  }, [isOpening, onOpened]);

  function sendMessage() {
    setOpenFailed(false);
    hasRequestedOpen.current = true;
    stopWaitingComposer.current = focusComposerWhenReady(document.getElementById(MESSAGE_COMPOSER_ID));
    startOpening(async () => {
      const opened = await openDirectConversation(person.id, returnPath).catch((error: unknown) => {
        unstable_rethrow(error);
        return { status: "failed" } as const;
      });
      if (opened?.status === "failed") {
        hasRequestedOpen.current = false;
        stopWaitingComposer.current();
        setOpenFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5 overflow-y-auto p-5">
      <Avatar id={person.id} name={person.name} className="size-24 rounded-panel text-title" />
      <div className="flex flex-col gap-1">
        <p className="text-title font-black text-fg">{person.name}</p>
        <p className="text-body text-fg-muted">@{person.username}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button type="button" variant="secondary" loading={isOpening} onClick={sendMessage} className="self-start">
          {!isOpening && <MessageSquare className="size-4" aria-hidden />}
          Enviar mensagem
        </Button>
        {openFailed && (
          <p role="alert" className="text-small text-danger-fg">
            {OPEN_FAILED}
          </p>
        )}
      </div>
      <dl className="flex flex-col gap-3 border-t border-border-subtle pt-5">
        {EMPTY_FIELDS.map((label) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-small text-fg-muted">{label}</dt>
            <dd className="text-body text-fg">{EMPTY_VALUE}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
