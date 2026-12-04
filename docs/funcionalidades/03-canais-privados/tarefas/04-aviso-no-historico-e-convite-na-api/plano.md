# Plano da F03-T04: Aviso no histórico e Convite na API

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste de integração

**Cenário:**
- Dado o banco migrado, quando uma Mensagem é gravada sem `kind`, então ela fica `text`, o que
  prova que as Mensagens que já existiam viraram `text`.
- Um Aviso (`invite`) com `notice` e sem autor, `client_message_id` e corpo é gravado.
- O banco recusa, pelo `CHECK`: um `text` sem corpo, um `text` com `notice`, um `invite` com autor
  e um `invite` sem `notice`.
- O `migration:generate` depois da migração responde que não há mudanças.

**Teste previsto:** integração, `src/messages/messages-schema.int-spec.ts`, com o banco
`chat_test` e sem módulo do Nest:
- "uma Mensagem gravada sem kind fica text";
- "grava o Aviso sem autor, client_message_id e corpo";
- "o CHECK recusa %s" (o `it.each` dos quatro casos).

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado da Ana, quando ela convida Bruno e Carla, então recebe 201 com o Aviso
  (`kind: invite`, `actor` Ana, `invitees` Bruno e Carla, na ordem do pedido), e os dois passam a
  participar.
- Num Convite com Bruno, que já participa, e Davi, o Aviso lista só Davi.
- Com todos já participando, a resposta é 200 com `message: null`, e nenhum Aviso novo é gravado.
- Um id que não é de uma Pessoa responde 400 `validation_failed`, com o campo `person_ids`, e nada
  é gravado: nem as participações das outras Pessoas do pedido, nem o Aviso.
- `person_ids` vazio, acima do limite, ou com um valor que não é UUID, responde 400.
- Num Canal público, 422 `conversation_not_private`.
- O id malformado, a Conversa inexistente e o Canal privado de que quem convida não participa
  respondem o mesmo 404 `not_found`.
- Sem Sessão, 401.
- Dois Convites simultâneos com a mesma Pessoa deixam um Aviso só com ela.
- O snapshot do contrato é igual ao gravado.

**Teste previsto:** e2e da API, `test/invites.e2e-spec.ts`:
- "responde 201 com o Aviso, e as Pessoas convidadas passam a participar";
- "ignora quem já participa, e o Aviso lista só quem entrou agora";
- "com todos já participando, responde 200 com null, sem Aviso novo";
- "um id que não é de Pessoa responde 400 sem gravar nada";
- "%s em person_ids responde 400" (o `it.each` de vazio, acima do limite e malformado);
- "num Canal público responde 422";
- "%s responde o mesmo 404" (o `it.each` dos três casos);
- "responde 401 sem Sessão";
- "dois Convites simultâneos com a mesma Pessoa deixam um Aviso só";
- `test/openapi.e2e-spec.ts`, que já existe.

### CA3

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado com uma Mensagem, um Convite e outra Mensagem, quando um Participante lê o
  histórico, então recebe os três itens nessa ordem, as Mensagens com `kind: text` e o Aviso com
  `kind: invite`, `actor` e `invitees`, cada um `{ id, name, username }`.
- Com a Pessoa convidada apagada no banco, o Aviso continua, com `null` no lugar dela; com quem
  convidou apagado, `actor: null`.
- A Pessoa convidada lê o histórico anterior ao Convite.
- `POST …/messages` responde com `kind: text`.

**Teste previsto:** e2e da API:
- `test/invites.e2e-spec.ts`: "a Pessoa convidada lê o histórico anterior";
- `test/messages.e2e-spec.ts`: "o Aviso aparece na ordem, entre as Mensagens, com actor e
  invitees" e "uma Pessoa apagada vem null no Aviso, que continua no histórico"; o caso de
  envio que já existe passa a conferir o `kind`.

### CA4

**Marca:** teste de unidade

**Cenário:** Dado quem convidou e os convidados, a função monta:
- "@ana convidou @bruno";
- "@ana convidou @bruno e @carla";
- "@ana convidou @bruno, @carla e @davi";
- "alguém convidou @bruno", com `null` no lugar de quem convidou;
- "@ana convidou @bruno e alguém", com `null` no lugar de um convidado.

**Teste previsto:** Vitest, `src/app/utils/invite-notice.test.ts`, um caso por linha acima.

### CA5

**Marca:** teste no Playwright

**Cenário:**
- Dado um Canal privado com uma Mensagem de ontem, um Aviso de hoje gravado pela fixture e uma
  Mensagem depois dele, quando a Pessoa abre o Canal, então o histórico mostra a Mensagem, o
  separador "Hoje", o Aviso "@<quem convidou> convidou @<convidado>" numa linha própria, sem
  avatar e sem horário, e a outra Mensagem, com o autor e o horário.
- Com a Pessoa convidada apagada, o Aviso mostra "alguém".
- O `@axe-core/playwright` no Canal com o Aviso, sem violações.

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `aviso-no-historico.spec.ts`: a ordem, o separador de dia, a linha própria e o axe-core;
- `aviso-com-pessoa-apagada.spec.ts`: "alguém".

### CA6

**Marca:** documento

**Cenário:** Quem revisa abre o `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com o frame `Conversa / Lista / Aviso no histórico`, nos temas claro e escuro, em 1440 × 900, e
como o estado foi produzido.

## Contrato

### messages · chat · alterada

| Coluna | Antes | Depois |
| --- | --- | --- |
| `kind` | — | enum `messages_kind_enum` (`text`, `invite`), não nulo, padrão `text` |
| `author_person_id` | `uuid`, não nulo | `uuid`, nulo |
| `client_message_id` | `uuid`, não nulo | `uuid`, nulo |
| `body` | `text`, não nulo | `text`, nulo |
| `notice` | — | `jsonb`, nulo: `{ "actor_person_id": uuid, "invitee_person_ids": uuid[] }`, na ordem do Convite |

- `CHECK` `messages_columns_by_kind`: no `text`, `author_person_id`, `client_message_id` e `body`
  não nulos e `notice` nulo; no `invite`, os três nulos e `notice` não nulo. Fica declarado na
  entidade, com o texto que o Postgres guarda, como o `conversations_name_by_type`.
- A chave estrangeira do autor (`ON DELETE CASCADE`), a única
  `messages_author_client_message_key` e o índice `messages_conversation_id_id_idx` não mudam.
- O `down` apaga os Avisos antes de voltar as três colunas a não nulas.

### POST /v1/conversations/:id/participants · nova

| Item | Descrição |
| --- | --- |
| Autenticação | Sessão, pelo cookie `session` |
| Parâmetros de caminho | `id`, string; um valor que não é UUID recebe 404 |
| Corpo da requisição | `person_ids`: lista de UUIDs, obrigatória, de 1 ao `tamanho do Convite`; os repetidos contam uma vez |
| Resposta de sucesso | 201 com `{ message: InviteNotice }`, quando alguém passou a participar; 200 com `{ message: null }`, quando todos já participavam |
| Erros | 400 `validation_failed` (`person_ids` fora da forma, ou com um id que não é de uma Pessoa), 400 `malformed_body`, 401 `unauthenticated`, 404 `not_found`, 413 `payload_too_large`, 422 `conversation_not_private` |

`InviteNotice`: `{ id, conversation_id, kind: "invite", created_at, actor, invitees }`, em que
`actor` é `{ id, name, username }` ou `null`, e `invitees` é a lista de `{ id, name, username }` ou
`null`, na ordem do pedido.

### GET /v1/conversations/:id/messages · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Resposta de sucesso | `messages`: lista de `Message` | `messages`: lista de `Message` ou `InviteNotice`, pelo `kind` (`oneOf` com `discriminator` no contrato); `Message` ganha `kind: "text"` |

### POST /v1/conversations/:id/messages · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Resposta de sucesso | 201 ou 200 com `Message` | 201 ou 200 com `Message`, agora com `kind: "text"` |

### Código de erro `conversation_not_private` · novo

Status 422, no tipo `ErrorCode` e no mapa de status do filter. `detail`: "Só é possível convidar
para um canal privado."

## Verificação do contrato

| Item | Critério |
| --- | --- |
| `kind` com padrão `text` nas Mensagens que já existem | CA1 |
| `CHECK` `messages_columns_by_kind` | CA1 |
| `POST …/participants` 201 com o Aviso, e as participações | CA2 |
| `POST …/participants` 200 com `null` | CA2 |
| `POST …/participants` 400 (forma e id que não é de Pessoa) | CA2 |
| `POST …/participants` 401, 404 e 422 | CA2 |
| Convites simultâneos | CA2 |
| `GET …/messages` com os dois tipos, na ordem, e `null` da Pessoa apagada | CA3 |
| `POST …/messages` com `kind: text` | CA3 |
| `400 malformed_body` e `413 payload_too_large` | Sem teste próprio: vêm do leitor do corpo global, já provados em `test/errors.e2e-spec.ts` |

## Decisões

- **Ordem dos erros do Convite.** A forma do corpo (400) vem do DTO. Depois, dentro da transação: a
  participação de quem convida (404), o tipo do Canal (422) e a existência das Pessoas (400). Quem
  não participa recebe o 404 antes de saber o tipo, como manda a "Segurança" do LLD.
- **Pessoas que não existem.** Uma leitura de `people` pelos ids do pedido, antes de gravar, e não
  o erro da chave estrangeira, que viraria 500. O `errors` diz só "Uma ou mais Pessoas não
  existem.", sem listar os ids, para o 400 não confirmar quais existem.
- **Gravação.** `INSERT … SELECT unnest(…) ON CONFLICT DO NOTHING RETURNING person_id` grava os
  pares que faltam numa consulta e devolve os gravados. O Aviso lista esses ids na ordem do pedido,
  sem os repetidos. Sem nenhum gravado, a transação não grava o Aviso, e a resposta é 200.
- **Transação.** `@Transactional()` no service que orquestra o Convite, como a criação de Canal. A
  participação, o Aviso e as conferências correm na mesma transação, e o `@nestjs-cls` a passa ao
  repository de cada módulo.
- **Leitura do histórico.** O `listNewestFirst` passa a juntar o autor com `LEFT JOIN`, porque o
  Aviso não tem autor. As Pessoas dos Avisos da página são lidas numa consulta só, pelos ids de
  todos os `notice` da página, e a que não existe mais vira `null`.
- **Envio idempotente.** Não muda: o Aviso tem `client_message_id` nulo, e a única do autor não o
  alcança. O `sendMessage` continua gravando só `text`, pelo padrão da coluna.
- **Forma no contrato.** `MessageResponse` ganha `kind: "text"`, e `InviteNoticeResponse` é a
  classe nova. A lista do histórico é `oneOf` das duas, com `discriminator` em `kind`, para o
  contrato dizer qual forma vem em cada item.
- **Web: tipos e lista.** `Message` ganha `kind: "text"`, `InviteNotice` é o tipo novo, e o
  histórico é `HistoryItem = Message | InviteNotice`. O `ChannelConversation` desenha o Aviso pelo
  `InviteNoticeItem` e a Mensagem pelo `MessageItem`. A chave do Aviso é o `id`, porque ele não tem
  `client_message_id`. As Mensagens enviadas nesta visita continuam só `text`.
- **Agrupamento.** O histórico ainda não agrupa as Mensagens seguidas do mesmo autor: cada uma tem
  o layout `full`. O Aviso fica numa linha própria e conta para o separador de dia como qualquer
  item, e o agrupamento, quando entrar, quebra no Aviso.
- **Linha do Aviso.** Um `li` sem avatar e sem horário, com o texto alinhado ao das Mensagens (o
  recuo do avatar e do `gap`), em `text-small text-fg-muted`, como o frame. A data fica num `time`
  invisível, para o separador de dia e o leitor de tela.
- **Texto.** `inviteNoticeText(actor, invitees)`, função pura em `src/app/utils/invite-notice.ts`.
  "alguém" sem `@` no lugar de `null`.
- **Fixtures.** A API ganha `insertInviteNotice` em `test/support/message-rows.ts`, e a web ganha
  `insertInviteNotice` e a fixture `extraPerson` em `e2e/fixtures.ts`, uma Pessoa a mais que o
  teste pode apagar no meio do cenário.
- **Módulo do Convite.** Um módulo novo, `invites`, com o `POST …/participants`. Ele depende do
  `conversations` (conferências e participações) e do `messages` (o Aviso), sem ciclo: o
  `messages` já depende do `conversations`, e o caminho que a spec descrevia, com o
  `conversations` chamando o `messages`, criaria um ciclo entre os dois. Descartados: o
  `forwardRef` do Nest, que esconde o ciclo, e o Convite dentro do `messages`, que mistura
  participação com Mensagens. A spec e o LLD mudam no commit de plano.
- **`tamanho do Convite`: 50 Pessoas.** O teto barra um pedido enorme numa transação só e cobre com
  folga um Convite montado pela busca de 10 resultados. Constante, em "Valores e configuração" do
  LLD.

## Arquivos e interfaces

**API do chat**

- `src/messages/message.entity.ts`: `kind`, `notice`, as três colunas nulas e o `@Check`.
- `migrations/<timestamp>-AddInviteNoticeToMessages.ts`: a migração gerada, com o `down` que apaga
  os Avisos.
- `src/messages/messages.repository.ts`: `listNewestFirst` com o `LEFT JOIN`, `insertInviteNotice`
  e a leitura das Pessoas dos Avisos.
- `src/messages/messages.service.ts`: `recordInviteNotice(conversationId, actorId, inviteeIds)` e o
  histórico com os dois tipos.
- `src/messages/messages.dto.ts`: `MessageResponse.kind`, `InviteNoticeResponse` e o `oneOf` da
  página.
- `src/conversations/conversations.repository.ts`: `addParticipants(conversationId, personIds)` e
  `findExistingPeople(personIds)`.
- `src/conversations/conversations.service.ts`: `addParticipants`, com as conferências de
  participação, tipo e Pessoas.
- `src/conversations/conversations.errors.ts`: `ConversationNotPrivateError`.
- `src/common/errors/`: `conversation_not_private` no `ErrorCode` e no mapa de status.
- `src/invites/`: `invites.module.ts`, `invites.controller.ts` (`POST conversations/:id/participants`),
  `invites.service.ts` (`invite(conversationId, actorId, personIds)`, com a transação) e
  `invites.dto.ts` (`InviteDto.person_ids` e `InviteResponse`); o registro no `AppModule`.
- `openapi.json`: regravado.
- `src/messages/messages-schema.int-spec.ts`, `test/invites.e2e-spec.ts`,
  `test/messages.e2e-spec.ts` e `test/support/message-rows.ts`.

**Web**

- `src/app/services/chat-api.ts`: `Message.kind`, `InviteNotice`, `HistoryItem` e o
  `listMessages` com os dois tipos.
- `src/app/utils/invite-notice.ts` e `invite-notice.test.ts`.
- `src/app/components/invite-notice-item.tsx`: a linha do Aviso.
- `src/app/components/channel-conversation.tsx`: a lista com os dois tipos.
- `src/app/actions/send-message.ts` e o `send` do `ChannelConversation`: a Mensagem pendente com
  `kind: "text"`.
- `e2e/fixtures.ts`: `insertInviteNotice` e `extraPerson`.
- `e2e/03-canais-privados/aviso-no-historico.spec.ts` e `aviso-com-pessoa-apagada.spec.ts`.
- `e2e/plans/03-canais-privados.plan.md`: a seção desta tarefa.

## Testes existentes que mudam

- `test/messages.e2e-spec.ts` da API: "responde 201 com a Mensagem cortada nas pontas e o autor"
  compara a Mensagem inteira, que ganha `kind: "text"`.

## Mudança de dados

Nenhuma além da migração: as Mensagens que já existem ficam `text` pelo padrão da coluna nova.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, "Dados", tabela de entidades: a linha das Mensagens ganha a "Alteração
  `planejada`" do `kind` e do `notice`, com a ADR 0026.
- `docs/lld.md`, "Dados", regras de Conversas e participação: a "Alteração `planejada`" do Convite,
  do Aviso sem chave estrangeira e do filtro pelo tipo `text`.
- `docs/lld.md`, "Interfaces", "API do chat: Conversas": `GET …/messages` e `POST …/messages`
  ganham a "Alteração `planejada`" do `kind`; a linha nova `POST …/participants`, `planejada`.
- `docs/lld.md`, "Concorrência e idempotência": o item do Convite, `planejado`.
- `docs/lld.md`, "Decisões": a ADR 0026 entra no índice.
- `docs/lld.md`, "Módulos da API do chat": o módulo `invites`, `planejado`, e o que o
  `conversations` e o `messages` passam a fazer pelo Convite.
- `docs/lld.md`, "Valores e configuração": o `tamanho do Convite`, 50 Pessoas, constante.

Na spec da F03, "Módulos da API do chat": o Convite passa ao módulo `invites`, e o
`conversations` só grava as participações que ele pede.
