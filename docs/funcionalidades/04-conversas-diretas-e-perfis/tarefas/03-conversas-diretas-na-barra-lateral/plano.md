# Plano da F04-T03: Conversas diretas na barra lateral

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:** Dado uma Pessoa com Conversas diretas com Mensagem com ela mesma e com três outras
Pessoas, duas delas com o mesmo nome, e uma Conversa direta sem Mensagem, quando ela pede a lista,
então recebe só as quatro com Mensagem, cada uma com `id`, `is_self` e `counterpart`. A Conversa
consigo mesma vem primeiro, depois as outras pelo nome da outra Pessoa, com o @usuário como
desempate. O documento gerado do contrato é igual ao snapshot gravado.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`, "lista só as Conversas
diretas com Mensagem, na ordem da barra lateral"; `test/openapi.e2e-spec.ts`, o snapshot.

### CA2

**Marca:** teste HTTP

**Cenário:** Dado uma Conversa direta aberta entre duas Pessoas e ainda vazia, quando cada uma pede
a lista, então ela não aparece em nenhuma das duas. Quando uma delas envia a primeira Mensagem,
então ela aparece na lista das duas. Um Aviso no histórico não conta como Mensagem, e um Canal com
Mensagem nunca entra na lista.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`, "a Conversa vazia não
aparece para nenhuma das duas, e a primeira Mensagem a mostra para as duas".

### CA3

**Marca:** teste no Playwright

**Cenário:** Dado Conversas diretas com Mensagem da `person` consigo mesma, com a `otherPerson` e com
a `extraPerson`, quando a `person` abre uma delas, então a seção Conversas diretas mostra as três
na ordem da API, cada uma com o avatar e o nome da outra Pessoa, a própria com "(você)", e a linha
da Conversa aberta destacada (`aria-current="page"`), antes de "Nova conversa".

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/barra-lateral-na-ordem.spec.ts`.

### CA4

**Marca:** teste no Playwright

**Cenário:**
- Dado uma Conversa direta aberta pela busca, sem Mensagem, quando a página carrega, então a linha
  dela aparece destacada na seção; quando a Pessoa vai para o `#geral`, a linha some.
- Quando a Pessoa abre a Conversa direta e envia a primeira Mensagem, então a linha continua depois
  de ela sair da Conversa, porque a página foi revalidada e a linha passou a vir da API.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/sair-sem-escrever-some-da-barra-lateral.spec.ts`
e `escrever-e-a-outra-pessoa-ve.spec.ts`.

A posição da linha acrescentada pela web é provada pelo teste de unidade da ordem (ver "Decisões").

### CA5

**Marca:** teste no Playwright

**Cenário:** a suíte tem os cenários da tarefa, cada um com o arquivo dele, e o plano de testes e2e
da F04 os descreve:
- abrir e sair sem escrever, com a linha sumindo;
- escrever, e a outra Pessoa, ao entrar, ver a Conversa direta na barra lateral e a Mensagem nela;
- a Conversa consigo mesma em primeiro, com "(você)".

**Teste previsto:** Playwright, em `e2e/04-conversas-diretas-e-perfis/`:
- `sair-sem-escrever-some-da-barra-lateral.spec.ts`;
- `escrever-e-a-outra-pessoa-ve.spec.ts`;
- `barra-lateral-na-ordem.spec.ts`, com a Conversa consigo mesma em primeiro.

Os cenários entram na seção 2 de `e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

### CA6

**Marca:** documento

**Cenário:** Quem revisa abre o `docs/lld.md` e encontra:
- em "Interfaces", `GET /v1/direct-conversations`, com o filtro das Conversas com Mensagem e a
  ordem;
- em "Cliente", a linha da barra lateral com a seção Conversas diretas, a linha da Conversa aberta
  e vazia acrescentada pela web e a revalidação depois da primeira Mensagem.

As duas entram `planejadas` neste commit de plano e passam a `existe` no PR da tarefa.

### CA7

**Marca:** documento

**Cenário:** Quem revisa abre `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames, em 1440 × 900 e nos temas claro e escuro, da seção Conversas diretas de
`Conversa / Estrutura / Conversa direta` (linhas com a de Regina destacada) e de
`Conversa / Lista / Início da conversa consigo mesma` (a linha própria destacada, em primeiro, com
"(você)"). Cada um vem com o estado produzido e o resultado. As capturas ficam na pasta só até o de
acordo do usuário.

## Contrato

### GET /v1/direct-conversations · nova

| Item | O que descreve |
| --- | --- |
| Autenticação | Sessão (cookie) |
| Parâmetros | Nenhum. Sem paginação, como `GET /v1/channels` |
| Resposta de sucesso | 200 com `direct_conversations`: lista de `{ id, is_self, counterpart }`. `id` é string (UUID); `is_self`, boolean; `counterpart`, `{ id, name, username }` da outra Pessoa, a própria Pessoa na Conversa consigo mesma, ou `null` na Conversa encerrada (provado na tarefa 05) |
| Erros | 401 `unauthenticated` |

As tabelas não mudam.

## Verificação do contrato

- `GET /v1/direct-conversations`:
  - 200 com só as Conversas diretas com Mensagem, na ordem · CA1;
  - a Conversa vazia de fora para as duas Pessoas, e de dentro depois da primeira Mensagem · CA2;
  - 401 vem do guard global, já provado nos 401 das outras rotas; não precisa de teste próprio.
- A Conversa encerrada, `counterpart: null` e por último, é provada na tarefa 05 (CA2 dela).

## Decisões

- **"Com Mensagem" é com Mensagem de texto.** A lista usa `EXISTS` em `messages` com `kind = 'text'`,
  como as leituras que valem só para a Mensagem (LLD, "Dados"). A Conversa direta não recebe Aviso
  no histórico hoje, mas o filtro deixa a regra certa se um dia receber.
- **Ordem na consulta.** `ORDER BY` com a Conversa consigo mesma primeiro, depois as encerradas por
  último (`name IS NULL`), o nome e o @usuário. A outra Pessoa sai do `direct_key` com `LEFT JOIN`,
  como na leitura da Conversa da tarefa 02, então a encerrada já cai no fim sem código a mais; a
  tarefa 05 só a prova.
- **Uma linha por Conversa direta, sem `participant_count`.** A barra lateral só precisa do id e da
  outra Pessoa, e a forma do item é a do `counterpart` da tarefa 02.
- **A barra lateral lê a lista no layout da casca,** junto da Pessoa e dos Canais, pelo Server
  Component, com o `cache()` do React, como `listChannels`.
- **A linha da Conversa aberta e vazia vem de um contexto do cliente.** A casca ganha um provider
  com a Conversa direta aberta. A página `/conversas/<id>` a registra ao montar e a tira ao
  desmontar, por um componente de cliente. A seção Conversas diretas, agora um componente de
  cliente, acrescenta a Conversa aberta quando o id dela não está na lista da API, e a tira quando a
  Pessoa sai. Nada é gravado: a outra Pessoa não vê rastro (PRD, H2).
- **A posição da linha acrescentada.** A web a insere na posição da ordem da API com uma função pura,
  `compareDirectConversations`: a Conversa consigo mesma primeiro, depois o nome com
  `Intl.Collator("pt-BR")` e o @usuário. A ordem de verdade continua na API; a função só posiciona a
  linha que a API ainda não tem, por alguns segundos.
- **A função da posição tem teste de unidade** (`src/app/utils/direct-conversation-order.test.ts`),
  e a spec ("Decisões de teste") passa a dizer isso (decidido na revisão do plano). Um parâmetro na
  rota para incluir a Conversa aberta contrariaria a spec ("A Conversa aberta e vazia não vem da
  API").
- **Revalidar depois da primeira Mensagem.** A Server Action de envio ganha o parâmetro
  `revalidateSidebar`. O `ChannelConversation` o manda `true` quando a Conversa é a direta aberta e
  ainda fora da lista, pelo mesmo contexto; aí a ação chama `revalidatePath("/", "layout")` depois
  do envio, como a criação de Canal, e a linha passa a vir da API na mesma volta. Nas outras
  Mensagens e nos Canais, nada muda.
- **A Conversa encerrada na web fica com a tarefa 05.** Até lá, a seção pula a linha com
  `counterpart: null`, que a API já devolve no fim.
- **A linha.** O `SidebarRow` da F02, com o `Avatar` de iniciais no lugar do ícone, no tamanho do
  ícone da linha, e "(você)" no tom apagado, como no frame. O destaque é o `aria-current` que o
  `SidebarRow` já dá pelo endereço.

## Arquivos e interfaces

**API do chat**
- `src/conversations/conversations.repository.ts`: `listDirectConversationsOf(personId)`, com a
  outra Pessoa, o filtro e a ordem.
- `src/conversations/conversations.service.ts`: `listDirectConversations(personId)`.
- `src/conversations/conversations.controller.ts`: `GET v1/direct-conversations`.
- `src/conversations/conversations.dto.ts`: `DirectConversationListItemResponse` e
  `DirectConversationListResponse`.
- `openapi.json`: regravado pelo `pnpm openapi`.
- Testes: casos novos em `test/direct-conversations.e2e-spec.ts`.

**Web**
- `src/app/services/chat-api.ts`: `DirectConversationListItem` e `listDirectConversations(token)`,
  com `cache()`.
- `src/app/utils/direct-conversation-order.ts` e o teste de unidade: `compareDirectConversations`.
- `src/app/components/open-direct-conversation-context.tsx`: o provider, o hook da seção e o
  componente que a página usa para registrar a Conversa aberta.
- `src/app/components/direct-conversations-section.tsx`: a seção de cliente, com as linhas e
  "Nova conversa".
- `src/app/components/sidebar.tsx`: recebe `directConversations` e usa a seção nova.
- `src/app/(app)/(shell)/layout.tsx`: lê a lista e envolve a casca no provider.
- `src/app/(app)/(shell)/conversas/[id]/page.tsx`: registra a Conversa aberta.
- `src/app/components/channel-conversation.tsx` e `src/app/actions/send-message.ts`: o
  `revalidateSidebar`.
- `e2e/fixtures.ts`: `directConversationsSection(page)` e `directConversationLink(page, name)`.
- `e2e/04-conversas-diretas-e-perfis/*.spec.ts` dos três cenários e a seção 2 de
  `e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

## Testes existentes que mudam

- `test/openapi.e2e-spec.ts`: o snapshot muda pela rota nova.
- Os testes do Playwright da F04-T02 que localizam "Nova conversa" pela seção continuam valendo: o
  botão fica no fim da seção.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, seção "Interfaces", tabela "API do chat: Conversas": `GET /v1/direct-conversations`,
  `planejada`, com o filtro das Conversas com Mensagem e a ordem.
- `docs/lld.md`, seção "Cliente", tabela "Telas": a linha "Barra lateral (casca)", `planejada`, com a
  seção Conversas diretas, a linha acrescentada pela web e a revalidação depois da primeira
  Mensagem.
- `spec.md` da F04, seção "Decisões de teste": a web só posiciona a Conversa aberta e vazia, com uma
  função pura que tem teste de unidade.
- `tarefa.md` desta tarefa: o Status passa a "em andamento".
