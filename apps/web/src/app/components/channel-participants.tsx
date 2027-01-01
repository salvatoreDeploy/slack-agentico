"use client";

import { Users } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { readParticipantCount } from "../actions/read-participant-count";
import { useServerSeededSWR } from "../hooks/use-server-seeded-swr";
import type { Participant } from "../services/chat-api";
import { participantCountKey } from "../utils/swr-keys";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "./dialog";
import { INVITE_HISTORY_NOTICE, InvitePeopleDialog } from "./invite-people-dialog";

interface ChannelParticipantsProps {
  conversationId: string;
  channelName: string;
  /** A `participant_count` da Conversa na página, o dado inicial da contagem que o botão mostra. */
  count: number;
  participants: Participant[];
  /** A Pessoa da Sessão, que a lista marca com "(você)". */
  viewerId: string;
}

/** O que o diálogo mostra: a lista de Participantes ou o Convite. */
type View = "participants" | "invite";

/**
 * A contagem de Participantes do cabeçalho do Canal privado, que abre "Participantes de #nome"
 * (spec da F03, "BFF e telas"). "Convidar pessoas" troca a lista pelo diálogo de Convite, no mesmo
 * `Dialog`: o Radix fecha pelo Esc e devolve o foco ao botão da contagem, inclusive depois do
 * Convite. A lista nova vem da página revalidada pelo Convite; a contagem, do cache do SWR, que o
 * `conversation.participant_count_changed` muda também na página dos outros Participantes, e que a
 * revalidação de depois de uma queda lê de novo.
 */
export function ChannelParticipants({
  conversationId,
  channelName,
  count: serverCount,
  participants,
  viewerId,
}: ChannelParticipantsProps) {
  const pathname = usePathname();
  const { data: count = serverCount } = useServerSeededSWR(participantCountKey(conversationId), serverCount, () =>
    readParticipantCount(conversationId, pathname),
  );
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<View>("participants");

  function onOpenChange(open: boolean) {
    setIsOpen(open);
    if (open) {
      setView("participants");
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogPrimitive.Trigger
        aria-label={count === 1 ? "1 participante" : `${count} participantes`}
        className={
          "flex h-7 items-center gap-1 rounded-control border border-border px-2 text-small text-fg-muted " +
          "transition-colors duration-100 hover:bg-surface-subtle " +
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        }
      >
        <Users className="size-4" aria-hidden />
        {count}
      </DialogPrimitive.Trigger>
      <DialogContent>
        {view === "invite" ? (
          <InvitePeopleDialog
            conversationId={conversationId}
            channelName={channelName}
            description={INVITE_HISTORY_NOTICE}
            onDone={() => setIsOpen(false)}
          />
        ) : (
          <>
            <DialogHeader title={`Participantes de #${channelName}`} />
            <DialogBody className="max-h-[60vh] gap-0 overflow-y-auto px-4 pt-3 pb-5">
              <ul aria-label="Participantes">
                {participants.map((participant) => (
                  <li key={participant.id} className="flex items-center gap-3 rounded-item p-2">
                    <Avatar id={participant.id} name={participant.name} />
                    <div className="flex min-w-0 flex-col">
                      <p className="truncate text-body">
                        <span className="font-bold text-fg">{participant.name}</span>
                        {participant.id === viewerId && <span className="text-fg-muted"> (você)</span>}
                      </p>
                      <p className="truncate text-small text-fg-muted">@{participant.username}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => setView("invite")}>
                Convidar pessoas
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
