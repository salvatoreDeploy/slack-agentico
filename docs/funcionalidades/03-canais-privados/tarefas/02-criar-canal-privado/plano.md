# Plano da F03-T02: Criar Canal privado

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:** Dado o banco migrado, quando uma Pessoa cria um Canal com `type: private_channel`,
então a gravação passa, o que prova que o enum aceita o valor. O `migration:generate` depois da
migração responde que não há mudanças.

**Teste previsto:** e2e da API, `test/channels.e2e-spec.ts`, "cria o Canal privado só com quem
criou" (o mesmo do CA2).

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado uma Pessoa com Sessão, quando ela cria um Canal com `type: private_channel`, então recebe
  201 com o `channel` com `type: private_channel`, e só ela participa: outra Pessoa que já existia
  não o tem na lista.
- Sem `type`, o Canal nasce público, com `type: public_channel`.
- Um `type` fora dos dois valores responde 400 `validation_failed`, com o campo `type`.
- O nome de um Canal privado já usado responde 409 `channel_name_taken` com o mesmo corpo do Canal
  público, para quem participa e para quem não participa dele.
- O snapshot do contrato é igual ao gravado.

**Teste previsto:** e2e da API, `test/channels.e2e-spec.ts`:
- "cria o Canal privado só com quem criou";
- "sem type, o Canal nasce público" (o caso de sucesso que já existe passa a conferir o `type`);
- "um type inválido responde 400";
- "o nome de um Canal privado já usado responde 409 com o mesmo corpo";
- `test/openapi.e2e-spec.ts`, que já existe.

### CA3

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado criado por uma Pessoa, quando ela lista os Canais, então ele aparece com
  `type: private_channel`, na ordem de nome, entre os públicos.
- Outra Pessoa, que já existia, e uma conta criada depois do Canal não o têm na lista.
- Para essa outra Pessoa, `GET /v1/conversations/:id`, `GET …/messages` e `POST …/messages`
  respondem 404 com o mesmo corpo de um id que não existe.

**Teste previsto:** e2e da API, `test/channels.e2e-spec.ts`:
- "lista o Canal privado de quem participa, na ordem de nome, com o type";
- "o Canal privado não aparece para outra Pessoa nem para uma conta criada depois";
- "o Canal privado responde 404 a quem não participa, como um id que não existe".

### CA4

**Marca:** teste no Playwright

**Cenário:** Dado uma Pessoa no `#geral`, quando ela abre "Criar canal", então o Switch "Tornar
privado" está desligado, com a explicação "Só pessoas convidadas veem e participam de um canal
privado.". Quando ela liga o Switch, digita o nome e cria, então cai no Canal novo, privado.

**Teste previsto:** Playwright, `e2e/03-canais-privados/criar-canal-privado.spec.ts`.

### CA5

**Marca:** teste no Playwright

**Cenário:** Dado o Canal privado recém-criado, então a linha dele na barra lateral e o título do
cabeçalho mostram o cadeado, com o nome acessível "Canal privado". O `#geral`, na mesma barra
lateral, continua com o `#`.

**Teste previsto:** Playwright, `e2e/03-canais-privados/criar-canal-privado.spec.ts` (o mesmo do
CA4).

### CA6

**Marca:** teste no Playwright

**Cenário:** Os cenários do CA4 e do CA5, e mais estes:
- o Canal privado criado só pelo teclado: Tab até "Adicionar canal", Enter, o nome, Tab até o
  Switch, Espaço, Enter no "Criar canal";
- dado um Canal privado da fixture, de que só a outra Pessoa participa, a Pessoa da Sessão não o vê
  na barra lateral, e o endereço dele mostra a Conversa não encontrada.

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
`criar-canal-privado-pelo-teclado.spec.ts` e `canal-privado-invisivel-para-quem-nao-participa.spec.ts`.

### CA7

**Marca:** documento

**Cenário:** Quem revisa abre o `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames `Diálogos / Criar canal / Padrão` (o Switch "Tornar privado") e `Conversa / Estrutura
/ Canal privado` (o cadeado na barra lateral e no cabeçalho), nos dois temas, e como cada estado foi
produzido.

## Contrato

### POST /v1/channels · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Corpo da requisição | `name`, `description` opcional | `name`, `description` opcional, `type` opcional: `public_channel` (padrão) ou `private_channel` |
| Resposta de sucesso | 201 com `{ id, name, description }` | 201 com `{ id, name, description, type }` |
| Erros | Sem mudança | Sem mudança; o `type` inválido entra no 400 `validation_failed` |

O Canal privado grava só a participação de quem criou, sem o lock das participações.

### GET /v1/channels · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Resposta de sucesso | 200 com `channels`, os públicos de que a Pessoa participa | 200 com `channels`, os públicos e os privados de que a Pessoa participa, cada um com `type`, em ordem de nome |

### GET /v1/conversations/:id · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Resposta de sucesso | `type`: `public_channel` | `type`: `public_channel` ou `private_channel` |

### Server Action `createChannel` (web) · alterada

Passa a ler o Switch "Tornar privado" do formulário (`private` ligado) e manda `type:
private_channel` à API. O resto do contrato da F02-T05 não muda.

### conversations · chat · alterada

- O enum `conversations_type_enum` ganha `private_channel`. A migração é gerada pelo
  `migration:generate`, que recria o enum; o `down` volta ao enum só com `public_channel` e, antes,
  apaga os Canais privados, que o enum antigo não aceita.
- O `CHECK` `conversations_name_by_type` e o índice `conversations_channel_name_key` não mudam:
  os dois já contam com o Canal privado (spec da F02, "Conversas e participação").

## Verificação do contrato

| Item | Critério |
| --- | --- |
| Enum com `private_channel` | CA1 |
| `POST /v1/channels` 201 privado, só com quem criou | CA2 |
| `POST /v1/channels` 201 sem `type`, público | CA2 |
| `POST /v1/channels` 400 com `type` inválido | CA2 |
| `POST /v1/channels` 409 com o nome de um Canal privado | CA2 |
| `GET /v1/channels` com os privados de quem participa, o `type` e a ordem | CA3 |
| `GET /v1/conversations/:id`, `…/messages` 404 para quem não participa do Canal privado | CA3 |
| `createChannel` com o Switch | CA4 |

## Decisões

- **Criação na API.** O `ConversationsService.createChannel` recebe o tipo. A validação do nome e
  da descrição continua fora da transação. No Canal privado, a transação grava o Canal e só a
  participação de quem criou, sem o lock das participações e sem o `joinAllPeople` (spec da F03,
  "Conversas e participação"). O nome já usado continua vindo do índice único.
- **Lista.** O `listChannelsOf` deixa de filtrar por `public_channel` e passa a filtrar pelos dois
  tipos de Canal, para a Conversa direta da F04 não entrar na lista de Canais. A ordem continua por
  nome.
- **Conferência de acesso.** A mesma do Canal público: o `assertParticipant` e o
  `findParticipatedById` já conferem a participação, sem olhar o tipo. Nada muda nelas.
- **Forma do Canal.** `ChannelResponse` ganha `type`, com o enum dos dois tipos de Canal. A
  `ConversationResponse` já tem `type`, e o enum passa a ter os dois valores.
- **Switch.** Um primitivo novo, `Switch`, sobre o Switch do Radix, com o estado ligado em
  `primary` e o foco no padrão do design system ("Estados de interação"). No diálogo, a linha do
  frame: "Tornar privado" em negrito, a explicação abaixo, e o Switch à direita, com o rótulo
  associado. O Radix envia o valor no formulário pelo `name`, e a Server Action o lê como as outras
  entradas.
- **Cadeado.** O `ChannelIcon` passa a receber o tipo: `Hash` no público, decorativo, como hoje, e
  `Lock` no privado, com `role="img"` e o nome acessível "Canal privado". O nome acessível faz o
  leitor de tela anunciar que o Canal é privado, que só o ícone mostra. A barra lateral e o
  cabeçalho usam o mesmo componente.
- **Sem o diálogo de Convite.** No sucesso, a ação redireciona para `/canais/<id>`, como no Canal
  público. O `?convidar=1` e o diálogo que abre em seguida são da tarefa 06.
- **Fixture de Canal privado.** `privateChannel` é uma fixture que devolve uma função: o teste a
  chama com as Pessoas que participam e recebe o Canal, com nome único `e2e-privado-<id>`. Os
  Canais criados por ela são apagados ao fim. Ela grava direto no banco, sem o lock, porque só
  grava as participações escolhidas.
- **Plano de testes e2e.** A F03 ganha o arquivo `e2e/plans/03-canais-privados.plan.md`, que
  aponta para a spec da F03, com a seção desta tarefa.

## Arquivos e interfaces

**API do chat**

- `src/conversations/conversation.entity.ts`: `CONVERSATION_TYPES` com `private_channel`.
- `migrations/<timestamp>-AddPrivateChannelType.ts`: a migração gerada, com o `down` que apaga os
  Canais privados.
- `src/conversations/conversations.dto.ts`: `CreateChannelDto.type`, `ChannelResponse.type` e o
  tipo `ChannelType`.
- `src/conversations/conversations.service.ts`: `createChannel(personId, name, description, type)`.
- `src/conversations/conversations.repository.ts`: `listChannelsOf` pelos dois tipos de Canal e
  `joinPerson(conversationId, personId)`.
- `src/conversations/conversations.controller.ts`: o `type` passado ao service.
- `openapi.json`: regravado.
- `test/channels.e2e-spec.ts`: os casos do CA2 e do CA3.

**Web**

- `src/app/components/switch.tsx`: o primitivo `Switch`.
- `src/app/components/create-channel-dialog.tsx`: a linha "Tornar privado".
- `src/app/utils/create-channel-validation.ts`: `readCreateChannelFields` com `isPrivate`.
- `src/app/actions/create-channel.ts` e `src/app/services/chat-api.ts`: o `type` na criação, e
  `Channel` e `Conversation` com o `type` dos dois Canais.
- `src/app/components/channel-icon.tsx`: o `type` e o cadeado.
- `src/app/components/sidebar.tsx`, `conversation-header.tsx` e
  `src/app/(app)/(shell)/canais/[id]/page.tsx`: o `type` passado ao ícone.
- `e2e/fixtures.ts`: a fixture `privateChannel`.
- `e2e/03-canais-privados/*.spec.ts` e `e2e/plans/03-canais-privados.plan.md`.

## Testes existentes que mudam

- `test/channels.e2e-spec.ts` da API: "lista os Canais da Pessoa em ordem de nome, com o #geral" e
  "cria o Canal com o nome normalizado e a descrição tratada" comparam o `channel` inteiro, que
  ganha `type: public_channel`.

## Mudança de dados

Nenhuma.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, "Dados", tabela de entidades: a linha das Conversas ganha "Alteração `planejada`:
  o tipo `private_channel` (F03)".
- `docs/lld.md`, "Dados", regras de Conversas e participação: o Canal privado tem só a participação
  de quem o criou e de quem foi convidado, como "Alteração `planejada`".
- `docs/lld.md`, "Interfaces", "API do chat: Conversas": `GET /v1/channels` e `POST /v1/channels`
  ganham a "Alteração `planejada`" do `type` e dos privados.
- `docs/lld.md`, "Segurança": a pendência do lugar da conferência de participação sai para o Canal
  privado, com a regra da spec da F03 (o service de Conversas confere, como no público). A Conversa
  direta continua "a definir", com a F04. O item correspondente sai de "Questões em aberto" e
  volta só para a Conversa direta.
- `docs/lld.md`, "Cliente", tabela de telas: a linha "Diálogo na casca" passa a "Criar Canal público
  (F02) e privado (F03)", com a parte do privado `planejada`.
