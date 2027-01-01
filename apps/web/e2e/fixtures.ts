import { randomUUID } from "node:crypto";
import { test as base, expect, type Browser, type Locator, type Page, type Request, type Route, type WebSocket, type WebSocketRoute } from "@playwright/test";
import pg from "pg";

/** Senha de teste das Pessoas criadas pela fixture `person`. */
export const TEST_PASSWORD = "senha-de-teste-1";

/**
 * Hash Argon2id de `TEST_PASSWORD`, calculado uma vez pelo `@node-rs/argon2` da API do chat com
 * os parâmetros do LLD ("Segurança"), para a web não depender de Argon2.
 */
const TEST_PASSWORD_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$hQPoZFyV2epPncHp5a2IbA$AKvLN10WQlTZ0p/2QRQUY781csHB+TtTZ8plE9TrvLU";

export interface TestPerson {
  id: string;
  name: string;
  username: string;
  email: string;
  password: string;
}

export interface TestChannel {
  id: string;
  name: string;
}

/** Uma Conversa direta, que não tem nome: só o id. */
export interface TestConversation {
  id: string;
}

interface Fixtures {
  /** Uma Pessoa gravada direto no banco `chat`, apagada ao fim do teste. */
  person: TestPerson;
  /** Uma segunda Pessoa, autora das Mensagens "de outra Pessoa", apagada ao fim do teste. */
  otherPerson: TestPerson;
  /**
   * Uma terceira Pessoa, apagada ao fim do teste, que o teste também pode apagar no meio do cenário
   * com `removePerson`, como a Pessoa apagada de um Aviso no histórico ou a outra Pessoa da Conversa
   * direta encerrada.
   */
  extraPerson: TestPerson;
  /**
   * Um Canal público com nome único e a participação das Pessoas que já existem, inclusive a da
   * fixture `person`. Os testes de Mensagem escrevem só nele, nunca no `#geral`, porque a suíte roda
   * em paralelo no banco `chat`. Apagá-lo ao fim leva as Mensagens e as participações.
   */
  testChannel: TestChannel;
  /** Uma página que já entrou pelo formulário da tela Entrar, com a Pessoa da fixture. */
  loggedInPage: Page;
  /**
   * Um nome único, já normalizado, para o Canal que o teste cria pela tela. O Canal com esse nome é
   * apagado ao fim, com as participações e as Mensagens.
   */
  createdChannelName: string;
  /**
   * Cria um Canal privado com nome único `e2e-privado-<id>`, de que só as Pessoas passadas
   * participam, direto no banco. Os Canais criados por ela são apagados ao fim, com as
   * participações e as Mensagens.
   */
  privateChannel: (participants: TestPerson[]) => Promise<TestChannel>;
  /**
   * Abre, direto no banco, a Conversa direta entre as duas Pessoas passadas, ou a de uma Pessoa
   * consigo mesma, com o `direct_key` e as participações da API do chat. Ela é apagada com as
   * Pessoas, pela limpeza do `deletePerson`.
   */
  directConversation: (person: TestPerson, other: TestPerson) => Promise<TestConversation>;
}

interface WorkerFixtures {
  database: pg.Pool;
}

export const test = base.extend<Fixtures, WorkerFixtures>({
  database: [
    async ({}, provide) => {
      const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
      await provide(pool);
      await pool.end();
    },
    { scope: "worker" },
  ],

  person: async ({ database }, provide) => {
    const person = await insertPerson(database, "Ana Teste");
    await provide(person);
    await deletePerson(database, person);
  },

  otherPerson: async ({ database }, provide) => {
    const person = await insertPerson(database, "Bruno Outro");
    await provide(person);
    await deletePerson(database, person);
  },

  extraPerson: async ({ database }, provide) => {
    const person = await insertPerson(database, "Carla Extra");
    await provide(person);
    await deletePerson(database, person);
  },

  testChannel: async ({ database, person }, provide) => {
    const channel = await insertChannel(database, { type: "public_channel", prefix: "e2e", participants: [] });
    // Todas as Pessoas, como na criação de Canal (spec da F02), menos as de outros testes, que
    // podem estar sendo apagadas em paralelo, e mais a Pessoa deste teste.
    await database.query(
      `INSERT INTO participations (conversation_id, person_id)
       SELECT $1, id FROM people WHERE email NOT LIKE 'e2e-%@teste.local' OR id = $2`,
      [channel.id, person.id],
    );
    await provide(channel);
    await database.query("DELETE FROM conversations WHERE id = $1", [channel.id]);
  },

  loggedInPage: async ({ page, person }, provide) => {
    await signIn(page, person);
    await expectGeral(page);
    await provide(page);
  },

  privateChannel: async ({ database }, provide) => {
    const created: string[] = [];
    await provide(async (participants) => {
      const channel = await insertChannel(database, {
        type: "private_channel",
        prefix: "e2e-privado",
        participants: participants.map((p) => p.id),
      });
      created.push(channel.id);
      return channel;
    });
    if (created.length > 0) {
      await database.query("DELETE FROM conversations WHERE id = ANY($1::uuid[])", [created]);
    }
  },

  directConversation: async ({ database }, provide) => {
    await provide((person, other) => insertDirectConversation(database, person, other));
  },

  createdChannelName: async ({ database }, provide) => {
    const name = `e2e-criado-${randomUUID().slice(-12)}`;
    await provide(name);
    await database.query("DELETE FROM conversations WHERE name = $1", [name]);
  },
});

export { expect };

/**
 * Grava uma Pessoa direto no banco, com e-mail único e a senha de teste, e a participação dela em
 * todos os Canais públicos, como o `create` do comando de contas (spec da F02, "Conversas e
 * participação"). O `INSERT … SELECT` segue o `joinPublicChannels` do `ConversationsRepository`
 * da API, que é a fonte da regra, menos os Canais de outros testes, que podem estar sendo apagados
 * em paralelo e quebrariam a chave estrangeira.
 */
async function insertPerson(database: pg.Pool, name: string): Promise<TestPerson> {
  const id = randomUUID();
  const tag = id.replace(/-/g, "").slice(0, 12);
  const person: TestPerson = {
    id,
    name,
    username: `e2e${tag}`,
    email: `e2e-${tag}@teste.local`,
    password: TEST_PASSWORD,
  };
  await database.query(
    "INSERT INTO people (id, name, username, email, password_hash) VALUES ($1, $2, $3, $4, $5)",
    [person.id, person.name, person.username, person.email, TEST_PASSWORD_HASH],
  );
  await database.query(
    `INSERT INTO participations (conversation_id, person_id)
     SELECT id, $1 FROM conversations WHERE type = 'public_channel' AND name NOT LIKE 'e2e-%'
     ON CONFLICT DO NOTHING`,
    [person.id],
  );
  return person;
}

/**
 * Grava um Canal direto no banco, com nome único `<prefix>-<id>`, e a participação das Pessoas
 * passadas num comando só.
 */
async function insertChannel(
  database: pg.Pool,
  { type, prefix, participants }: { type: "public_channel" | "private_channel"; prefix: string; participants: string[] },
): Promise<TestChannel> {
  const id = randomUUID();
  const channel: TestChannel = { id, name: `${prefix}-${id.slice(-12)}` };
  await database.query(
    `WITH channel AS (
       INSERT INTO conversations (id, type, name, description) VALUES ($1, $2, $3, 'Canal de teste') RETURNING id
     )
     INSERT INTO participations (conversation_id, person_id)
     SELECT channel.id, person_id FROM channel, unnest($4::uuid[]) AS person_id`,
    [channel.id, type, channel.name, participants],
  );
  return channel;
}

/**
 * Grava a Conversa direta direto no banco, como o `openDirectConversation` da API do chat: o
 * `direct_key` com os dois ids em ordem, e a participação de cada Pessoa, uma só consigo mesma.
 */
async function insertDirectConversation(
  database: pg.Pool,
  person: TestPerson,
  other: TestPerson,
): Promise<TestConversation> {
  const id = randomUUID();
  const directKey = [person.id, other.id].sort().join(":");
  await database.query(
    `WITH conversation AS (
       INSERT INTO conversations (id, type, direct_key, created_by)
       VALUES ($1, 'direct_conversation', $2, $3) RETURNING id
     )
     INSERT INTO participations (conversation_id, person_id)
     SELECT conversation.id, person_id FROM conversation, unnest($4::uuid[]) AS person_id`,
    [id, directKey, person.id, [...new Set([person.id, other.id])]],
  );
  return { id };
}

/**
 * A chave do lock consultivo das participações nos Canais públicos, copiada do
 * `PUBLIC_CHANNEL_PARTICIPATIONS_LOCK` do `ConversationsRepository` da API do chat.
 */
const PUBLIC_CHANNEL_PARTICIPATIONS_LOCK = 2_024_0201;

/**
 * Apaga a Pessoa. As tentativas de login não a referenciam e saem à parte; as Sessões, as
 * participações e as Mensagens dela saem junto (ON DELETE CASCADE). O `DELETE` toma o lock das
 * participações, como quem as grava (spec da F02, "Conversas e participação"): sem ele, um Canal
 * criado pela tela em outro teste podia gravar a participação desta Pessoa enquanto ela é apagada,
 * e a chave estrangeira falhava. As Conversas diretas dela saem junto, salvo com
 * `keepDirectConversations`, que apaga a Pessoa como a exclusão fora do produto, deixando a Conversa
 * direta encerrada para quem ficou (spec da F04, "Outra Pessoa e encerramento").
 */
async function deletePerson(
  database: pg.Pool,
  person: TestPerson,
  { keepDirectConversations = false } = {},
): Promise<void> {
  await database.query("DELETE FROM login_attempts WHERE email = $1", [person.email]);
  const client = await database.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [PUBLIC_CHANNEL_PARTICIPATIONS_LOCK]);
    // A Pessoa apagada só remove as participações: a Conversa direta, aberta pela fixture ou pela
    // tela, ficaria no banco. O `direct_key` tem o id dela.
    if (!keepDirectConversations) {
      await client.query("DELETE FROM conversations WHERE direct_key LIKE '%' || $1 || '%'", [person.id]);
    }
    await client.query("DELETE FROM people WHERE id = $1", [person.id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Grava uma Mensagem direto no banco, com a data opcional, para montar um histórico (como o de
 * dois dias) ou a Mensagem de outra Pessoa que só aparece ao reabrir o Canal.
 */
export async function insertMessage(
  database: pg.Pool,
  message: { channelId: string; authorId: string; body: string; createdAt?: Date },
): Promise<void> {
  await database.query(
    `INSERT INTO messages (id, conversation_id, author_person_id, client_message_id, body, created_at)
     VALUES (uuidv7($4::timestamptz - now()), $1, $2, gen_random_uuid(), $3, $4)`,
    [message.channelId, message.authorId, message.body, message.createdAt ?? new Date()],
  );
}

/**
 * Grava o Aviso no histórico de um Convite direto no banco, com a data opcional, na ordem do id
 * como o `insertMessage`.
 */
export async function insertInviteNotice(
  database: pg.Pool,
  notice: { channelId: string; actorId: string; inviteeIds: string[]; createdAt?: Date },
): Promise<void> {
  await database.query(
    `INSERT INTO messages (id, conversation_id, kind, notice, created_at)
     VALUES (uuidv7($3::timestamptz - now()), $1, 'invite', $2, $3)`,
    [
      notice.channelId,
      JSON.stringify({ actor_person_id: notice.actorId, invitee_person_ids: notice.inviteeIds }),
      notice.createdAt ?? new Date(),
    ],
  );
}

/**
 * Apaga a Pessoa no meio do cenário, como a exclusão fora do produto: as Mensagens e as
 * participações dela saem, e as Conversas diretas ficam, encerradas para quem ficou. A limpeza da
 * outra Pessoa as apaga ao fim. A fixture que a criou não falha ao apagá-la de novo.
 */
export function removePerson(database: pg.Pool, person: TestPerson): Promise<void> {
  return deletePerson(database, person, { keepDirectConversations: true });
}

/** Abre um Canal pelo endereço e espera ele ficar pronto. */
export async function openChannel(page: Page, channel: TestChannel): Promise<void> {
  await page.goto(`/canais/${channel.id}`);
  await expectChannel(page, channel.name);
}

/** Um dia, para montar o histórico de ontem e de hoje. */
export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** O composer do Canal. */
export function composerOf(page: Page, channel: TestChannel): Locator {
  return page.getByRole("textbox", { name: `Mensagem para #${channel.name}` });
}

/** A lista do histórico do Canal. */
export function historyOf(page: Page, channel: TestChannel): Locator {
  return page.getByRole("list", { name: `Mensagens de #${channel.name}` });
}

/** Se a requisição é uma chamada de Server Action: um `POST` ao endereço da página, com o cabeçalho `next-action`. */
export function isServerActionRequest(request: Request): boolean {
  return request.method() === "POST" && Boolean(request.headers()["next-action"]);
}

/** Intercepta as chamadas de Server Action nos endereços de `url`; `handle` decide o destino de cada uma, e o resto segue normal. */
export async function routeServerAction(page: Page, url: string, handle: (route: Route) => Promise<void>): Promise<void> {
  await page.route(url, async (route) => {
    if (isServerActionRequest(route.request())) {
      await handle(route);
    } else {
      await route.continue();
    }
  });
}

/** Intercepta as chamadas de Server Action do Canal, como o envio de Mensagem e a leitura de uma página do Histórico. */
export async function routeChannelActions(
  page: Page,
  channel: TestChannel,
  handle: (route: Route) => Promise<void>,
): Promise<void> {
  await routeServerAction(page, `**/canais/${channel.id}`, handle);
}

/**
 * Faz o envio de Mensagem falhar até `release()`. Com `afterReaching`, o envio chega à API e grava,
 * mas a resposta se perde no caminho, como numa queda de rede logo depois do envio.
 */
export async function failSends(
  page: Page,
  channel: TestChannel,
  options: { afterReaching?: boolean } = {},
): Promise<{ release: () => void }> {
  let isFailing = true;
  await routeChannelActions(page, channel, async (route) => {
    if (!isFailing) {
      await route.continue();
      return;
    }
    if (options.afterReaching) {
      await route.fetch();
    }
    await route.abort();
  });
  return { release: () => (isFailing = false) };
}

/** Envia o texto pelo composer e devolve a Mensagem na lista do histórico. */
export async function sendFromComposer(page: Page, channel: TestChannel, text: string): Promise<Locator> {
  const composer = composerOf(page, channel);
  await composer.fill(text);
  await composer.press("Enter");
  return messageOf(page, channel, text);
}

/** O aviso de Mensagem não enviada, dentro da Mensagem. */
export function failureOf(item: Locator): Locator {
  return item.getByText("Não foi possível enviar.");
}

/** O botão "Tentar de novo", dentro da Mensagem não enviada. */
export function retryOf(item: Locator): Locator {
  return item.getByRole("button", { name: "Tentar de novo" });
}

/**
 * Aperta `key` até o foco chegar ao elemento, no máximo `max` vezes, para os testes que provam o
 * caminho do teclado sem depender da ordem exata dos elementos da casca.
 */
export async function tabUntilFocused(
  page: Page,
  target: Locator,
  { key = "Tab", max = 15 }: { key?: "Tab" | "Shift+Tab"; max?: number } = {},
): Promise<void> {
  for (let i = 0; i < max && !(await target.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press(key);
  }
  await expect(target).toBeFocused();
}

/** O texto de uma Mensagem da lista, com as quebras de linha, como a Pessoa o vê. */
export function messageText(item: Locator): Promise<string> {
  return item.locator("p").nth(1).innerText();
}

/** O id de um Canal, para conferir endereços. */
export const CHANNEL_ID_PATTERN = "[0-9a-f-]{36}";

/**
 * Confere que a página está no Canal pronto: o cabeçalho e o título, que chega por streaming depois
 * do conteúdo; o axe e as outras conferências esperam por ele.
 */
export async function expectChannel(page: Page, name: string): Promise<void> {
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page).toHaveTitle(`#${name} · Full Cycle Chat`);
}

/** Confere que a página está no `#geral`, para onde `/` e a entrada sem `voltar` levam. */
export async function expectGeral(page: Page): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/canais/${CHANNEL_ID_PATTERN}$`));
  await expectChannel(page, "geral");
}

/** Confere o estado "Conversa não encontrada", dentro da casca (frame de mesmo nome). */
export async function expectNotFound(page: Page): Promise<void> {
  await expect(page.getByRole("complementary", { name: "Conversas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conversa não encontrada" })).toBeVisible();
  await expect(page.getByText("Ela não existe ou você não participa dela.")).toBeVisible();
  await expect(page).toHaveTitle("Conversa não encontrada · Full Cycle Chat");
}

/** O id do `#geral`, que a migração grava (spec da F02, "Conversas e participação"). */
export async function findGeneralChannelId(database: pg.Pool): Promise<string> {
  const result = await database.query<{ id: string }>("SELECT id FROM conversations WHERE name = 'geral'");
  return result.rows[0].id;
}

/** Entra pelo formulário da tela Entrar: o único lugar da suíte que faz isso. */
export async function signIn(page: Page, person: TestPerson): Promise<void> {
  if (!page.url().includes("/entrar")) {
    await page.goto("/entrar");
  }
  await page.getByLabel("E-mail").fill(person.email);
  await page.getByLabel("Senha").fill(person.password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

/** Apaga as Sessões da Pessoa no banco, para o teste de Sessão inválida. */
export async function deleteSessions(database: pg.Pool, person: TestPerson): Promise<void> {
  await database.query("DELETE FROM sessions WHERE person_id = $1", [person.id]);
}

/** As Sessões da Pessoa no banco, para o teste conferir o que a ação apagou. */
export async function findSessions(database: pg.Pool, person: TestPerson): Promise<unknown[]> {
  const result = await database.query("SELECT id FROM sessions WHERE person_id = $1", [person.id]);
  return result.rows;
}

/** Sai pelo menu do usuário: o único lugar da suíte que faz isso. */
export async function signOut(page: Page, person: TestPerson): Promise<void> {
  await page.getByRole("button", { name: `Menu de ${person.name}` }).click();
  await page.getByRole("menuitem", { name: "Sair do Full Cycle" }).click();
}

/** Bloqueia o e-mail pelo limite de tentativas, com a linha gravada direto no banco. */
export async function blockLogin(database: pg.Pool, email: string): Promise<void> {
  await database.query(
    `INSERT INTO login_attempts (email, failures, window_started_at, blocked_until)
     VALUES ($1, 0, now(), now() + interval '15 minutes')`,
    [email],
  );
}

/** A linha de tentativas de login do e-mail, ou `undefined`. */
export async function findLoginAttempt(database: pg.Pool, email: string): Promise<unknown> {
  const result = await database.query("SELECT email FROM login_attempts WHERE email = $1", [email]);
  return result.rows[0];
}

/**
 * Envelhece as Sessões da Pessoa no banco em `byMs`: o `last_used_at` e o `expires_at` recuam
 * juntos, como se o tempo passasse sem uso.
 */
export async function ageSessions(database: pg.Pool, person: TestPerson, byMs: number): Promise<void> {
  await database.query(
    `UPDATE sessions
     SET last_used_at = last_used_at - $2::bigint * interval '1 millisecond',
         expires_at = expires_at - $2::bigint * interval '1 millisecond'
     WHERE person_id = $1`,
    [person.id, byMs],
  );
}

/** Abre o diálogo "Trocar senha" pelo menu do usuário e espera o foco na Senha atual. */
export async function openChangePassword(page: Page, person: TestPerson): Promise<void> {
  await page.getByRole("button", { name: `Menu de ${person.name}` }).click();
  await page.getByRole("menuitem", { name: "Trocar senha" }).click();
  await expect(page.getByLabel("Senha atual")).toBeFocused();
}

/** "Adicionar canal", na seção Canais da barra lateral. */
export function addChannelButton(page: Page): Locator {
  return channelsSection(page).getByRole("button", { name: "Adicionar canal" });
}

/** A seção Canais da barra lateral. */
export function channelsSection(page: Page): Locator {
  return page.getByRole("region", { name: "Canais" });
}

/** A linha de um Canal privado na barra lateral, com o cadeado no nome acessível. */
export function privateChannelLink(page: Page, name: string): Locator {
  return channelsSection(page).getByRole("link", { name: `Canal privado ${name}`, exact: true });
}

/** Abre o diálogo "Criar canal" pela barra lateral e espera o foco no Nome. */
export async function openCreateChannel(page: Page): Promise<Locator> {
  await addChannelButton(page).click();
  const dialog = page.getByRole("dialog", { name: "Criar canal" });
  await expect(dialog.getByLabel("Nome")).toBeFocused();
  return dialog;
}

/**
 * Faz a criação de Canal falhar no caminho entre o navegador e o BFF: a chamada da Server Action
 * nunca chega, em qualquer página em que o diálogo esteja aberto.
 */
export async function failCreateChannel(page: Page): Promise<void> {
  await routeServerAction(page, "**/*", (route) => route.abort());
}

/** A linha do Aviso de digitando, acima do campo de Mensagem. */
export function typingIndicatorOf(page: Page): Locator {
  return page.getByRole("status", { name: "Aviso de digitando" });
}

/** A faixa de conexão, com o texto dela, no `role="status"` que a anuncia. */
export function connectionBannerOf(page: Page): Locator {
  return page.getByRole("status").filter({ hasText: "Sem conexão. Tentando reconectar…" });
}

/** O prazo de uma espera pela reconexão automática do Socket.IO, que espera alguns segundos entre as tentativas. */
export const RECONNECT_TIMEOUT_MS = 15_000;

/** Grava direto no banco a participação da Pessoa na Conversa, sem Convite nem Aviso. */
export async function insertParticipation(database: pg.Pool, conversationId: string, personId: string): Promise<void> {
  await database.query("INSERT INTO participations (conversation_id, person_id) VALUES ($1, $2)", [
    conversationId,
    personId,
  ]);
}

/** O botão da contagem de Participantes no cabeçalho do Canal privado, pelo nome acessível. */
export function participantsButton(page: Page): Locator {
  return page.getByRole("button", { name: /^\d+ participantes?$/ });
}

/** O diálogo de Convite do Canal, pelo título. */
export function inviteDialog(page: Page, channel: TestChannel): Locator {
  return page.getByRole("dialog", { name: `Convidar pessoas para #${channel.name}` });
}

/** Abre a lista de Participantes pela contagem e, nela, "Convidar pessoas". */
export async function openInvite(page: Page, channel: TestChannel): Promise<Locator> {
  await participantsButton(page).click();
  await page.getByRole("dialog", { name: `Participantes de #${channel.name}` }).getByRole("button", { name: "Convidar pessoas" }).click();
  const dialog = inviteDialog(page, channel);
  await expect(dialog).toBeVisible();
  return dialog;
}

/** O campo de busca do diálogo de Convite. */
export function inviteSearch(dialog: Locator): Locator {
  return dialog.getByRole("combobox", { name: "Buscar pessoas" });
}

/** Os resultados da busca do diálogo de Convite. */
export function inviteResults(dialog: Locator): Locator {
  return dialog.getByRole("listbox", { name: "Pessoas encontradas" }).getByRole("option");
}

/** Busca a Pessoa pelo @usuário, que é único, e a escolhe pelo clique. */
export async function choosePerson(dialog: Locator, person: TestPerson): Promise<void> {
  await inviteSearch(dialog).fill(person.username);
  const option = inviteResults(dialog).filter({ hasText: `@${person.username}` });
  await expect(option).toHaveCount(1);
  await option.click();
  await expect(dialog.getByRole("button", { name: `Tirar ${person.name}` })).toBeVisible();
}

/**
 * Intercepta as Server Actions do diálogo de Convite no Canal. A busca e o Convite vão ao mesmo
 * endereço, e o corpo os separa: o do Convite leva os ids das Pessoas numa lista.
 */
export async function routeInviteActions(
  page: Page,
  channel: TestChannel,
  handlers: { search?: (route: Route) => Promise<void>; invite?: (route: Route) => Promise<void> },
): Promise<void> {
  await routeChannelActions(page, channel, async (route) => {
    const isInvite = (route.request().postData() ?? "").includes('",["');
    const handle = isInvite ? handlers.invite : handlers.search;
    await (handle ? handle(route) : route.continue());
  });
}

/** "Nova conversa", na seção Conversas diretas da barra lateral. */
export function newConversationButton(page: Page): Locator {
  return page.getByRole("region", { name: "Conversas diretas" }).getByRole("button", { name: "Nova conversa" });
}

/** O diálogo "Nova conversa", pelo título. */
export function newConversationDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Nova conversa" });
}

/** Abre "Nova conversa" pela barra lateral e espera o foco na busca. */
export async function openNewConversation(page: Page): Promise<Locator> {
  await newConversationButton(page).click();
  const dialog = newConversationDialog(page);
  await expect(dialog.getByRole("combobox", { name: "Buscar pessoas" })).toBeFocused();
  return dialog;
}

/** O resultado de uma Pessoa na busca de "Nova conversa", pelo @usuário, que é único. */
export function conversationResult(dialog: Locator, person: TestPerson): Locator {
  return dialog.getByRole("listbox", { name: "Pessoas encontradas" }).getByRole("option").filter({ hasText: `@${person.username}` });
}

/** Busca a Pessoa pelo @usuário em "Nova conversa" e espera o resultado dela. */
export async function searchConversation(dialog: Locator, person: TestPerson): Promise<Locator> {
  await dialog.getByRole("combobox", { name: "Buscar pessoas" }).fill(person.username);
  const option = conversationResult(dialog, person);
  await expect(option).toHaveCount(1);
  return option;
}

/** O campo de Mensagem da Conversa direta: o primeiro nome da outra Pessoa, ou "você". */
export function directComposerOf(page: Page, counterpart: TestPerson, { isSelf = false } = {}): Locator {
  const addressee = isSelf ? "você" : counterpart.name.split(" ")[0];
  return page.getByRole("textbox", { name: `Mensagem para ${addressee}` });
}

/** A lista do histórico da Conversa direta. */
export function directHistoryOf(page: Page, counterpart: TestPerson): Locator {
  return page.getByRole("list", { name: `Mensagens com ${counterpart.name}` });
}

/** O padrão do endereço de uma Conversa direta. */
export const DIRECT_CONVERSATION_PATH = new RegExp(`/conversas/(${CHANNEL_ID_PATTERN})$`);

/**
 * Confere que a página está na Conversa direta pronta: o endereço, o cabeçalho com o nome e o
 * @usuário da outra Pessoa, e o título, que chega por streaming depois do conteúdo.
 */
export async function expectDirectConversation(
  page: Page,
  counterpart: TestPerson,
  { isSelf = false } = {},
): Promise<void> {
  await expect(page).toHaveURL(DIRECT_CONVERSATION_PATH);
  const heading = isSelf ? `${counterpart.name} (você)` : counterpart.name;
  await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByText(`@${counterpart.username}`, { exact: true })).toBeVisible();
  await expect(page).toHaveTitle(`${counterpart.name} · Full Cycle Chat`);
}

/**
 * Intercepta as Server Actions de "Nova conversa" em qualquer página. A busca e a abertura vão ao
 * mesmo endereço, e o corpo as separa: o da busca leva a Conversa nula no meio dos argumentos.
 */
export async function routeNewConversationActions(
  page: Page,
  handlers: { search?: (route: Route) => Promise<void>; open?: (route: Route) => Promise<void> },
): Promise<void> {
  await routeServerAction(page, "**/*", async (route) => {
    const isSearch = (route.request().postData() ?? "").includes(",null,");
    const handle = isSearch ? handlers.search : handlers.open;
    await (handle ? handle(route) : route.continue());
  });
}

/** A seção Conversas diretas da barra lateral. */
export function directConversationsSection(page: Page): Locator {
  return page.getByRole("region", { name: "Conversas diretas" });
}

/** A linha de uma Conversa direta na barra lateral, pelo nome da outra Pessoa, com "(você)" na própria. */
export function directConversationLink(page: Page, person: TestPerson, { isSelf = false } = {}): Locator {
  const name = isSelf ? `${person.name} (você)` : person.name;
  return directConversationsSection(page).getByRole("link", { name, exact: true });
}

/** O painel de perfil, ao lado da Conversa. */
export function profilePanel(page: Page): Locator {
  return page.getByRole("complementary", { name: "Perfil" });
}

/** O botão do nome do autor de uma Mensagem no histórico, que abre o painel de perfil. */
export function messageAuthor(history: Locator, person: TestPerson): Locator {
  return history.getByRole("button", { name: person.name, exact: true }).first();
}

/** O avatar do autor de uma Mensagem no histórico, que também abre o painel, fora do Tab e do leitor de tela. */
export function messageAuthorAvatar(history: Locator, person: TestPerson): Locator {
  return history
    .getByRole("listitem")
    .filter({ has: history.page().getByRole("button", { name: person.name, exact: true }) })
    .first()
    .locator("button[aria-hidden]");
}

/** Confere o perfil pronto no painel: o nome, o @usuário e os campos da F09 em "—". */
export async function expectProfile(panel: Locator, person: TestPerson): Promise<void> {
  await expect(panel.getByText(person.name, { exact: true })).toBeVisible();
  await expect(panel.getByText(`@${person.username}`, { exact: true })).toBeVisible();
  for (const label of ["Cargo", "Telefone", "Status", "Presença"]) {
    await expect(panel.locator("dt", { hasText: label }).locator("xpath=following-sibling::dd[1]")).toHaveText("—");
  }
}

/** Se o endereço é o do Socket.IO da API do chat. */
function isRealtimeUrl(url: string): boolean {
  return url.includes("/socket.io/");
}

/** O pacote do Engine.IO com que o cliente troca o polling pelo WebSocket. */
const UPGRADE_PACKET = "5";

/**
 * Espera o tempo real da página ficar pronto: o WebSocket do Socket.IO aberto, depois do handshake,
 * o upgrade concluído e as leituras da primeira conexão acabadas. Antes do pacote de upgrade, os eventos ainda chegam pelo polling, fora dos
 * quadros do WebSocket. Chame antes de abrir a página, para não perder a conexão, e espere antes de
 * enviar, para o evento não chegar antes de a página estar nas salas.
 */
export async function realtimeOf(page: Page): Promise<WebSocket> {
  const socket = await page.waitForEvent("websocket", (ws) => isRealtimeUrl(ws.url()));
  await socket.waitForEvent("framesent", { predicate: (frame) => frame.payload === UPGRADE_PACKET });
  // A resposta da primeira conexão, sem `last_event_id`, revalida as listas: espera essas leituras
  // acabarem, para não contarem como leituras do que o teste faz depois.
  await page.waitForLoadState("networkidle");
  return socket;
}

/**
 * Entra como a Pessoa num contexto novo do navegador e espera a casca com o tempo real pronto. Quem
 * chama fecha o contexto no fim, pelo `page.context().close()`.
 */
export async function signInWithRealtime(browser: Browser, person: TestPerson): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const realtime = realtimeOf(page);
  await signIn(page, person);
  await expectGeral(page);
  await realtime;
  return page;
}

/** Espera um quadro do WebSocket do tempo real com o texto. */
export async function frameWith(socket: WebSocket, text: string): Promise<void> {
  await socket.waitForEvent("framereceived", { predicate: (frame) => String(frame.payload).includes(text) });
}

/**
 * Junta tudo o que o tempo real entrega à página, nos quadros do WebSocket e nas respostas do
 * polling do Socket.IO, para provar que um texto não chegou. Chame antes de abrir a página.
 */
export function collectRealtimePayloads(page: Page): () => Promise<string[]> {
  const frames: string[] = [];
  const bodies: Promise<string>[] = [];
  page.on("websocket", (ws) => {
    if (isRealtimeUrl(ws.url())) {
      ws.on("framereceived", (frame) => frames.push(String(frame.payload)));
    }
  });
  page.on("response", (response) => {
    if (isRealtimeUrl(response.url()) && response.request().method() === "GET") {
      bodies.push(response.text().catch(() => ""));
    }
  });
  return async () => [...frames, ...(await Promise.all(bodies))];
}

/** Como cortar e devolver a rede da página, pelo `controlNetwork`. */
export interface NetworkControl {
  /** Corta a rede e fecha o WebSocket aberto do tempo real, que o `setOffline` sozinho não fecha. */
  cut: () => Promise<void>;
  /** Devolve a rede: o Socket.IO reconecta na próxima tentativa automática. */
  restore: () => Promise<void>;
}

/**
 * Passa o WebSocket do tempo real da página por uma rota do Playwright, para o teste poder cortar a
 * rede com a conexão caindo na hora, como numa queda de verdade. Chame antes de abrir a página.
 */
export async function controlNetwork(page: Page): Promise<NetworkControl> {
  const open: { page: WebSocketRoute; server: WebSocketRoute }[] = [];
  let isCut = false;
  await page.routeWebSocket(
    (url) => isRealtimeUrl(url.href),
    (ws) => {
      if (isCut) {
        void ws.close();
        return;
      }
      open.push({ page: ws, server: ws.connectToServer() });
    },
  );
  return {
    async cut() {
      isCut = true;
      await page.context().setOffline(true);
      await Promise.all(open.splice(0).flatMap(({ page, server }) => [server.close(), page.close({ code: 4000 })]));
    },
    async restore() {
      isCut = false;
      await page.context().setOffline(false);
    },
  };
}

/**
 * Recusa a conexão do tempo real nas próximas aberturas da página, para os cenários de antes da F05
 * em que nenhum evento pode confirmar a Mensagem, como o envio cuja resposta se perdeu. Devolve como
 * desbloquear: o Socket.IO volta a conseguir conectar na próxima tentativa automática, pelo polling.
 */
export async function blockRealtime(page: Page): Promise<() => Promise<void>> {
  const matcher = (url: URL) => isRealtimeUrl(url.href);
  await page.route(matcher, (route) => route.abort());
  await page.routeWebSocket(matcher, (ws) => ws.close());
  return () => page.unroute(matcher);
}

/**
 * Grava `count` Mensagens da Pessoa no Canal numa consulta só, "Mensagem 01" a "Mensagem <count>",
 * com datas crescentes, um minuto entre elas, terminando um minuto atrás, e os ids na mesma ordem,
 * como o `insertMessage`.
 */
export async function insertMessages(
  database: pg.Pool,
  messages: { channelId: string; authorId: string; count: number },
): Promise<void> {
  await database.query(
    `INSERT INTO messages (id, conversation_id, author_person_id, client_message_id, body, created_at)
     SELECT uuidv7(at - now()), $1, $2, gen_random_uuid(), 'Mensagem ' || lpad(n::text, 2, '0'), at
     FROM generate_series(1, $3::int) AS n, LATERAL (SELECT now() - make_interval(mins => $3::int - n + 1) AS at) AS t`,
    [messages.channelId, messages.authorId, messages.count],
  );
}

/** Um item da lista do Histórico do Canal, pelo texto. */
export function messageOf(page: Page, channel: TestChannel, text: string): Locator {
  return historyOf(page, channel).getByRole("listitem").filter({ hasText: text });
}

/** Uma das Mensagens de `insertMessages` na lista do Histórico, pelo número. */
export function numberedMessageOf(page: Page, channel: TestChannel, n: number): Locator {
  return messageOf(page, channel, `Mensagem ${String(n).padStart(2, "0")}`);
}

/** O contêiner de rolagem do Histórico, que recebe o foco para a rolagem pelo teclado. */
export function historyScrollerOf(page: Page): Locator {
  return page.getByRole("region", { name: "Histórico" });
}

/** Se a chamada de Server Action é a leitura de uma página anterior do Histórico, com o `before`. */
function isOlderPageRequest(request: Request): boolean {
  try {
    const args: unknown = JSON.parse(request.postData() ?? "");
    return Array.isArray(args) && args.length === 3 && typeof args[1] === "string";
  } catch {
    return false;
  }
}

/**
 * Segura as leituras das páginas anteriores do Histórico do Canal até o teste decidir: `fail()` faz
 * as seguradas falharem, e as próximas continuam seguradas; `release()` deixa seguir as seguradas e
 * todas as próximas. `requests` conta as leituras pedidas; com `released`, elas seguem desde o começo,
 * só contadas.
 */
export async function holdOlderPages(
  page: Page,
  channel: TestChannel,
  { released = false }: { released?: boolean } = {},
): Promise<{ fail: () => Promise<void>; release: () => Promise<void>; requests: () => number }> {
  let isReleased = released;
  let count = 0;
  const held: Route[] = [];
  await routeChannelActions(page, channel, async (route) => {
    if (!isOlderPageRequest(route.request())) {
      await route.continue();
      return;
    }
    count += 1;
    if (isReleased) {
      await route.continue();
    } else {
      held.push(route);
    }
  });
  return {
    fail: async () => {
      await Promise.all(held.splice(0).map((route) => route.abort()));
    },
    release: async () => {
      isReleased = true;
      await Promise.all(held.splice(0).map((route) => route.continue()));
    },
    requests: () => count,
  };
}

/**
 * Rola o Histórico para cima com a roda do mouse até `done` valer, uma volta por tentativa do
 * `expect.poll`. O prazo é maior que o padrão: com a suíte em paralelo, a página pode demorar a
 * hidratar e a montar o sentinela.
 */
export async function wheelHistoryUntil(page: Page, done: () => Promise<boolean> | boolean): Promise<void> {
  await historyScrollerOf(page).hover();
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, -600);
      return done();
    }, { timeout: 15_000 })
    .toBe(true);
}

/** O começo do Canal, que só aparece depois da última página do Histórico. */
export function channelIntroOf(page: Page, channel: TestChannel): Locator {
  return page.getByRole("heading", { name: `Este é o começo do canal #${channel.name}` });
}

/** A pílula "Novas mensagens" da Conversa aberta. */
export function newMessagesPillOf(page: Page): Locator {
  return page.getByRole("button", { name: "Novas mensagens" });
}

/**
 * Abre o Canal já com 60 Mensagens, segurando as páginas anteriores para a lista não crescer
 * acima, e leva a Mensagem 45 à tela, longe do fim, como quem lê mais acima. Devolve a Mensagem lida.
 */
export async function readAboveInChannel(page: Page, channel: TestChannel): Promise<Locator> {
  await holdOlderPages(page, channel);
  const realtime = realtimeOf(page);
  await openChannel(page, channel);
  await realtime;
  const reading = numberedMessageOf(page, channel, 45);
  await reading.scrollIntoViewIfNeeded();
  await expect(numberedMessageOf(page, channel, 60)).not.toBeInViewport();
  return reading;
}

/**
 * O cenário da pílula "Novas mensagens": o Canal com 60 Mensagens da outra Pessoa, aberto por ela
 * num segundo contexto, e a Pessoa lendo acima. Devolve a página da outra Pessoa, para enviar, e a
 * Mensagem que a Pessoa lê.
 */
export async function readAboveWithOtherPerson(
  page: Page,
  browser: Browser,
  database: pg.Pool,
  channel: TestChannel,
  otherPerson: TestPerson,
): Promise<{ otherPage: Page; reading: Locator }> {
  await insertMessages(database, { channelId: channel.id, authorId: otherPerson.id, count: 60 });
  const [otherPage, reading] = await Promise.all([
    signInWithRealtime(browser, otherPerson).then(async (other) => {
      const realtime = realtimeOf(other);
      await openChannel(other, channel);
      await realtime;
      return other;
    }),
    readAboveInChannel(page, channel),
  ]);
  return { otherPage, reading };
}
