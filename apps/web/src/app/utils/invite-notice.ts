import type { Participant } from "../services/chat-api";

/** Uma Pessoa do Aviso pelo @usuário, ou "alguém" quando ela não existe mais. */
function handle(person: Participant | null): string {
  return person ? `@${person.username}` : "alguém";
}

/**
 * O texto do Aviso no histórico de um Convite: "@ana convidou @bruno, @carla e @davi" (spec da
 * F03, "BFF e telas"). Uma Pessoa apagada vem `null` da API e aparece como "alguém".
 */
export function inviteNoticeText(actor: Participant | null, invitees: (Participant | null)[]): string {
  const names = invitees.map(handle);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}` : (names[0] ?? "");
  return `${handle(actor)} convidou ${list}`;
}
