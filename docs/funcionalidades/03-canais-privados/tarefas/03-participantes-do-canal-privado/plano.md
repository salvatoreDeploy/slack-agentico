# Plano da F03-T03: Participantes do Canal privado

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado de que participam três Pessoas, quando uma delas lê a Conversa, então
  recebe 200 com `participant_count: 3`.
- Dado o `#geral`, a `participant_count` é igual ao número de Pessoas do banco, porque todo Canal
  público tem a participação de todas.

**Teste previsto:** e2e da API, `test/conversations.e2e-spec.ts`:
- "traz a participant_count do Canal privado";
- "o #geral existe depois da migração, sem criador e com a descrição", que passa a conferir a
  `participant_count`.

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado com "Carla Dias", "ana Souza" e "Bruno Lima", quando uma delas lista os
  Participantes, então recebe 200 com `participants` em ordem de nome ("ana Souza", "Bruno Lima",
  "Carla Dias"), cada um só com `id`, `name` e `username`.
- O id malformado, a Conversa inexistente e o Canal privado de que a Pessoa não participa
  respondem o mesmo 404 `not_found`.
- Sem Sessão, 401.
- O snapshot do contrato é igual ao gravado.

**Teste previsto:** e2e da API, `test/participants.e2e-spec.ts`:
- "lista os Participantes em ordem de nome";
- "%s responde o mesmo 404" (o `it.each` dos três casos, como em `conversations.e2e-spec.ts`);
- "responde 401 sem Sessão";
- `test/openapi.e2e-spec.ts`, que já existe.

### CA3

**Marca:** teste no Playwright

**Cenário:** Dado um Canal privado da fixture com a `person` e a `otherPerson`, quando a `person`
abre o Canal, então o cabeçalho tem o botão "2 participantes", com o ícone de pessoas e o número.
Quando ela clica nele, então abre o diálogo "Participantes de #nome". O Esc fecha o diálogo, e o
foco volta ao botão.

**Teste previsto:** Playwright, `e2e/03-canais-privados/ver-participantes.spec.ts` (o clique) e
`ver-participantes-pelo-teclado.spec.ts` (o Esc e o foco).

### CA4

**Marca:** teste no Playwright

**Cenário:** Dado o diálogo "Participantes de #nome" aberto, então ele não tem o botão "Convidar
pessoas". O lugar do botão é conferido na revisão do diff (ver "Decisões", "Lugar do Convite").

**Teste previsto:** Playwright, `e2e/03-canais-privados/ver-participantes.spec.ts` (o mesmo do
CA3).

### CA5

**Marca:** teste no Playwright

**Cenário:**
- **Contagem e lista:** dado o Canal privado do CA3, a lista tem "Ana Teste (você)" e "Bruno
  Outro", cada um com o @usuário, em ordem de nome.
- **Teclado:** Tab até o botão da contagem, Enter abre, Esc fecha, e o foco volta ao botão.
- **Acessibilidade:** o `@axe-core/playwright` no diálogo aberto, sem violações.
- **Canal público:** dado o Canal da fixture `testChannel`, o cabeçalho não tem o botão da
  contagem.

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `ver-participantes.spec.ts`: a contagem, a lista com "(você)" e o axe-core;
- `ver-participantes-pelo-teclado.spec.ts`: o fluxo pelo teclado;
- `canal-publico-sem-contagem.spec.ts`: o Canal público sem o botão.

### CA6

**Marca:** documento

**Cenário:** Quem revisa abre o `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames `Conversa / Estrutura / Canal privado` (o botão da contagem no cabeçalho) e `Conversa
/ Sobreposições / Participantes do canal privado` (o diálogo, sem o botão "Convidar pessoas"), nos
temas claro e escuro, em 1440 × 900, e como cada estado foi produzido.

## Contrato

### GET /v1/conversations/:id · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Resposta de sucesso | 200 com `{ id, type, name, description, created_at, created_by }` | 200 com `{ id, type, name, description, created_at, created_by, participant_count }`; `participant_count` é inteiro, em toda Conversa |

### GET /v1/conversations/:id/participants · nova

| Item | Descrição |
| --- | --- |
| Autenticação | Sessão, pelo cookie `session` |
| Parâmetros de caminho | `id`, string; um valor que não é UUID recebe 404 |
| Resposta de sucesso | 200 com `{ participants: [{ id, name, username }] }`, em ordem de nome e, no empate, de @usuário; sem paginação |
| Erros | 401 `unauthenticated`; 404 `not_found` para o id malformado, a Conversa inexistente e a Conversa sem participação de quem pede |

### Página `/canais/<id>` (web) · alterada

Só no Canal privado, a página também lê `GET /v1/conversations/:id/participants`, pelo Server
Component. O `401` e o `404` dessa leitura seguem a reação das outras leituras da página: a Sessão
vencida e a Conversa não encontrada.

## Verificação do contrato

| Item | Critério |
| --- | --- |
| `GET /v1/conversations/:id` 200 com `participant_count` | CA1 |
| `GET …/participants` 200 em ordem de nome, com `{ id, name, username }` | CA2 |
| `GET …/participants` 404 para id malformado, inexistente e sem participação | CA2 |
| `GET …/participants` 401 sem Sessão | CA2 |
| Página do Canal privado com a contagem e a lista | CA3, CA5 |

## Decisões

- **Rota no módulo `conversations`.** A spec põe a contagem e a lista no `conversations`
  ("Módulos da API do chat"). O `ConversationsService.listParticipants(id, personId)` confere a
  participação com o `assertParticipant`, que já dá o mesmo 404 da Conversa, e lê a lista no
  repository, com a junção em `people`.
- **Contagem na mesma leitura.** O `findParticipatedById` conta as participações numa subconsulta
  da mesma consulta, sem uma segunda ida ao banco. A contagem vem em toda Conversa, como diz a
  spec, e a web decide quando mostrá-la.
- **Ordem com desempate.** Ordem de nome, como a spec pede, e de @usuário no empate, porque o nome
  não é único e a ordem do teste precisa ser estável. A comparação usa a collation do banco, a mesma
  da ordem dos Canais.
- **Sem paginação.** A lista vem inteira: um Canal privado tem poucas Pessoas, e a paginação das
  outras listas está "a definir" no LLD ("Interfaces"). A rota responde também no Canal público,
  porque a spec não lhe dá o 422; a web só a chama no privado.
- **Leitura na página.** A página encadeia a leitura dos Participantes à da Conversa, dentro do
  mesmo `Promise.all` do histórico e da Pessoa: só no Canal privado, e com uma ida a mais só depois
  da Conversa, sem atrasar as outras leituras.
- **Componente.** `ChannelParticipants`, um Client Component pequeno, com o botão do cabeçalho e o
  diálogo, sobre o `Dialog` que já existe. O cabeçalho continua Server Component e o recebe só no
  Canal privado. O botão mostra o ícone `Users` e o número, com o nome acessível "N participantes"
  ("1 participante" no singular), que contém o texto visível. O Radix devolve o foco ao botão ao
  fechar.
- **Lista.** Cada linha com o avatar, o nome, "(você)" quando é a Pessoa da Sessão, e o @usuário,
  como o frame. A lista rola dentro do diálogo quando passa da altura dele.
- **Lugar do Convite.** O `ChannelParticipants` controla o estado aberto do diálogo, e o
  `DialogFooter` fica sem conteúdo até a tarefa 05, que acrescenta ali o botão "Convidar pessoas" e
  a troca da lista pelo diálogo de Convite. Sem o botão, o rodapé não é renderizado.
- **Revalidação da contagem (consumida pela tarefa 05).** A contagem e a lista vêm do render da
  página. Depois do Convite, a Server Action revalida o caminho do Canal, e a página relida traz a
  contagem e a lista novas, sem estado no cliente.
- **Base dos testes da API.** O `insertChannel` de `test/support/conversation-rows.ts` ganha a
  opção `type`, com `public_channel` como padrão, para os testes gravarem o Canal privado direto
  no banco.

## Arquivos e interfaces

**API do chat**

- `src/conversations/conversations.repository.ts`: `findParticipatedById` com a contagem e
  `listParticipants(conversationId)`.
- `src/conversations/conversations.service.ts`: `getConversation` devolve a Conversa com a
  contagem; `listParticipants(id, personId)`.
- `src/conversations/conversations.dto.ts`: `ConversationResponse.participant_count`,
  `ParticipantResponse` e `ParticipantListResponse`.
- `src/conversations/conversations.controller.ts`: `GET conversations/:id/participants`.
- `openapi.json`: regravado.
- `test/support/conversation-rows.ts`: `insertChannel` com `type`.
- `test/conversations.e2e-spec.ts` e `test/participants.e2e-spec.ts`.

**Web**

- `src/app/services/chat-api.ts`: `Conversation.participant_count`, o tipo `Participant` e
  `listParticipants(token, id)`, com o resultado `ok`, `not_found` ou `unauthenticated`.
- `src/app/components/channel-participants.tsx`: o botão e o diálogo.
- `src/app/components/conversation-header.tsx`: recebe o `ChannelParticipants` como conteúdo no
  fim do cabeçalho.
- `src/app/(app)/(shell)/canais/[id]/page.tsx`: a leitura dos Participantes no Canal privado.
- `e2e/03-canais-privados/ver-participantes.spec.ts`, `ver-participantes-pelo-teclado.spec.ts` e
  `canal-publico-sem-contagem.spec.ts`.
- `e2e/plans/03-canais-privados.plan.md`: a seção desta tarefa.

## Testes existentes que mudam

- `test/conversations.e2e-spec.ts` da API: "o #geral existe depois da migração, sem criador e com a
  descrição" compara o corpo inteiro, que ganha a `participant_count`.

## Mudança de dados

Nenhuma.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, cabeçalho: a data.
- `docs/lld.md`, "Interfaces", "API do chat: Conversas": a frase de abertura aponta para as specs da
  F02 e da F03; `GET /v1/conversations/:id` ganha a "Alteração `planejada`" da `participant_count`;
  a linha nova `GET /v1/conversations/:id/participants`, `planejada`.
- `docs/lld.md`, "Cliente", tabela de telas: `/canais/<id>` passa a ler os Participantes no Canal
  privado e a abrir "Participantes de #nome", com essas partes `planejadas`.
