// Os eventos do WebSocket do Full Cycle Chat, escritos à mão (docs/lld.md, "Estrutura do código").
// Este arquivo é o dono do contrato do WebSocket (LLD, "Onde mora cada fato"); a forma dos dados é a
// das respostas REST da API do chat (spec da F05, "Eventos").

/** Uma Pessoa como as respostas a mostram. */
export interface PersonSummary {
  id: string;
  name: string;
  username: string;
}

/** A Mensagem, como em `GET /v1/conversations/:id/messages`. */
export interface MessageItem {
  id: string;
  conversation_id: string;
  kind: "text";
  client_message_id: string;
  author: PersonSummary;
  body: string;
  created_at: string;
}

/** O Aviso no histórico de um Convite, como em `GET /v1/conversations/:id/messages`. */
export interface InviteNoticeItem {
  id: string;
  conversation_id: string;
  kind: "invite";
  created_at: string;
  actor: PersonSummary | null;
  invitees: (PersonSummary | null)[];
}

/** Um item do Histórico, pelo `kind`. */
export type HistoryItem = MessageItem | InviteNoticeItem;

/** Um Canal, como em `GET /v1/channels`. */
export interface ChannelSummary {
  id: string;
  name: string;
  description: string | null;
  type: "public_channel" | "private_channel";
}

/** Uma Conversa direta, como em `GET /v1/direct-conversations`. */
export interface DirectConversationSummary {
  id: string;
  is_self: boolean;
  counterpart: PersonSummary | null;
}

/**
 * Todo evento chega no nome `event`. Nos duráveis, o `id` é `<ms>-<seq>`, o identificador nos
 * eventos de reconexão; nos efêmeros, `null`.
 */
export interface EventEnvelope<TType extends string, TData, TId extends string | null = string> {
  id: TId;
  type: TType;
  data: TData;
}

/** O nome em que todo evento chega ao cliente. */
export type EventName = "event";

/**
 * A mensagem do handshake recusado: `unauthenticated` só para a Sessão inválida, que o cliente leva
 * a Entrar; `connection_refused` para a origem errada e o erro inesperado, que o cliente não trata
 * como fim da Sessão.
 */
export type ConnectionRefusal = "unauthenticated" | "connection_refused";

/** Mensagem gravada agora, ou Convite com Pessoa nova: aos Participantes da Conversa. */
export type HistoryItemAddedEvent = EventEnvelope<
  "history.item_added",
  { conversation_id: string; item: HistoryItem }
>;

/** A Conversa passa a aparecer na barra lateral de quem recebe. */
export type ConversationAddedEvent = EventEnvelope<
  "conversation.added",
  { conversation: ChannelSummary | DirectConversationSummary }
>;

/** Convite com Pessoa nova: a contagem de Participantes do Canal privado. */
export type ParticipantCountChangedEvent = EventEnvelope<
  "conversation.participant_count_changed",
  { conversation_id: string; participant_count: number }
>;

/** Efêmero: a Pessoa está escrevendo na Conversa. */
export type TypingStartedEvent = EventEnvelope<
  "typing.started",
  { conversation_id: string; person: { id: string; name: string } },
  null
>;

/** Efêmero: a Pessoa parou de escrever, ou a conexão que escrevia caiu. */
export type TypingStoppedEvent = EventEnvelope<
  "typing.stopped",
  { conversation_id: string; person_id: string },
  null
>;

/** Efêmero: a Sessão acabou; a conexão é fechada em seguida. */
export type SessionEndedEvent = EventEnvelope<"session.ended", Record<string, never>, null>;

/** Os eventos duráveis, que têm identificador. */
export type DurableEvent = HistoryItemAddedEvent | ConversationAddedEvent | ParticipantCountChangedEvent;

/** Os eventos efêmeros, sem identificador. */
export type EphemeralEvent = TypingStartedEvent | TypingStoppedEvent | SessionEndedEvent;

/** Todo evento do servidor para o cliente. */
export type ChatEvent = DurableEvent | EphemeralEvent;

/**
 * O nome em que chega o `sync`, a resposta do servidor a cada conexão, fora do envelope `event`,
 * porque não é evento durável nem efêmero (LLD, "Interfaces").
 */
export type SyncName = "sync";

/**
 * O `sync`: os eventos duráveis posteriores ao `last_event_id` do handshake, em ordem, ou `lost`,
 * quando o servidor não consegue dizer o que a aba perdeu e ela revalida pelo histórico (spec da
 * F05, "Reconexão").
 */
export type SyncPayload = { status: "replay"; events: DurableEvent[] } | { status: "lost" };

/** O `auth` do handshake: o último evento durável que a aba aplicou, ausente na primeira conexão. */
export interface HandshakeAuth {
  last_event_id?: string;
}

/** A carga dos dois eventos do cliente: a Conversa do campo de Mensagem. */
export interface TypingPayload {
  conversation_id: string;
}

/**
 * Os eventos que o navegador emite, com o nome e a carga (spec da F05, "Aviso de digitando"). O
 * servidor confirma cada um pelo ack do Socket.IO, sem dados, também quando ignora a emissão, para
 * não revelar a Conversa (LLD, "Interfaces").
 */
export interface ClientEvents {
  typing: (payload: TypingPayload, ack?: () => void) => void;
  typing_stopped: (payload: TypingPayload, ack?: () => void) => void;
}

/** Compara dois identificadores `<ms>-<seq>` pela ordem de geração: negativo, zero ou positivo. */
export declare function compareEventIds(a: string, b: string): number;
