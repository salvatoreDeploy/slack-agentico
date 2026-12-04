"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { channelPath } from "../utils/conversation-path";
import { Dialog, DialogContent } from "./dialog";
import { InvitePeopleDialog } from "./invite-people-dialog";
import { MESSAGE_COMPOSER_ID } from "./message-composer";

/** A descrição do modo de criação, no lugar do aviso de histórico (frame `Diálogos / Convidar pessoas`). */
const CREATED_CHANNEL_NOTICE = "Só quem está no canal vê as mensagens dele.";

interface CreatedChannelInviteProps {
  conversationId: string;
  channelName: string;
}

/**
 * "Convidar pessoas" no modo de criação, aberto sozinho logo depois de criar o Canal privado (spec
 * da F03, "BFF e telas"). O estado aberto fica aqui: a revalidação do Convite relê a página com o
 * mesmo endereço, e o diálogo fechado não reabre. Ao fechar, por "Pular", pelo Esc ou pelo
 * Convite, o parâmetro sai do endereço sem nova entrada no histórico, e o foco vai ao campo de
 * Mensagem, porque nenhum botão da página abriu o diálogo (PRD da F03, H5).
 */
export function CreatedChannelInvite({ conversationId, channelName }: CreatedChannelInviteProps) {
  const [isOpen, setIsOpen] = useState(true);
  const router = useRouter();

  function onOpenChange(open: boolean) {
    setIsOpen(open);
    if (!open) {
      router.replace(channelPath(conversationId), { scroll: false });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          document.getElementById(MESSAGE_COMPOSER_ID)?.focus();
        }}
      >
        <InvitePeopleDialog
          conversationId={conversationId}
          channelName={channelName}
          description={CREATED_CHANNEL_NOTICE}
          dismissLabel="Pular"
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
