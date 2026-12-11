"use client";

import type { RefObject } from "react";
import type { Message } from "../services/chat-api";
import { Avatar } from "./avatar";
import { useProfilePanel } from "./profile-panel-context";

type Author = Message["author"];

interface MessageAuthorProps {
  author: Author;
  /** O botão do nome, que recebe o foco de volta quando o painel fecha. */
  nameRef: RefObject<HTMLButtonElement | null>;
}

/**
 * O avatar do autor, que abre o painel de perfil pelo clique (spec da F04, "Painel de perfil"). Fica
 * fora da ordem do Tab e do leitor de tela, que chegam ao autor pelo nome; quando o nome tem o foco,
 * o avatar ganha o mesmo contorno, como no frame "Conversa / Lista / Autor da Mensagem com foco". O
 * item da Mensagem tem de ter a classe `group`.
 */
export function MessageAuthorAvatar({ author, nameRef }: MessageAuthorProps) {
  const { open } = useProfilePanel();
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={() => open(author.id, nameRef.current)}
      className="h-fit shrink-0 cursor-pointer rounded-item outline-offset-2 outline-focus group-has-[[data-author-name]:focus-visible]:outline-2"
    >
      <Avatar id={author.id} name={author.name} />
    </button>
  );
}

/** O nome do autor: o botão alcançável por Tab que abre o painel de perfil, com o nome como rótulo. */
export function MessageAuthorName({ author, nameRef }: MessageAuthorProps) {
  const { open } = useProfilePanel();
  return (
    <button
      ref={nameRef}
      type="button"
      // Marca o nome, para o avatar mostrar o mesmo contorno de foco que ele.
      data-author-name=""
      onClick={(event) => open(author.id, event.currentTarget)}
      className="cursor-pointer rounded text-body font-bold text-fg hover:underline"
    >
      {author.name}
    </button>
  );
}
