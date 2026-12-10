"use client";

import { Plus, Search } from "lucide-react";
import { unstable_rethrow, usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { openDirectConversation } from "../actions/open-direct-conversation";
import { searchPeople } from "../actions/search-people";
import type { PersonSearchResult } from "../services/chat-api";
import { cn } from "../utils/cn";
import { Avatar } from "./avatar";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "./dialog";
import { MESSAGE_COMPOSER_ID } from "./message-composer";

// Textos dos frames "Diálogos / Nova conversa / <Estado>" do Pencil, donos do microtexto.
const DESCRIPTION = "Escolha alguém para conversar em particular.";
const INSTRUCTION = "Busque por nome ou @usuário";
const SEARCH_PLACEHOLDER = "Buscar por nome ou @usuário";
const NOBODY_FOUND = "Ninguém encontrado com esse nome ou @usuário.";
const SEARCH_FAILED = "Não foi possível buscar agora. Tente de novo.";
const OPEN_FAILED = "Não foi possível abrir a conversa. Tente de novo.";

/** `espera da busca de Pessoas`, depois da última tecla (LLD, "Valores e configuração"). */
const SEARCH_DELAY_MS = 250;

type Results = { status: "idle" } | { status: "ok"; people: PersonSearchResult[] } | { status: "failed" };

interface NewConversationDialogProps {
  /** A Pessoa da Sessão, que aparece nos resultados com "(você)". */
  viewerId: string;
}

/**
 * O botão "Nova conversa" da seção Conversas diretas e o diálogo que ele abre (spec da F04, "Nova
 * conversa"). O diálogo fica em "Abrindo" até o endereço mudar para a Conversa escolhida; aí fecha
 * e leva o foco ao campo de Mensagem, em vez de devolvê-lo ao botão. Fechado de outro jeito, o foco
 * volta ao botão. A barra lateral fica no layout e não desmonta, então a troca de endereço zera o
 * estado, como em "Criar canal".
 */
export function NewConversationDialog({ viewerId }: NewConversationDialogProps) {
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const hasNavigated = openedAt !== null && openedAt !== pathname;
  if (hasNavigated) {
    setOpenedAt(null);
  }
  // Gravados nos tratadores de evento e lidos ao fechar: a escolha que está abrindo uma Conversa, e o
  // campo de Mensagem da página em que o diálogo abriu, que ainda pode estar no DOM nesse momento.
  const isOpeningConversation = useRef(false);
  const previousComposer = useRef<HTMLElement | null>(null);

  return (
    <Dialog
      open={openedAt === pathname}
      onOpenChange={(open) => {
        if (open) {
          isOpeningConversation.current = false;
          previousComposer.current = document.getElementById(MESSAGE_COMPOSER_ID);
        }
        setOpenedAt(open ? pathname : null);
      }}
    >
      <DialogPrimitive.Trigger className="flex h-7 w-full items-center gap-2 rounded-item px-2 text-body text-sidebar-fg hover:bg-sidebar-hover">
        <Plus className="size-4" aria-hidden />
        <span className="truncate">Nova conversa</span>
      </DialogPrimitive.Trigger>
      <DialogContent
        onCloseAutoFocus={(event) => {
          if (isOpeningConversation.current) {
            isOpeningConversation.current = false;
            event.preventDefault();
            focusComposerWhenReady(previousComposer.current);
          }
        }}
      >
        <DialogHeader title="Nova conversa" description={DESCRIPTION} />
        <NewConversationSearch
          viewerId={viewerId}
          returnPath={pathname}
          onOpening={(isOpening) => (isOpeningConversation.current = isOpening)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Quanto o diálogo espera o campo de Mensagem da Conversa aparecer, depois de fechar. */
const COMPOSER_WAIT_MS = 5000;

/**
 * Leva o foco ao campo de Mensagem quando ele aparece. O endereço muda antes da Conversa carregar,
 * com o carregamento da casca no lugar dela: o campo pode ainda não existir, e o da página anterior
 * pode ainda estar no DOM.
 */
function focusComposerWhenReady(previous: HTMLElement | null) {
  const focus = () => {
    const composer = document.getElementById(MESSAGE_COMPOSER_ID);
    if (!composer || composer === previous) {
      return false;
    }
    composer.focus();
    return true;
  };
  if (focus()) {
    return;
  }
  const observer = new MutationObserver(() => {
    if (focus()) {
      observer.disconnect();
      clearTimeout(timer);
    }
  });
  const timer = setTimeout(() => observer.disconnect(), COMPOSER_WAIT_MS);
  observer.observe(document.body, { childList: true, subtree: true });
}

interface NewConversationSearchProps {
  viewerId: string;
  /** A página em que o diálogo abriu, para o `voltar` de uma Sessão que venceu. */
  returnPath: string;
  /** Avisa quando uma escolha começa a abrir a Conversa (`true`) e quando a abertura falha (`false`). */
  onOpening: (isOpening: boolean) => void;
}

/**
 * A busca de "Nova conversa": o combobox do Convite, com as setas, o Enter e o Esc, mas com uma
 * escolha só e sem fichas. A busca espera a `espera da busca de Pessoas` depois da última tecla, e a
 * resposta de uma busca que ficou para trás é descartada.
 */
function NewConversationSearch({ viewerId, returnPath, onOpening }: NewConversationSearchProps) {
  const [term, setTerm] = useState("");
  const [lastResults, setResults] = useState<Results>({ status: "idle" });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openFailed, setOpenFailed] = useState(false);
  const [isOpening, startOpening] = useTransition();
  const latestSearch = useRef(0);
  const listboxId = useId();

  const trimmed = term.trim();
  useEffect(() => {
    // Numerar a busca descarta também a resposta que ainda chega depois de o campo ficar vazio.
    const search = ++latestSearch.current;
    if (trimmed === "") {
      return;
    }
    const timer = setTimeout(() => {
      void searchPeople(trimmed, null, returnPath)
        .catch(() => ({ status: "failed" }) as const)
        .then((result) => {
          if (search !== latestSearch.current) {
            return;
          }
          setResults(result.status === "ok" ? { status: "ok", people: result.people } : { status: "failed" });
          setActiveId(null);
        });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [trimmed, returnPath]);

  // O campo vazio não busca e mostra só a instrução.
  const results: Results = trimmed === "" ? { status: "idle" } : lastResults;
  const people = results.status === "ok" ? results.people : [];
  const hasList = people.length > 0;

  function choose(person: PersonSearchResult) {
    if (isOpening) {
      return;
    }
    setOpenFailed(false);
    onOpening(true);
    startOpening(async () => {
      // No sucesso, a ação leva à Conversa, e a troca de endereço fecha o diálogo.
      const result = await openDirectConversation(person.id, returnPath).catch((error: unknown) => {
        unstable_rethrow(error);
        return { status: "failed" } as const;
      });
      if (result?.status === "failed") {
        onOpening(false);
        setOpenFailed(true);
      }
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (people.length === 0) {
        return;
      }
      const index = people.findIndex((person) => person.id === activeId);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = index === -1 ? (step === 1 ? 0 : people.length - 1) : (index + step + people.length) % people.length;
      setActiveId(people[next].id);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const active = people.find((person) => person.id === activeId);
      if (active) {
        choose(active);
      }
    }
  }

  return (
    <>
      <DialogBody className="gap-3 px-4 pb-6">
        <div className="relative px-2">
          <Search className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-label="Buscar pessoas"
            aria-autocomplete="list"
            aria-expanded={hasList}
            aria-controls={listboxId}
            aria-activedescendant={activeId ? `${listboxId}-${activeId}` : undefined}
            placeholder={SEARCH_PLACEHOLDER}
            autoComplete="off"
            value={term}
            readOnly={isOpening}
            aria-disabled={isOpening || undefined}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpenFailed(false);
            }}
            onKeyDown={onKeyDown}
            className={cn(
              "h-9 w-full rounded-control border border-border-strong bg-surface pr-3 pl-9 text-body text-fg placeholder:text-fg-muted",
              "focus-visible:border-focus focus-visible:ring-4 focus-visible:ring-focus/30 focus-visible:outline-none",
              isOpening && "opacity-50",
            )}
          />
        </div>

        {results.status === "idle" && <p className="py-3 text-center text-body text-fg">{INSTRUCTION}</p>}

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Pessoas encontradas"
          aria-busy={isOpening || undefined}
          hidden={!hasList}
          className={cn("flex max-h-72 flex-col overflow-y-auto", isOpening && "opacity-50")}
        >
          {people.map((person) => {
            const isViewer = person.id === viewerId;
            return (
              <li
                key={person.id}
                id={`${listboxId}-${person.id}`}
                role="option"
                aria-selected={activeId === person.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(person)}
                onMouseEnter={() => setActiveId(person.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-item p-2",
                  activeId === person.id && "bg-surface-subtle",
                  isOpening && "cursor-default",
                )}
              >
                <Avatar id={person.id} name={person.name} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate text-body">
                    <span className="font-bold text-fg">{person.name}</span>
                    {isViewer && <span className="text-fg-muted"> (você)</span>}
                  </p>
                  <p className="truncate text-small text-fg-muted">@{person.username}</p>
                </div>
              </li>
            );
          })}
        </ul>

        {results.status === "ok" && people.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-6">
            <span className="flex size-12 items-center justify-center rounded-card bg-surface-inset text-fg">
              <Search className="size-6" aria-hidden />
            </span>
            <p role="status" className="text-center text-body text-fg-muted">
              {NOBODY_FOUND}
            </p>
          </div>
        )}
        {results.status === "failed" && (
          <p role="alert" className="py-3 pl-2 text-body text-danger-fg">
            {SEARCH_FAILED}
          </p>
        )}
        {openFailed && (
          <p role="alert" className="text-body text-danger-fg">
            {OPEN_FAILED}
          </p>
        )}
      </DialogBody>
    </>
  );
}
