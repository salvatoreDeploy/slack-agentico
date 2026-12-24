import "server-only";
import { cache } from "react";
import { loadEnv } from "../../config/env";
import { SESSION_COOKIE } from "../utils/session-cookie-name";

/** A Pessoa como a API do chat a devolve. */
export interface Person {
  id: string;
  name: string;
  username: string;
  email: string;
}

/** `invalid_credentials` cobre também a entrada que a API recusa (400), como um e-mail longo demais. */
export type CreateSessionResult =
  | { status: "created"; token: string }
  | { status: "invalid_credentials" }
  | { status: "too_many_attempts" }
  | { status: "unavailable" };

export type MeResult = { status: "ok"; person: Person } | { status: "unauthenticated" };

/** A API do chat falhou por rede ou com um 5xx: a tela mostra a porta de erro. */
export class ChatApiUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("A API do chat não respondeu.", { cause });
  }
}

function url(path: string): string {
  return new URL(path, loadEnv().CHAT_API_URL).toString();
}

/**
 * Uma leitura da API do chat com o cookie de sessão repassado (LLD, "Interfaces"). Lança
 * `ChatApiUnavailableError` numa falha de rede; o status fica para quem chama.
 */
async function getWithSession(path: string, token: string): Promise<Response> {
  try {
    return await fetch(url(path), {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: "no-store",
    });
  } catch (error) {
    throw new ChatApiUnavailableError(error);
  }
}

/** Entrar: `POST /v1/sessions`. Nunca lança; a ação Entrar traduz cada resultado em mensagem. */
export async function createSession(email: string, password: string): Promise<CreateSessionResult> {
  let response: Response;
  try {
    response = await fetch(url("/v1/sessions"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (response.status === 201) {
    const body = (await response.json()) as { token: string };
    return { status: "created", token: body.token };
  }
  if (response.status === 400 || response.status === 401) {
    return { status: "invalid_credentials" };
  }
  if (response.status === 429) {
    return { status: "too_many_attempts" };
  }
  return { status: "unavailable" };
}

/**
 * A Pessoa da Sessão: `GET /v1/me`, com o cookie de sessão repassado (LLD, "Interfaces"). O
 * `cache()` faz uma chamada só por requisição, dividida entre o layout e a página. Lança
 * `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export const getMe = cache(async (token: string): Promise<MeResult> => {
  const response = await getWithSession("/v1/me", token);
  if (response.status === 200) {
    return { status: "ok", person: (await response.json()) as Person };
  }
  if (response.status === 401) {
    return { status: "unauthenticated" };
  }
  throw new ChatApiUnavailableError(response.status);
});

/**
 * Sair: `DELETE /v1/sessions/current`, com o cookie de sessão repassado. Nunca lança: a falha de
 * rede, o 5xx e o 401 terminam do mesmo jeito, com o cookie apagado pela ação Sair, e a Sessão
 * fica no banco até vencer ou ser revogada (LLD, "Sessão no cliente").
 */
export async function deleteSession(token: string): Promise<void> {
  try {
    await fetch(url("/v1/sessions/current"), {
      method: "DELETE",
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: "no-store",
    });
  } catch {
    // A API fora não impede de sair deste navegador.
  }
}

export type ChangePasswordResult =
  | { status: "changed" }
  | { status: "wrong_current_password" }
  | { status: "password_unchanged" }
  /** A API recusou a entrada (400), como uma senha nova fora do `tamanho da senha`. */
  | { status: "invalid" }
  | { status: "too_many_attempts" }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

const CHANGE_PASSWORD_CODES: Record<string, ChangePasswordResult["status"]> = {
  wrong_current_password: "wrong_current_password",
  password_unchanged: "password_unchanged",
};

/**
 * Trocar a senha: `PUT /v1/me/password`, com o cookie de sessão repassado. Nunca lança; a ação
 * traduz cada resultado num estado do diálogo.
 */
export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  let response: Response;
  try {
    response = await fetch(url("/v1/me/password"), {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  switch (response.status) {
    case 204:
      return { status: "changed" };
    case 400:
      return { status: "invalid" };
    case 401:
      return { status: "unauthenticated" };
    case 422: {
      const body = (await response.json().catch(() => ({}))) as { code?: string };
      const status = body.code ? CHANGE_PASSWORD_CODES[body.code] : undefined;
      return status ? { status } : { status: "unavailable" };
    }
    case 429:
      return { status: "too_many_attempts" };
    default:
      return { status: "unavailable" };
  }
}

/** O tipo de um Canal: público, de todo o Workspace, ou privado, só de quem foi convidado. */
export type ChannelType = "public_channel" | "private_channel";

/** Um Canal da barra lateral, como `GET /v1/channels` o devolve. */
export interface Channel {
  id: string;
  name: string;
  description: string | null;
  type: ChannelType;
}

export type ChannelsResult = { status: "ok"; channels: Channel[] } | { status: "unauthenticated" };

/**
 * Os Canais de que a Pessoa participa, em ordem de nome: `GET /v1/channels`. O `cache()` do React
 * faz uma chamada só por requisição, dividida entre o layout da casca e a página `/`. Lança
 * `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export const listChannels = cache(async (token: string): Promise<ChannelsResult> => {
  const response = await getWithSession("/v1/channels", token);
  if (response.status === 200) {
    const body = (await response.json()) as { channels: Channel[] };
    return { status: "ok", channels: body.channels };
  }
  if (response.status === 401) {
    return { status: "unauthenticated" };
  }
  throw new ChatApiUnavailableError(response.status);
});

/** Uma Conversa direta da barra lateral, como `GET /v1/direct-conversations` a devolve (spec da F04). */
export interface DirectConversationListItem {
  id: string;
  is_self: boolean;
  /** A outra Pessoa, ou a própria na Conversa consigo mesma; nula na Conversa encerrada. */
  counterpart: Pick<Person, "id" | "name" | "username"> | null;
}

export type DirectConversationsResult =
  | { status: "ok"; directConversations: DirectConversationListItem[] }
  | { status: "unauthenticated" };

/**
 * As Conversas diretas da barra lateral, só as com Mensagem e na ordem da lista:
 * `GET /v1/direct-conversations`. O `cache()` do React faz uma chamada só por requisição. Lança
 * `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export const listDirectConversations = cache(async (token: string): Promise<DirectConversationsResult> => {
  const response = await getWithSession("/v1/direct-conversations", token);
  if (response.status === 200) {
    const body = (await response.json()) as { direct_conversations: DirectConversationListItem[] };
    return { status: "ok", directConversations: body.direct_conversations };
  }
  if (response.status === 401) {
    return { status: "unauthenticated" };
  }
  throw new ChatApiUnavailableError(response.status);
});

/** O que toda Conversa traz em `GET /v1/conversations/:id`. */
interface ConversationBase {
  id: string;
  created_at: string;
  created_by: Pick<Person, "id" | "name" | "username"> | null;
  /** Quantas Pessoas participam; a tela só a mostra no Canal privado. */
  participant_count: number;
}

/** Um Canal, público ou privado, como `GET /v1/conversations/:id` o devolve. */
export interface ChannelConversation extends ConversationBase {
  type: ChannelType;
  name: string;
  description: string | null;
  is_self: false;
  counterpart: null;
}

/** Uma Conversa direta, como `GET /v1/conversations/:id` a devolve (spec da F04). */
export interface DirectConversation extends ConversationBase {
  type: "direct_conversation";
  name: null;
  description: null;
  /** Se é a Conversa da Pessoa consigo mesma. */
  is_self: boolean;
  /** A outra Pessoa, ou a própria na Conversa consigo mesma; nula na Conversa encerrada. */
  counterpart: Pick<Person, "id" | "name" | "username"> | null;
}

/** Uma Conversa: um Canal ou uma Conversa direta, pelo `type`. */
export type Conversation = ChannelConversation | DirectConversation;

export type ConversationResult =
  | { status: "ok"; conversation: Conversation }
  | { status: "not_found" }
  | { status: "unauthenticated" };

/**
 * A Conversa, se a Pessoa participa dela: `GET /v1/conversations/:id`. O 404 cobre o id
 * malformado, a Conversa inexistente e a sem participação (LLD, "Segurança"). O `cache()` faz uma
 * chamada só por requisição, dividida entre o `generateMetadata` e a página. Lança
 * `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export const getConversation = cache(async (token: string, id: string): Promise<ConversationResult> => {
  const response = await getWithSession(`/v1/conversations/${encodeURIComponent(id)}`, token);
  switch (response.status) {
    case 200:
      return { status: "ok", conversation: (await response.json()) as Conversation };
    case 404:
      return { status: "not_found" };
    case 401:
      return { status: "unauthenticated" };
    default:
      throw new ChatApiUnavailableError(response.status);
  }
});

/** Um Participante, como `GET /v1/conversations/:id/participants` o devolve. */
export type Participant = Pick<Person, "id" | "name" | "username">;

export type ParticipantsResult =
  | { status: "ok"; participants: Participant[] }
  | { status: "not_found" }
  | { status: "unauthenticated" };

/**
 * Os Participantes da Conversa, em ordem de nome: `GET /v1/conversations/:id/participants`. O 404
 * é o mesmo da Conversa. Lança `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export async function listParticipants(token: string, id: string): Promise<ParticipantsResult> {
  const response = await getWithSession(`/v1/conversations/${encodeURIComponent(id)}/participants`, token);
  switch (response.status) {
    case 200: {
      const body = (await response.json()) as { participants: Participant[] };
      return { status: "ok", participants: body.participants };
    }
    case 404:
      return { status: "not_found" };
    case 401:
      return { status: "unauthenticated" };
    default:
      throw new ChatApiUnavailableError(response.status);
  }
}

/** Uma Pessoa achada pela busca, como `GET /v1/people` a devolve. */
export interface PersonSearchResult extends Participant {
  /** Se já participa do Canal do Convite; nulo na busca sem Conversa. */
  is_participant: boolean | null;
}

export type SearchPeopleResult =
  | { status: "ok"; people: PersonSearchResult[] }
  | { status: "unauthenticated" }
  /** Rede, 5xx ou uma recusa da API: o diálogo mostra a falha da busca. */
  | { status: "unavailable" };

/**
 * A busca de Pessoas: `GET /v1/people?q=`, com a `conversation_id` do Convite (spec da F03, "Busca
 * de Pessoas") ou sem ela, no Workspace todo (spec da F04, "Busca"). Nunca lança; a Server Action
 * traduz o resultado.
 */
export async function searchPeople(
  token: string,
  term: string,
  conversationId: string | null,
): Promise<SearchPeopleResult> {
  const query = new URLSearchParams({ q: term });
  if (conversationId !== null) {
    query.set("conversation_id", conversationId);
  }
  let response: Response;
  try {
    response = await getWithSession(`/v1/people?${query.toString()}`, token);
  } catch {
    return { status: "unavailable" };
  }
  if (response.status === 200) {
    const body = (await response.json()) as { people: PersonSearchResult[] };
    return { status: "ok", people: body.people };
  }
  return response.status === 401 ? { status: "unauthenticated" } : { status: "unavailable" };
}

/** O perfil de uma Pessoa, como `GET /v1/people/:id` o devolve; cargo, telefone, Status e Presença entram com a F09. */
export type PersonProfile = Participant;

export type PersonProfileResult =
  | { status: "ok"; person: PersonProfile }
  /** O id malformado, o que não tem Pessoa e o da Pessoa apagada. */
  | { status: "not_found" }
  | { status: "unauthenticated" }
  /** Rede ou 5xx: o painel mostra o erro ao carregar. */
  | { status: "unavailable" };

/** O perfil de uma Pessoa: `GET /v1/people/:id` (spec da F04, "Perfil"). Nunca lança. */
export async function getPerson(token: string, id: string): Promise<PersonProfileResult> {
  let response: Response;
  try {
    response = await getWithSession(`/v1/people/${encodeURIComponent(id)}`, token);
  } catch {
    return { status: "unavailable" };
  }
  switch (response.status) {
    case 200: {
      const body = (await response.json()) as { person: PersonProfile };
      return { status: "ok", person: body.person };
    }
    case 404:
      return { status: "not_found" };
    case 401:
      return { status: "unauthenticated" };
    default:
      return { status: "unavailable" };
  }
}

export type InvitePeopleResult =
  | { status: "invited" }
  | { status: "unauthenticated" }
  /** Rede, 5xx ou uma recusa da API, como uma Pessoa apagada no caminho: a falha ao convidar. */
  | { status: "failed" };

/**
 * O Convite: `POST /v1/conversations/:id/participants`. O 201, com o Aviso, e o 200, com todos já
 * participando, são o mesmo sucesso para a tela. Nunca lança.
 */
export async function invitePeople(
  token: string,
  conversationId: string,
  personIds: string[],
): Promise<InvitePeopleResult> {
  let response: Response;
  try {
    response = await fetch(url(`/v1/conversations/${encodeURIComponent(conversationId)}/participants`), {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
      body: JSON.stringify({ person_ids: personIds }),
      cache: "no-store",
    });
  } catch {
    return { status: "failed" };
  }
  if (response.status === 200 || response.status === 201) {
    return { status: "invited" };
  }
  return response.status === 401 ? { status: "unauthenticated" } : { status: "failed" };
}

export type OpenDirectConversationResult =
  | { status: "opened"; conversation: DirectConversation }
  | { status: "unauthenticated" }
  /** Rede, 5xx ou uma recusa da API, como a Pessoa apagada no caminho: a falha ao abrir. */
  | { status: "failed" };

/**
 * Abre a Conversa direta com a Pessoa, a que já existe ou uma nova: `POST
 * /v1/direct-conversations` (spec da F04, "Abrir"). Nunca lança.
 */
export async function openDirectConversation(token: string, personId: string): Promise<OpenDirectConversationResult> {
  let response: Response;
  try {
    response = await fetch(url("/v1/direct-conversations"), {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
      body: JSON.stringify({ person_id: personId }),
      cache: "no-store",
    });
  } catch {
    return { status: "failed" };
  }
  if (response.status === 200) {
    return { status: "opened", conversation: (await response.json()) as DirectConversation };
  }
  return response.status === 401 ? { status: "unauthenticated" } : { status: "failed" };
}

/** Uma Mensagem, como a API do chat a devolve, com o nome atual do autor. */
export interface Message {
  id: string;
  conversation_id: string;
  kind: "text";
  client_message_id: string;
  author: Pick<Person, "id" | "name" | "username">;
  body: string;
  created_at: string;
}

/**
 * O Aviso no histórico de um Convite: quem convidou e quem passou a participar, com `null` no lugar
 * de uma Pessoa que não existe mais (spec da F03, "Rotas da API do chat").
 */
export interface InviteNotice {
  id: string;
  conversation_id: string;
  kind: "invite";
  created_at: string;
  actor: Participant | null;
  invitees: (Participant | null)[];
}

/** Um item do histórico, pelo `kind`. */
export type HistoryItem = Message | InviteNotice;

export type MessagePageResult =
  | { status: "ok"; messages: HistoryItem[]; hasMore: boolean }
  | { status: "not_found" }
  | { status: "unauthenticated" };

/**
 * Uma página do histórico: `GET /v1/conversations/:id/messages`, em ordem crescente (LLD,
 * "Interfaces"). Sem `before`, a mais recente; com ele, a anterior a esse id. Lança
 * `ChatApiUnavailableError` numa falha de rede ou num 5xx.
 */
export async function listMessages(token: string, id: string, before?: string): Promise<MessagePageResult> {
  const query = before ? `?${new URLSearchParams({ before })}` : "";
  const response = await getWithSession(`/v1/conversations/${encodeURIComponent(id)}/messages${query}`, token);
  switch (response.status) {
    case 200: {
      const body = (await response.json()) as { messages: HistoryItem[]; has_more: boolean };
      return { status: "ok", messages: body.messages, hasMore: body.has_more };
    }
    case 404:
      return { status: "not_found" };
    case 401:
      return { status: "unauthenticated" };
    default:
      throw new ChatApiUnavailableError(response.status);
  }
}

export type SendMessageResult =
  | { status: "sent"; message: Message }
  | { status: "unauthenticated" }
  /** Rede, 5xx ou uma recusa da API: a Mensagem fica como não enviada. */
  | { status: "failed" };

/**
 * Envia a Mensagem: `POST /v1/conversations/:id/messages`, com o cookie de sessão repassado. Nunca
 * lança; a Server Action traduz o resultado no estado da Mensagem.
 */
export async function sendMessage(
  token: string,
  conversationId: string,
  clientMessageId: string,
  body: string,
): Promise<SendMessageResult> {
  let response: Response;
  try {
    response = await fetch(url(`/v1/conversations/${encodeURIComponent(conversationId)}/messages`), {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
      body: JSON.stringify({ client_message_id: clientMessageId, body }),
      cache: "no-store",
    });
  } catch {
    return { status: "failed" };
  }
  if (response.status === 200 || response.status === 201) {
    return { status: "sent", message: (await response.json()) as Message };
  }
  if (response.status === 401) {
    return { status: "unauthenticated" };
  }
  return { status: "failed" };
}

export type CreateChannelResult =
  | { status: "created"; channel: Channel }
  | { status: "name_taken" }
  | { status: "unauthenticated" }
  /** Rede, 5xx ou uma recusa que o BFF não esperava, como um 400 depois da validação dele. */
  | { status: "unavailable" };

/**
 * Cria o Canal: `POST /v1/channels`, com o cookie de sessão repassado. Nunca lança; a
 * Server Action traduz cada resultado num estado do diálogo.
 */
export async function createChannel(
  token: string,
  name: string,
  description: string,
  type: ChannelType,
): Promise<CreateChannelResult> {
  let response: Response;
  try {
    response = await fetch(url("/v1/channels"), {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
      body: JSON.stringify({ name, description, type }),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  switch (response.status) {
    case 201:
      return { status: "created", channel: (await response.json()) as Channel };
    case 401:
      return { status: "unauthenticated" };
    case 409:
      return { status: "name_taken" };
    default:
      return { status: "unavailable" };
  }
}
