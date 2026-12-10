# Plano da F04-T02: Abrir uma Conversa direta pela busca

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste de integração

**Cenário:** Dado o Banco do chat migrado, quando se grava uma Conversa direta sem `direct_key`, um
Canal com `direct_key` ou uma segunda Conversa direta com o mesmo `direct_key`, então o banco
recusa as três gravações; e uma Conversa direta com `direct_key` e o nome nulo é aceita.

**Teste previsto:** integração, `src/conversations/conversations-schema.int-spec.ts`, "o banco exige
o direct_key só na Conversa direta" e "o banco aceita uma Conversa direta por par".

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado duas Pessoas, quando uma abre a Conversa direta com a outra, então recebe 200 com a Conversa,
  e as duas participam dela.
- Quando a mesma Pessoa, ou a outra, abre de novo, então recebe a mesma Conversa.
- Quando dois pedidos chegam ao mesmo tempo, então os dois recebem a mesma, e o banco tem uma só.
- Quando a Pessoa abre a Conversa consigo mesma, então ela vem com `is_self: true`, a própria Pessoa
  em `counterpart` e uma participação.
- Quando o `person_id` é malformado, então responde 400 `validation_failed`; quando é de uma Pessoa
  que não existe, 404 `not_found`.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`: "abre a Conversa direta
com as duas participações", "abrir de novo, por qualquer uma das duas, devolve a mesma", "dois
pedidos simultâneos devolvem a mesma Conversa", "abre a Conversa consigo mesma" e "recusa o
person_id malformado e o de quem não existe".

### CA3

**Marca:** teste HTTP

**Cenário:**
- Dado uma Conversa direta entre duas Pessoas, quando uma delas a lê, então recebe `type:
  direct_conversation`, `name` nulo, `is_self: false` e a outra Pessoa em `counterpart`.
- Dado um Canal, quando quem participa o lê, então recebe `is_self: false` e `counterpart: null`.
- Quando uma terceira Pessoa lê a Conversa, o histórico ou envia uma Mensagem nela, então recebe o
  mesmo 404 de um id que não existe, e nada é gravado.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`: "lê a Conversa direta com
a outra Pessoa" e "uma terceira Pessoa recebe o 404 da Conversa inexistente"; e
`test/conversations.e2e-spec.ts`, "o Canal vem sem counterpart".

### CA4

**Marca:** teste HTTP

**Cenário:** Dado uma Pessoa que não participa de nenhum Canal privado com quem busca, quando a
busca é feita sem `conversation_id`, então ela é achada, a própria Pessoa que busca também, com a
comparação, o limite e a ordem da F03, e cada uma com `is_participant: null`. Com
`conversation_id`, os testes da F03 continuam passando sem mudança. O documento gerado do contrato
é igual ao snapshot gravado.

**Teste previsto:** e2e da API, `test/people.e2e-spec.ts`, "sem a Conversa, busca no Workspace todo"
e "sem a Conversa, respeita o limite e a ordem"; `test/openapi.e2e-spec.ts`, o snapshot.

### CA5

**Marca:** teste no Playwright

**Cenário:** Dado uma Pessoa com Sessão, quando ela abre "Nova conversa" pelo botão da seção
Conversas diretas, então vê só "Busque por nome ou @usuário"; quando digita, vê os resultados com o
avatar, o nome e o @usuário, e "(você)" em si mesma; quando escolhe uma Pessoa, então vai para
`/conversas/<id>` com o foco no campo de Mensagem. Os estados Ninguém encontrado e Falha ao abrir
aparecem como nos frames.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/`: `abrir-pela-busca.spec.ts`,
`nova-conversa-ninguem-encontrado.spec.ts` e `nova-conversa-falha-ao-abrir.spec.ts`.

### CA6

**Marca:** teste no Playwright

**Cenário:**
- Dado uma Conversa direta aberta, quando a página carrega, então mostra o cabeçalho com o avatar,
  o nome e o @usuário da outra Pessoa, o começo da Conversa direta e as Mensagens enviadas.
- Na Conversa consigo mesma, o cabeçalho tem "(você)", e o começo tem o texto dela.
- Dado o id de uma Conversa direta em `/canais/<id>`, ou o de um Canal em `/conversas/<id>`, quando
  a página abre, então vai para o endereço certo.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/`: `abrir-pela-busca.spec.ts`
(com o envio de uma Mensagem), `conversa-consigo-mesma.spec.ts` e
`endereco-do-tipo-errado-redireciona.spec.ts`.

### CA7

**Marca:** teste no Playwright

**Cenário:** a suíte tem os cenários da tarefa, cada um com o arquivo dele, e o plano de testes e2e
da F04 os descreve:
- abrir pela busca;
- abrir pelo teclado, com o botão da seção, o combobox e o Enter;
- abrir de novo e cair na mesma Conversa;
- a Conversa consigo mesma;
- a terceira Pessoa vendo a Conversa não encontrada;
- o endereço do tipo errado redirecionando;
- Ninguém encontrado;
- a falha ao abrir, com a Server Action bloqueada pelo `page.route`;
- o axe na Conversa direta e no diálogo com resultados.

**Teste previsto:** Playwright, em `e2e/04-conversas-diretas-e-perfis/`, nos arquivos acima e em:
- `abrir-pelo-teclado.spec.ts`;
- `abrir-de-novo-cai-na-mesma.spec.ts`;
- `terceira-pessoa-ve-nao-encontrada.spec.ts`;
- `acessibilidade-conversa-direta.spec.ts`;
- `acessibilidade-dialogo-nova-conversa.spec.ts`.

A fixture `directConversation` entra no `e2e/fixtures.ts`, e o plano de testes vai para
`e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

### CA8

**Marca:** documento

**Cenário:** Quem revisa abre o `docs/lld.md` e encontra:
- em "Segurança", a conferência de participação valendo também para a Conversa direta, sem a
  pendência;
- em "Dados", o tipo `direct_conversation`, o `direct_key` e as regras de participação da Conversa
  direta;
- em "Interfaces", `POST /v1/direct-conversations` e as alterações de `GET /v1/conversations/:id` e
  `GET /v1/people`;
- em "Cliente", a tela `/conversas/<id>` e o diálogo "Nova conversa", no lugar de "Busca de
  pessoas";
- em "Questões em aberto", a pendência da conferência removida.

As linhas planejadas passam a `existe` no PR da tarefa.

### CA9

**Marca:** documento

**Cenário:** Quem revisa abre `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames, em 1440 × 900 e nos temas claro e escuro, de:
- `Diálogos / Nova conversa / Antes de digitar`, `Resultados`, `Ninguém encontrado`, `Abrindo` e
  `Falha ao abrir`;
- o cabeçalho de `Conversa / Estrutura / Conversa direta`;
- `Conversa / Lista / Início da conversa direta` e `Início da conversa consigo mesma`.

Cada um vem com o estado produzido e o resultado. As capturas ficam na pasta só até o de acordo do
usuário.

## Contrato

### conversations · chat · alterada

- `type`: o enum `conversations_type_enum` ganha `direct_conversation`.
- `direct_key` · nova: `text`, aceita nulo, sem padrão. Os dois ids de Pessoa da Conversa direta, em
  ordem e separados por `:`; na Conversa consigo mesma, o mesmo id duas vezes. Sem chave
  estrangeira, para sobreviver à Pessoa apagada (spec, "Par da Conversa direta").
- Índice único parcial `conversations_direct_key_key` em `direct_key`, `WHERE direct_key IS NOT
  NULL`.
- `CHECK conversations_direct_key_by_type`: `((type)::text = 'direct_conversation') = (direct_key
  IS NOT NULL)`. Ele é escrito à mão na migração, e a entidade o declara com o texto que o Postgres
  guarda, como o `conversations_name_by_type`.
- O `CHECK conversations_name_by_type` não muda: a Conversa direta já cai no nome nulo.

### POST /v1/direct-conversations · nova

| Item | O que descreve |
| --- | --- |
| Autenticação | Sessão (cookie) |
| Corpo da requisição | `person_id`, string, obrigatório, UUID |
| Resposta de sucesso | 200, com a Conversa direta na forma de `GET /v1/conversations/:id`, a que já existia ou a criada agora |
| Erros | 400 `validation_failed` (o `person_id` ausente ou malformado) e `malformed_body`; 401 `unauthenticated`; 404 `not_found` (a Pessoa não existe); 413 `payload_too_large` |

### GET /v1/conversations/:id · alterada

Na resposta, antes e depois:
- `type`: antes `public_channel` ou `private_channel`; depois, também `direct_conversation`.
- `is_self` · novo: boolean, obrigatório; `true` só na Conversa direta consigo mesma.
- `counterpart` · novo: `{ id, name, username }` ou `null`. Na Conversa direta, a outra Pessoa, ou
  a própria Pessoa na Conversa consigo mesma; nos Canais, `null`. O `null` da Conversa encerrada é
  provado na tarefa 05.
- `name` e `description`: nulos na Conversa direta. `created_by` é quem abriu a Conversa direta, e
  `participant_count` é 2, ou 1 na Conversa consigo mesma.

### GET /v1/people · alterada

- `conversation_id`: antes obrigatório; depois opcional. Sem ele, a busca vale no Workspace todo,
  sem conferência de Conversa. Presente e vazio, responde 400 `validation_failed`, como antes.
- `is_participant`: antes boolean; depois boolean ou `null`. É `null` sem `conversation_id`.
- Erros: os mesmos. O 404 `not_found` e o 422 `conversation_not_private` só podem vir com
  `conversation_id`.

## Verificação do contrato

- `conversations`: o `CHECK` do `direct_key` e o índice único parcial · CA1.
- `POST /v1/direct-conversations`:
  - 200 com a Conversa nova, a mesma ao abrir de novo e sob concorrência · CA2;
  - 400 `validation_failed` e 404 `not_found` · CA2;
  - 400 `malformed_body`, 401 e 413 vêm do filtro e do guard globais, que valem para todas as rotas
    e já são provados no `problem-details.filter.int-spec.ts` e nos 401 das outras rotas; não
    precisam de teste próprio desta.
- `GET /v1/conversations/:id`:
  - `type`, `is_self` e `counterpart` na Conversa direta e nos Canais · CA3;
  - o 404 para a terceira Pessoa · CA3.
- `GET /v1/people` sem `conversation_id`, com `is_participant: null` · CA4.

## Decisões

- **O `CHECK` compara o tipo como texto.** O Postgres recusa usar um valor novo de enum na mesma
  transação do `ALTER TYPE ... ADD VALUE`, e as migrações rodam numa transação. O `(type)::text` é
  também a forma do `CHECK` do nome.
- **Quem abre confere a Pessoa com um lock.** Na transação de abrir, a Pessoa escolhida é lida com
  `FOR KEY SHARE`. Assim, ela não é apagada entre a conferência e a gravação das participações, o
  que daria um 500 pela chave estrangeira.
- **Encontrar ou criar.** O `INSERT` da Conversa usa `ON CONFLICT DO NOTHING` no índice do
  `direct_key` e, sem linha devolvida, lê a que já existe. O pedido que perde a corrida espera o
  commit do outro no índice único, e a leitura seguinte já a vê. As participações são gravadas com
  `ON CONFLICT DO NOTHING` nos dois casos, como no Convite.
- **Sempre 200.** A rota devolve 200 tanto ao criar quanto ao achar, como a spec manda. Quem chama
  não precisa saber qual foi o caso.
- **Módulo dono.** A rota fica no `ConversationsController`, e a regra no `ConversationsService`. O
  `PeopleModule` já importa o `ConversationsModule`, então a conferência da Pessoa é uma consulta do
  repository de Conversas à tabela `people`, como o `listParticipants` já faz.
- **A outra Pessoa sai do `direct_key`.** A leitura da Conversa junta a Pessoa do id do par que não
  é o de quem pede (ou o mesmo, consigo mesma) com `LEFT JOIN`. Por isso a Pessoa apagada dá
  `counterpart: null` sem código a mais, e a tarefa 05 só o prova.
- **`is_self` e `counterpart` em toda Conversa.** Os dois campos vêm sempre, com `false` e `null`
  nos Canais, para a web ler uma forma só e distinguir pelo `type`.
- **A busca sem Conversa.** Na consulta, `is_participant` vira `NULL` quando o `conversation_id` é
  nulo, e o service pula o `assertCanInvite`. A Server Action da F03 passa a aceitar a Conversa
  opcional.
- **Abrir pela Server Action.** A ação `openDirectConversation` chama a rota e redireciona para
  `/conversas/<id>`. Na falha, ela devolve `{ status: "failed" }`, e o diálogo mostra o estado
  Falha ao abrir. A tarefa 04 reaproveita a ação.
- **O `voltar` do 401 vem de quem chama.** A busca e a abertura recebem o caminho da página atual
  (`usePathname`), porque o diálogo não pertence a uma Conversa. O caminho passa pela resolução de
  "Sessão no cliente", que só segue caminhos do produto. O envio de Mensagem passa a receber o
  caminho da Conversa no lugar de montar o do Canal.
- **Fechar e levar o foco.** O diálogo fica em "Abrindo" até o endereço mudar para a Conversa
  escolhida. Aí ele fecha e leva o foco ao campo de Mensagem (`MESSAGE_COMPOSER_ID`), em vez de
  devolvê-lo ao botão da seção.
- **Uma escolha só.** "Nova conversa" é um combobox próprio, com o mesmo teclado do Convite, sem as
  fichas. A espera de 250 ms e o descarte da resposta que ficou para trás são os do Convite.
- **O redirecionamento do tipo errado.** As duas páginas leem a Conversa e, quando o `type` é do
  outro tipo, chamam `redirect` para o endereço certo. O estado "Conversa não encontrada" sai da
  página do Canal para um componente que as duas usam.
- **A Conversa da web.** O `ChannelConversation` passa a servir os dois tipos: recebe o texto do
  campo de Mensagem e o caminho do `voltar` no lugar do nome do Canal.
- **A barra lateral desta tarefa.** A seção Conversas diretas entra abaixo de Canais só com o botão
  "Nova conversa" (`Mode=new-dm`). As linhas são da tarefa 03.
- **O texto do campo de Mensagem.** O frame mostra "Mensagem para Regina" e "Mensagem para você".
  A web usa a primeira palavra do nome da outra Pessoa, e "você" na Conversa consigo mesma, como no
  frame (decidido na revisão do plano, no lugar do nome inteiro).
- **Limpeza dos testes da web.** Ao apagar as Pessoas da fixture, o teardown apaga também as
  Conversas diretas cujo `direct_key` tem o id delas. A Pessoa apagada só remove as participações,
  e uma Conversa aberta pela tela ficaria no banco.

## Arquivos e interfaces

**API do chat**
- `migrations/<timestamp>-AddDirectConversations.ts`: o valor do enum, a coluna, o índice e o
  `CHECK`; o `down` apaga as Conversas diretas e refaz o enum, como o `AddPrivateChannelType`.
- `src/conversations/conversation.entity.ts`:
  - `CONVERSATION_TYPES` com `direct_conversation`;
  - a coluna `directKey`;
  - o `@Index` e o `@Check` novos;
  - a função pura `directKeyOf(a, b)`.
- `src/conversations/conversations.repository.ts`:
  - `lockPerson(id)`;
  - `insertDirectConversation(conversation)`, que devolve `boolean`;
  - `findIdByDirectKey(key)`;
  - `findCounterpart(directKey, personId)`;
  - `findParticipatedById`, que passa a trazer o `direct_key`.
- `src/conversations/conversations.service.ts`:
  - `openDirectConversation(personId, otherId)`, com `@Transactional()`;
  - `getConversation`, que passa a devolver também a outra Pessoa.
- `src/conversations/conversations.controller.ts`: `POST v1/direct-conversations`.
- `src/conversations/conversations.dto.ts`:
  - `OpenDirectConversationDto`;
  - `ConversationResponse` com `is_self` e `counterpart`;
  - `ConversationCounterpartResponse`.
- `src/people/people.dto.ts`, `people.controller.ts`, `people.service.ts` e `people.repository.ts`:
  o `conversation_id` opcional e o `is_participant` nulo.
- `openapi.json`: regravado pelo `pnpm openapi`.
- Testes:
  - `src/conversations/conversations-schema.int-spec.ts`;
  - `test/direct-conversations.e2e-spec.ts`;
  - casos novos em `test/conversations.e2e-spec.ts` e `test/people.e2e-spec.ts`;
  - `test/support/conversation-rows.ts`, com `insertDirectConversation`.

**Web**
- `src/app/services/chat-api.ts`:
  - `Conversation` com o tipo `direct_conversation`, `is_self` e `counterpart`;
  - `openDirectConversation(token, personId)`;
  - `searchPeople(token, term, conversationId?)`.
- `src/app/actions/open-direct-conversation.ts`: nova.
- `src/app/actions/search-people.ts`: a Conversa opcional e o `voltar` vindo de quem chama.
- `src/app/actions/send-message.ts`: o `voltar` vindo de quem chama.
- `src/app/utils/conversation-path.ts`: `directConversationPath(id)` e `conversationPath(conversation)`.
- `src/app/(app)/(shell)/conversas/[id]/page.tsx` e `loading.tsx`: novos.
- `src/app/(app)/(shell)/canais/[id]/page.tsx`: o redirecionamento e o estado não encontrado em
  componente.
- Componentes:
  - novos: `conversation-not-found.tsx`, `direct-conversation-header.tsx`,
    `direct-conversation-intro.tsx` e `new-conversation-dialog.tsx`;
  - mudam: `sidebar.tsx`, com a seção Conversas diretas, e `channel-conversation.tsx` e
    `message-composer.tsx`, com o texto do campo e o `voltar` por prop.
- `e2e/fixtures.ts`: `directConversation` e a limpeza das Conversas diretas das Pessoas da fixture.
- `e2e/04-conversas-diretas-e-perfis/*.spec.ts` e `e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

## Testes existentes que mudam

- `test/people.e2e-spec.ts`, "sem conversation_id responde 400": passa a mandar o
  `conversation_id` vazio, que continua 400. Sem ele, a busca agora responde 200 (CA4).
- `test/openapi.e2e-spec.ts`: o snapshot muda pelas rotas novas e alteradas.
- `test/conversations.e2e-spec.ts`: os dois casos que comparam o corpo inteiro de `GET
  /v1/conversations/:id` ganham `is_self: false` e `counterpart: null`.
- Os testes do Playwright da F03 que chamam a busca não mudam: o diálogo de Convite continua
  passando a Conversa.

## Mudança de dados

Nenhuma. Não há Conversa direta para migrar, e a coluna nova é nula nos Canais.

## Documentos atualizados

- `docs/lld.md`, seção "Segurança": a conferência de participação vale também para a Conversa
  direta, e a pendência sai.
- `docs/lld.md`, seção "Dados":
  - a linha de Conversas ganha o tipo `direct_conversation` e o `direct_key`, `planejados`;
  - as regras de Conversas ganham as da Conversa direta: participação das duas Pessoas, ou de uma
    na Conversa consigo mesma; o par único; e o `direct_key` sem chave estrangeira.
- `docs/lld.md`, seção "Interfaces":
  - `POST /v1/direct-conversations`, `planejada`;
  - `GET /v1/conversations/:id` e `GET /v1/people`, com a alteração `planejada`.
- `docs/lld.md`, seção "Cliente": a tela `/conversas/<id>` e o diálogo "Nova conversa", `planejados`,
  no lugar de "Busca de pessoas".
- `docs/lld.md`, seção "Questões em aberto": sai "Lugar da conferência de participação na Conversa
  direta (F04)".
- `tarefa.md` desta tarefa: o Status passa a "em andamento".
