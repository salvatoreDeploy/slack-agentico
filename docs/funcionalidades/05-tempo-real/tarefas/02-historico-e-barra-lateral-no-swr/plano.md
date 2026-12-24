# Plano da F05-T02: Histórico e barra lateral no SWR

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** revisão humana

**Cenário:** Quem revisa abre o diff da web e encontra:
- o `swr` nas dependências do `package.json`;
- o provedor do SWR na casca, com as opções da decisão "Sem leitura a mais";
- as três chaves, montadas por um só módulo: a lista de Canais, a lista de Conversas diretas e as
  páginas do Histórico de cada Conversa;
- as três Server Actions de leitura: a página do Histórico com o `before` opcional, a lista de
  Canais e a lista de Conversas diretas;
- o Histórico lido pelo `useSWRInfinite`, com uma página só e sem nada que peça a página seguinte.

### CA2

**Marca:** teste no Playwright

**Cenário:** Dado uma Pessoa com Sessão num Canal com Mensagens, quando ela abre o Canal pelo
endereço e a página termina de carregar, então as Mensagens do Histórico e as linhas da barra
lateral aparecem e nenhuma Server Action de leitura é chamada. O teste reconhece a chamada pelo
cabeçalho `Next-Action` do POST.

**Teste previsto:** Playwright, `e2e/05-tempo-real/abre-a-conversa-sem-leitura-a-mais.spec.ts`,
"abre a conversa sem leitura a mais".

### CA3

**Marca:** teste de unidade

**Cenário:** Dado as páginas do Histórico e as Mensagens desta aba ainda não confirmadas, quando a
função as junta, então:
- o mesmo item, em duas páginas ou numa página e nos pendentes, aparece uma vez só. A identidade é
  o autor com o `client_message_id` na Mensagem e o id no Aviso no histórico;
- os itens confirmados ficam em ordem de id, mesmo que as páginas venham fora de ordem;
- as Mensagens `sending` e `failed` ficam no fim, na ordem de envio, e a `failed` que volta a
  `sending` não muda de lugar;
- a Mensagem confirmada pela nova tentativa com um id anterior aos últimos itens fica no lugar
  desse id, e não no fim (história 15).

**Teste previsto:** unidade (Vitest), `src/app/utils/history-merge.test.ts`, com um caso para cada
item do cenário.

### CA4

**Marca:** teste no Playwright

**Cenário:** Dado a web com o SWR, quando rodam as suítes do Playwright das F01 a F04 e a suíte de
unidade da web, então todas passam sem mudança nos cenários. A prova inclui o envio otimista, a
falha, o "Tentar de novo", o Aviso e a contagem depois do Convite, o Canal criado na barra lateral,
a linha da Conversa direta aberta e vazia e a primeira Mensagem dela.

**Teste previsto:** Playwright, `e2e/01-entrar-e-sair/` a `e2e/04-conversas-diretas-e-perfis/`,
como estão, e `pnpm test`.

### CA5

**Marca:** documento

**Cenário:** Quem revisa abre o `docs/lld.md` e encontra:
- em "Cliente", "Leituras e tempo real", o SWR como o que existe: as três chaves, os dados
  iniciais vindos dos Server Components e as leituras do cliente por Server Action;
- os eventos, a revalidação da primeira conexão e o "perdido" da reconexão ainda marcados como
  planejados;
- a atualização feita pela skill `lld`, no modo atualizar.

## Contrato

O contrato não muda. A página do Histórico chama a rota `GET /v1/conversations/:id/messages`, que
já aceita o `before` (LLD, "Interfaces"). As listas chamam `GET /v1/channels` e
`GET /v1/direct-conversations`, como estão.

## Verificação do contrato

Nenhuma: a tarefa não cria rota, evento nem tabela.

## Decisões

- **Chaves.** As chaves são tuplas, montadas num só módulo, para as tarefas seguintes aplicarem
  eventos ao cache pela mesma chave:
  - `["channels"]`;
  - `["direct-conversations"]`;
  - `["history", <id da Conversa>, <before ou null>]`, uma por página.

  O `getKey` do `useSWRInfinite` devolve `null` depois de uma página com `has_more: false`.
- **Dados iniciais.** A página e o layout continuam lendo a primeira página e as listas pelos
  Server Components e as passam aos componentes de cliente.
  - Cada leitura nova do servidor substitui no cache a primeira página ou a lista: abrir a Conversa
    de novo, o `revalidatePath` depois do Convite, a criação de um Canal e a primeira Mensagem da
    Conversa direta.
  - As outras páginas do Histórico e as Mensagens pendentes ficam como estão.
  - É o que mantém como hoje o Aviso e a contagem depois do Convite, o Canal criado e a linha da
    Conversa direta (CA4). Um `fallbackData` sozinho ficaria com o cache antigo ao voltar a uma
    Conversa.
- **Sem leitura a mais.** O provedor do SWR desliga a revalidação ao montar, no foco e na volta da
  rede, e a da primeira página do `useSWRInfinite`. Assim:
  - abrir a página não chama Server Action (CA2);
  - nada muda de comportamento antes da F05-T03;
  - a revalidação depois de uma queda é da F05-T06 (spec, "Reconexão").
- **Pendentes no componente.** As Mensagens `sending` e `failed` são desta aba e não vieram do
  servidor, então ficam num estado do componente da Conversa, como hoje.
  - A Mensagem confirmada pelo envio, ou pela nova tentativa, sai dos pendentes e entra na página
    mais recente do cache.
  - A função de junção a põe no lugar do id dela.
- **Função de junção.** `mergeHistory(pages, pending)` é pura:
  - recebe as páginas do cache e os pendentes;
  - devolve os itens da tela, cada um com o estado do envio;
  - leva para ela a identidade do item (`itemKey`), que hoje está no componente.

  O componente da Conversa só a chama, e deixa de juntar a página do servidor com o estado local
  ("Estado do cliente" da spec da F02).
- **Leituras por Server Action.** As três seguem o `getProfile`:
  - num 401, apagam o cookie e mandam para Entrar com o `voltar` de quem chama;
  - no `not_found` da página do Histórico, devolvem o resultado;
  - na falha de rede ou no 5xx, lançam um erro, para o SWR guardá-lo, porque o aviso de falha no
    topo é da F05-T08.

  Nesta tarefa, nada as chama na tela. Elas ficam prontas para as tarefas seguintes e para o
  fetcher.
- **Barra lateral.** A seção Canais e a seção Conversas diretas passam a ler do cache. A linha da
  Conversa direta aberta e vazia continua pelo contexto da F04. Os `listedIds` desse contexto
  continuam vindo do layout, e a mudança fica com a F05-T05.
- **Plano de testes e2e da F05.** O CA2 abre o `e2e/plans/05-tempo-real.plan.md` e a pasta
  `e2e/05-tempo-real/`, que as tarefas seguintes ampliam (`apps/web/AGENTS.md`, "Testes de ponta a
  ponta").

## Arquivos e interfaces

- `apps/web/package.json` e o lockfile: a dependência `swr`, na versão 2 atual.
- `apps/web/src/app/components/swr-provider.tsx` (novo): o `SWRConfig` com as opções da decisão
  "Sem leitura a mais", na casca.
- `apps/web/src/app/utils/swr-keys.ts` (novo): `channelsKey`, `directConversationsKey` e
  `historyPageKey(conversationId, before)`.
- `apps/web/src/app/actions/list-history-page.ts` (novo):
  `listHistoryPage(conversationId, before, returnPath)`, com o resultado da página ou o
  `not_found`.
- `apps/web/src/app/actions/list-sidebar.ts` (novo): `listChannelsForSidebar(returnPath)` e
  `listDirectConversationsForSidebar(returnPath)`.
- `apps/web/src/app/services/chat-api.ts`: `listMessages(token, id, before?)`, com o `before`
  opcional na consulta.
- `apps/web/src/app/utils/history-merge.ts` (novo): `itemKey` e `mergeHistory`, com o tipo
  `ListedItem`.
- `apps/web/src/app/utils/history-merge.test.ts` (novo): o CA3.
- `apps/web/src/app/components/channel-conversation.tsx`: o Histórico pelo `useSWRInfinite`, os
  pendentes no estado do componente e a lista pela `mergeHistory`. A interface fica igual:
  `initialMessages` passa a ser a primeira página, com o `hasMore`.
- `apps/web/src/app/(app)/(shell)/canais/[id]/page.tsx` e
  `apps/web/src/app/(app)/(shell)/conversas/[id]/page.tsx`: passam o `hasMore` da primeira página.
- `apps/web/src/app/(app)/(shell)/layout.tsx`: o `SwrProvider` em volta da casca.
- `apps/web/src/app/components/sidebar.tsx` e `direct-conversations-section.tsx`: as listas pelo
  `useSWR`, com a lista do layout como dado inicial. A seção Canais vira um componente de cliente.
- `apps/web/e2e/plans/05-tempo-real.plan.md` (novo) e
  `apps/web/e2e/05-tempo-real/abre-a-conversa-sem-leitura-a-mais.spec.ts` (novo): o CA2.

## Testes existentes que mudam

Nenhum. O CA4 é que eles passem como estão.

## Mudança de dados

Nenhuma.

## Documentos atualizados

Nenhum no commit de plano. O LLD muda na implementação, pelo CA5, quando o SWR passa a existir.
