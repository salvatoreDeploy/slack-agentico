import type { InviteNotice } from "../services/chat-api";
import { inviteNoticeText } from "../utils/invite-notice";

/**
 * O Aviso no histórico de um Convite: uma linha própria, sem avatar e sem horário, com o texto
 * alinhado ao das Mensagens (frame "Conversa / Lista / Aviso no histórico"). A data fica no `time`,
 * sem texto, para o leitor de tela e para o separador de dia, que a lista monta.
 */
export function InviteNoticeItem({ notice }: { notice: InviteNotice }) {
  return (
    <li className="py-1 pr-5 pl-16 text-small text-fg-muted">
      <time dateTime={notice.created_at} />
      {inviteNoticeText(notice.actor, notice.invitees)}
    </li>
  );
}
