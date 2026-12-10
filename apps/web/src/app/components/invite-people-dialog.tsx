"use client";

import { Check, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { invitePeople } from "../actions/invite-people";
import { searchPeople } from "../actions/search-people";
import type { PersonSearchResult } from "../services/chat-api";
import { cn } from "../utils/cn";
import { channelPath } from "../utils/conversation-path";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { DialogBody, DialogClose, DialogFooter, DialogHeader } from "./dialog";

/** O aviso de histórico do modo normal (PRD da F03, H3). */
export const INVITE_HISTORY_NOTICE = "Quem você convidar vê todo o histórico do canal.";

/** `tamanho do Convite`: quantas Pessoas cabem num Convite (LLD, "Valores e configuração"). */
export const INVITE_MAX_PEOPLE = 50;

/** `espera da busca de Pessoas`, depois da última tecla (LLD, "Valores e configuração"). */
const SEARCH_DELAY_MS = 250;

type Results =
  | { status: "idle" }
  | { status: "ok"; people: PersonSearchResult[] }
  | { status: "failed" };

interface InvitePeopleDialogProps {
  conversationId: string;
  channelName: string;
  /** O aviso abaixo do título: o de histórico, no modo normal. */
  description?: string;
  /** O botão da esquerda, que fecha sem convidar: "Cancelar", ou "Pular" no modo de criação. */
  dismissLabel?: string;
  /** Chamado depois do Convite, para quem abriu fechar o diálogo. */
  onDone: () => void;
}

/**
 * O conteúdo do diálogo "Convidar pessoas para #nome" (spec da F03, "BFF e telas"), dentro de um
 * `Dialog` de quem o abre. A busca espera a `espera da busca de Pessoas` depois da última tecla, e a
 * resposta de uma busca que ficou para trás é descartada. Os resultados ficam no corpo, abaixo das
 * fichas: o campo é um combobox com as setas e o Enter, e o Esc fecha o diálogo, pelo Radix.
 */
export function InvitePeopleDialog({
  conversationId,
  channelName,
  description,
  dismissLabel = "Cancelar",
  onDone,
}: InvitePeopleDialogProps) {
  const [term, setTerm] = useState("");
  const [lastResults, setResults] = useState<Results>({ status: "idle" });
  const [chosen, setChosen] = useState<PersonSearchResult[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [inviteFailed, setInviteFailed] = useState(false);
  const [isSending, startSending] = useTransition();
  const latestSearch = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const trimmed = term.trim();
  useEffect(() => {
    // Numerar a busca descarta também a resposta que ainda chega depois de o campo ficar vazio.
    const search = ++latestSearch.current;
    if (trimmed === "") {
      return;
    }
    const timer = setTimeout(() => {
      void searchPeople(trimmed, conversationId, channelPath(conversationId))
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
  }, [conversationId, trimmed]);

  // O campo vazio não busca e esconde os resultados.
  const results: Results = trimmed === "" ? { status: "idle" } : lastResults;
  const chosenIds = new Set(chosen.map((person) => person.id));
  const isFull = chosen.length >= INVITE_MAX_PEOPLE;
  const people = results.status === "ok" ? results.people : [];
  const isChoosable = (person: PersonSearchResult) =>
    !person.is_participant && (chosenIds.has(person.id) || !isFull);
  const choosable = people.filter(isChoosable);

  function toggle(person: PersonSearchResult) {
    if (isSending || !isChoosable(person)) {
      return;
    }
    setInviteFailed(false);
    setChosen((current) =>
      current.some((item) => item.id === person.id)
        ? current.filter((item) => item.id !== person.id)
        : [...current, person],
    );
  }

  function unchoose(person: PersonSearchResult) {
    setInviteFailed(false);
    setChosen((current) => current.filter((item) => item.id !== person.id));
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (choosable.length === 0) {
        return;
      }
      const index = choosable.findIndex((person) => person.id === activeId);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = index === -1 ? (step === 1 ? 0 : choosable.length - 1) : (index + step + choosable.length) % choosable.length;
      setActiveId(choosable[next].id);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const active = choosable.find((person) => person.id === activeId);
      if (active) {
        toggle(active);
      }
    }
  }

  function invite() {
    setInviteFailed(false);
    startSending(async () => {
      const result = await invitePeople(
        conversationId,
        chosen.map((person) => person.id),
      ).catch(() => ({ status: "failed" }) as const);
      if (result.status === "invited") {
        onDone();
      } else {
        setInviteFailed(true);
      }
    });
  }

  const optionId = (person: PersonSearchResult) => `${listboxId}-${person.id}`;
  const hasList = results.status === "ok" && people.length > 0;

  return (
    <>
      <DialogHeader title={`Convidar pessoas para #${channelName}`} description={description} />
      <DialogBody className="gap-3 px-4">
        <div className="relative px-2">
          <Search className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            role="combobox"
            aria-label="Buscar pessoas"
            aria-autocomplete="list"
            aria-expanded={hasList}
            aria-controls={listboxId}
            aria-activedescendant={activeId ? `${listboxId}-${activeId}` : undefined}
            placeholder="Buscar por nome ou @usuário"
            autoComplete="off"
            value={term}
            disabled={isSending}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={onKeyDown}
            className={cn(
              "h-9 w-full rounded-control border border-border-strong bg-surface pr-3 pl-9 text-body text-fg placeholder:text-fg-muted",
              "focus-visible:border-focus focus-visible:ring-4 focus-visible:ring-focus/30 focus-visible:outline-none",
              "disabled:opacity-50",
            )}
          />
        </div>

        {chosen.length > 0 && (
          <ul aria-label="Pessoas escolhidas" className="flex flex-wrap gap-2 px-2">
            {chosen.map((person) => (
              <li
                key={person.id}
                className="inline-flex items-center gap-1 rounded-pill bg-surface-subtle py-0.5 pr-1 pl-3 text-small font-bold text-fg"
              >
                {person.name}
                <button
                  type="button"
                  aria-label={`Tirar ${person.name}`}
                  disabled={isSending}
                  onClick={() => unchoose(person)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-control text-fg-muted transition-colors duration-100",
                    "hover:bg-surface-raised hover:text-fg disabled:opacity-50",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
                  )}
                >
                  <X className="size-[18px]" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        {isFull && <p className="px-2 text-small text-fg-muted">Convide até {INVITE_MAX_PEOPLE} pessoas de cada vez.</p>}

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Pessoas encontradas"
          aria-multiselectable
          hidden={!hasList}
          className="flex max-h-72 flex-col overflow-y-auto"
        >
          {people.map((person) => {
            const isChosen = chosenIds.has(person.id);
            const isDisabled = !isChoosable(person);
            return (
              <li
                key={person.id}
                id={optionId(person)}
                role="option"
                aria-selected={isChosen}
                aria-disabled={isDisabled || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => toggle(person)}
                onMouseEnter={() => !isDisabled && setActiveId(person.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-item p-2",
                  activeId === person.id && "bg-surface-subtle",
                  isDisabled && "cursor-default opacity-50",
                )}
              >
                <Avatar id={person.id} name={person.name} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate text-body">
                    <span className="font-bold text-fg">{person.name}</span>
                    {person.is_participant && <span className="text-small text-fg-muted"> Participante</span>}
                  </p>
                  <p className="truncate text-small text-fg-muted">@{person.username}</p>
                </div>
                {isChosen && <Check className="size-4 text-primary" aria-hidden />}
              </li>
            );
          })}
        </ul>

        {results.status === "ok" && people.length === 0 && (
          <p role="status" className="py-3 pl-2 text-body text-fg-muted">
            Ninguém encontrado com esse nome ou @usuário.
          </p>
        )}
        {results.status === "failed" && (
          <p role="alert" className="py-3 pl-2 text-body text-danger-fg">
            Não foi possível buscar agora. Tente de novo.
          </p>
        )}
        {inviteFailed && (
          <p role="alert" className="text-small text-danger-fg">
            Não foi possível convidar as pessoas. Tente de novo.
          </p>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="secondary" disabled={isSending}>
            {dismissLabel}
          </Button>
        </DialogClose>
        <Button type="button" loading={isSending} disabled={chosen.length === 0} onClick={invite}>
          Convidar
        </Button>
      </DialogFooter>
    </>
  );
}
