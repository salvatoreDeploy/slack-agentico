"use client";

import { Users } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useState } from "react";
import type { Participant } from "../services/chat-api";
import { Avatar } from "./avatar";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "./dialog";

interface ChannelParticipantsProps {
  channelName: string;
  /** A `participant_count` da Conversa, que o botão mostra. */
  count: number;
  participants: Participant[];
  /** A Pessoa da Sessão, que a lista marca com "(você)". */
  viewerId: string;
}

/**
 * A contagem de Participantes do cabeçalho do Canal privado, que abre "Participantes de #nome"
 * (spec da F03, "BFF e telas"). O estado aberto fica aqui, para a tarefa do Convite trocar a lista
 * pelo diálogo de Convite; até lá, o diálogo não tem rodapé. O Radix fecha pelo Esc e devolve o
 * foco ao botão.
 */
export function ChannelParticipants({ channelName, count, participants, viewerId }: ChannelParticipantsProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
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
      </DialogContent>
    </Dialog>
  );
}
