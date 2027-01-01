import type { TypingStartedEvent } from "chat-events";

/** `duração do Aviso de digitando`: 5 s depois do último aviso recebido (LLD, "Valores e configuração"). */
export const TYPING_DURATION_MS = 5_000;

/** A Pessoa que escreve, como o `typing.started` a traz. */
export type TypingPerson = TypingStartedEvent["data"]["person"];

/** O aviso de uma Pessoa numa Conversa, com a hora em que ele vence. */
export interface TypingEntry {
  person: TypingPerson;
  until: number;
}

/**
 * O aviso da Pessoa, vencendo a `duração do Aviso de digitando` depois de `now`: o novo entra no fim,
 * e o renovado fica no lugar, para a ordem dos nomes no texto não mudar.
 */
export function withTyping(list: readonly TypingEntry[], person: TypingPerson, now: number): TypingEntry[] {
  const entry = { person, until: now + TYPING_DURATION_MS };
  return list.some((item) => item.person.id === person.id)
    ? list.map((item) => (item.person.id === person.id ? entry : item))
    : [...list, entry];
}

/** Sem o aviso da Pessoa: o `typing.stopped` dela, ou uma Mensagem dela na Conversa. */
export function withoutTyping(list: readonly TypingEntry[], personId: string): TypingEntry[] {
  return list.filter(({ person }) => person.id !== personId);
}

/** Os avisos que ainda não venceram em `now`, na ordem em que começaram. */
export function activeTyping(list: readonly TypingEntry[], now: number): TypingEntry[] {
  return list.filter(({ until }) => until > now);
}

/** O texto do aviso (PRD da F05, H4): uma, duas, ou três ou mais Pessoas; vazio sem ninguém. */
export function typingText(people: readonly TypingPerson[]): string {
  if (people.length === 0) {
    return "";
  }
  if (people.length === 1) {
    return `${people[0].name} está digitando…`;
  }
  if (people.length === 2) {
    return `${people[0].name} e ${people[1].name} estão digitando…`;
  }
  return "Várias Pessoas estão digitando…";
}
