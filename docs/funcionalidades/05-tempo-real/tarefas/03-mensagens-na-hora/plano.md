# Plano da F05-T03: Mensagens na hora

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste de unidade

**Cenário:** Dado dois identificadores `<ms>-<seq>`, quando a função do `chat-events` os compara,
então:
- o de milissegundo menor vem antes;
- no mesmo milissegundo, o de contador menor vem antes, também quando o contador tem mais dígitos
  (`5-9` antes de `5-10`);
- dois iguais empatam.

Quem revisa encontra também o `packages/chat-events/` com o envelope `{ id, type, data }` e os tipos
dos seis eventos da tabela "Eventos" da spec, e a dependência `file:../../packages/chat-events` no
`package.json` da web e da API do chat.

**Teste previsto:** unidade (Vitest) na API do chat, `src/events/event-id.spec.ts`, "compara os
identificadores pela ordem de geração". O teste importa a função do pacote.

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado uma Pessoa com Sessão válida, quando um cliente Socket.IO conecta com o cookie dela e a
  origem da `WEB_ORIGIN`, então a conexão é aceita.
- Dado um cliente sem cookie, com a Sessão revogada (apagada no banco), com a Sessão vencida
  (envelhecida no banco) ou com a origem errada, quando ele conecta, então a conexão é recusada com
  o erro `unauthenticated`, igual nos quatro casos.

A entrada na sala `person:<id>` é provada pelo CA4, que recebe por ela. A sala `session:<id>` é
conferida por quem revisa no gateway, e o efeito dela é da F05-T04, que encerra a Sessão por essa
sala.

**Teste previsto:** e2e da API, `test/realtime-handshake.e2e-spec.ts`, com "aceita a conexão com
a Sessão do cookie" e "recusa com unauthenticated sem cookie, com a Sessão revogada, vencida e com
a origem errada", este último como `it.each`.

### CA3

**Marca:** teste de unidade

**Cenário:** Dado o gerador de identificadores, quando ele gera vários no mesmo milissegundo,
então o contador sobe e os identificadores ficam em ordem. Quando o relógio volta, ele continua no
último milissegundo, com o contador seguinte, e nunca gera um menor que o último. A emissão única
para as salas de todos os destinatários e a leitura dos ids dos Participantes são provadas pelo
CA4, que recebe o evento uma vez em cada conexão.

**Teste previsto:** unidade (Vitest), `src/events/event-id.spec.ts`, com "sobe o contador no
mesmo milissegundo" e "não volta quando o relógio volta". O relógio é injetado no gerador.

### CA4

**Marca:** teste HTTP

**Cenário:** Dado as conexões das Pessoas de um Canal, quando uma delas envia uma Mensagem pela
rota, então:
- `history.item_added` chega a cada Participante, inclusive à outra conexão de quem enviou, uma
  vez em cada conexão, com o `conversation_id` e o `item` na forma da resposta REST;
- a repetição do mesmo `client_message_id` não entrega de novo. O teste envia depois outra
  Mensagem e confere que o evento seguinte é o dela, sem precisar esperar um tempo;
- no Canal privado e na Conversa direta, a conexão de quem não participa não recebe a Mensagem. O
  teste envia depois uma Mensagem num Canal público de que ela participa e confere que o primeiro
  evento dela é o dessa Mensagem.

**Teste previsto:** e2e da API, `test/realtime-messages.e2e-spec.ts`, com:
- "entrega a Mensagem aos Participantes, também na outra conexão de quem enviou";
- "não entrega de novo na repetição do client_message_id";
- "não entrega a quem não participa do Canal privado";
- "não entrega a quem não participa da Conversa direta".

### CA5

**Marca:** teste no Playwright

**Cenário:** Provado pelos cenários do CA7:
- a Mensagem de outra Pessoa entra no Histórico aberto sem nenhuma Server Action durante a
  chegada;
- na aba que enviou, a Mensagem aparece uma vez só, sem "Enviando", também quando o evento chega
  antes da resposta do envio.

Quem revisa encontra o `RealtimeProvider` na casca, com o endereço da `CHAT_API_PUBLIC_URL` vindo
do layout.

**Teste previsto:** os do CA7.

### CA6

**Marca:** revisão humana

**Cenário:** Quem revisa encontra:
- o `createTestApp()` escutando numa porta temporária em `127.0.0.1` e devolvendo o endereço;
- o atalho `connectSocket` em `test/support/`, que conecta um cliente Socket.IO com o cookie de uma
  Sessão e a origem da `WEB_ORIGIN` e espera a conexão. Os testes do CA2 e do CA4 usam o atalho;
- o atalho que espera o próximo evento de um cliente, com um prazo que falha sozinho;
- a rule de testes da API aceitando o cliente Socket.IO na ponta a ponta, como Act ou como
  observação do efeito.

### CA7

**Marca:** teste no Playwright

**Cenário:**
- **Outra Pessoa:** Dado duas Pessoas com o mesmo Canal aberto, cada uma num contexto de
  navegador, quando uma envia uma Mensagem, então ela aparece na tela da outra sem recarregar.
- **Outra aba:** Dado uma Pessoa com o mesmo Canal aberto em duas páginas do mesmo contexto, quando
  ela envia numa delas, então a Mensagem aparece uma vez só na outra, sem "Enviando".
- **Fora do Canal privado:** Dado uma terceira Pessoa, fora do Canal privado e com a casca aberta,
  quando uma Participante envia uma Mensagem nele, então nenhum quadro do WebSocket dela traz o
  texto da Mensagem. Quem envia e a outra Participante a veem.

**Teste previsto:** Playwright, em `e2e/05-tempo-real/`, um arquivo por cenário:
`mensagem-de-outra-pessoa-sem-recarregar.spec.ts`, `propria-mensagem-uma-vez-na-outra-aba.spec.ts`
e `fora-do-canal-privado-nao-recebe.spec.ts`. Os cenários entram no
`e2e/plans/05-tempo-real.plan.md`.

### CA8

**Marca:** documento

**Cenário:** Quem revisa encontra:
- a `WEB_ORIGIN` no schema `zod` da API do chat, obrigatória e com formato de URL, com o caso
  novo no `env.schema.spec.ts`;
- a `CHAT_API_PUBLIC_URL` no schema da web;
- as duas no `.env.example` de cada projeto e no `compose.yaml`;
- no `docs/lld.md`, atualizado pela skill `lld`, os módulos `events` e `realtime`, o
  `chat-events` e as duas variáveis como `existe`. O `REDIS_URL` continua planejado, para a
  F05-T06.

## Contrato

### Conexão do WebSocket · nova

| Item | O que descreve |
| --- | --- |
| Caminho | O padrão do Socket.IO (`/socket.io/`), no mesmo servidor e na mesma porta da API do chat |
| Autenticação | O cookie `session` dos cabeçalhos do handshake, conferido pelo `SessionsService.authenticate`, que renova a Sessão no prazo de renovação. A origem tem de ser igual à `WEB_ORIGIN` |
| CORS | A origem da `WEB_ORIGIN`, com credenciais, para o navegador mandar o cookie de `localhost:3000` para `localhost:3001` |
| Salas | `person:<id da Pessoa>` e `session:<id da Sessão>` |
| Erros | A conexão recusada chega ao cliente como `connect_error` com a mensagem `unauthenticated`: sem cookie, com a Sessão desconhecida ou vencida, ou com a origem errada, sem distinguir os casos |

### history.item_added · servidor → cliente · novo

| Item | O que descreve |
| --- | --- |
| Quem recebe | As salas `person:<id>` dos Participantes da Conversa, numa emissão só |
| Autenticação | A da conexão |
| Carga | No nome `event`: `{ id, type: "history.item_added", data: { conversation_id, item } }`. O `id` é `<ms>-<seq>`. O `item` é a Mensagem na forma de `GET /v1/conversations/:id/messages`, pela mesma função de resposta |
| Confirmação | Nenhuma |
| Erros | Nenhum |

Nesta tarefa, só o envio da Mensagem emite o `history.item_added`. O Aviso no histórico do Convite
emite com a F05-T05. Os outros cinco eventos da spec entram no `chat-events` só como tipos, e cada
tarefa dona emite o seu. As rotas REST e o snapshot OpenAPI não mudam.

## Verificação do contrato

- Conexão aceita com a Sessão do cookie e a origem certa: CA2.
- Conexão recusada com `unauthenticated` nos quatro casos: CA2.
- Sala `person:<id>`: CA4. Sala `session:<id>`: revisão no CA2, e o efeito na F05-T04.
- CORS com credenciais a partir da origem da web: CA7, pelo navegador.
- `history.item_added` aos Participantes, uma vez por conexão: CA4.
- Sem evento na repetição e para quem não participa: CA4 e CA7.
- Forma do `item` igual à da resposta REST: CA4.

## Decisões

- **Emissão no service do envio.** O `MessagesService` publica depois da gravação, só com
  `created: true`, pelo `EventsService`:
  - os destinatários vêm da leitura nova do `conversations`, os ids dos Participantes da Conversa;
  - o `item` sai do `historyItemResponse` da resposta REST.

  A gravação da Mensagem não abre transação, então "depois do commit" é depois do `insert`
  ([ADR 0027](../../../../adr/0027-evento-publicado-depois-do-commit.md)).
- **`events` sem Redis nesta tarefa.** O `EventsService` gera o identificador e emite pelo
  servidor do Socket.IO, que o gateway lhe entrega na inicialização. Sem servidor, como no
  comando de contas, a publicação não faz nada. A gravação no Redis e a leitura da reconexão
  entram na F05-T06.
- **Identificador.** O gerador guarda o último milissegundo e o contador. Um relógio igual ou
  menor que o último continua no último milissegundo, com o contador seguinte. O relógio é
  injetado, para o teste de unidade.
- **Handshake por middleware do Socket.IO.** O gateway registra um middleware no `afterInit`. Ele
  confere a origem, lê o cookie e chama o `authenticate`. Se der certo, guarda a Pessoa e a Sessão
  no `socket.data`. Senão, devolve o erro `unauthenticated`. A entrada nas salas é feita no
  `handleConnection`.
- **CORS pelo adaptador.** Um `IoAdapter` próprio passa o CORS da `WEB_ORIGIN` ao servidor do
  Socket.IO. Ele é aplicado no `configureApp`, para os testes rodarem a mesma aplicação.
- **Web: o evento no cache.**
  - O `RealtimeProvider`, dentro do `SwrProvider`, conecta com `withCredentials`.
  - No `history.item_added`, ele chama o `mutate` do cache da casca na chave
    `historyCacheKey(conversation_id)`, com o `withConfirmed`, sem revalidar.
  - O `withConfirmed` passa a ignorar o item que a página já tem, pela identidade. Assim, o evento
    e a resposta do envio não repetem a Mensagem no cache.
  - Uma Conversa que não está no cache fica como está.
- **Fora desta tarefa:**
  - o `session.ended`, o `unauthenticated` na web e o redirecionamento a Entrar (F05-T04);
  - a Conversa na barra lateral, o Convite e a primeira Mensagem da Conversa direta (F05-T05);
  - o Redis, o `sync`, o `last_event_id` e a revalidação da primeira conexão (F05-T06);
  - os eventos do cliente do Aviso de digitando (F05-T07).

  Os tipos do `sync` e dos eventos do cliente entram no `chat-events` com essas tarefas.
- **Testes da API sem espera fixa.** A ausência de um evento é provada por um evento seguinte que
  chega primeiro, e não por um tempo de espera.
- **Forma do `chat-events`.** É um pacote ESM em JavaScript, com um `index.js` só com a função de
  comparação e um `index.d.ts` com os tipos, sem passo de build.
  - Motivo: o Node não executa TypeScript dentro de `node_modules`, e o `nest build` não compila
    dependências. Um build próprio teria de rodar antes do `pnpm install` dos dois contêineres, e
    o pnpm 11 não roda script de dependência sem permissão explícita.
  - Custo: os tipos são escritos à mão no `.d.ts`, sem checagem contra o `.js`, que só tem a
    comparação.
  - O teste da comparação fica na suíte de unidade da API do chat, porque o pacote não tem
    dependências nem suíte própria.
  - Descartado: o pacote em TypeScript compilado para `dist/` por um `build` próprio, chamado no
    `CMD` dos dois contêineres antes do `pnpm install`.

## Arquivos e interfaces

- `packages/chat-events/package.json`, `index.js` e `index.d.ts` (novos):
  - `EventEnvelope<T, D>`;
  - os tipos `HistoryItemAddedEvent`, `ConversationAddedEvent`, `ParticipantCountChangedEvent`,
    `TypingStartedEvent`, `TypingStoppedEvent` e `SessionEndedEvent`, e a união `ChatEvent`;
  - os tipos das cargas (item do Histórico, Canal e Conversa direta), na forma das respostas REST;
  - `compareEventIds(a, b)`.
- `apps/chat-api/package.json` e o lockfile: `@nestjs/websockets`, `@nestjs/platform-socket.io`,
  `chat-events` (`file:`) e, nos testes, `socket.io-client`.
- `apps/chat-api/src/events/` (novo):
  - `events.module.ts`;
  - `events.service.ts`, com `attach(server)`, `publish(type, data, personIds)` e
    `emitEphemeral(...)`;
  - `event-id.ts`, com `EventIdGenerator`;
  - `event-id.spec.ts`.
- `apps/chat-api/src/realtime/` (novo):
  - `realtime.module.ts`;
  - `realtime.gateway.ts`, com o middleware do handshake, as salas e o `attach` do servidor no
    `events`;
  - `realtime-io.adapter.ts`, com o CORS.
- `apps/chat-api/src/app.setup.ts`: o `useWebSocketAdapter` do adaptador.
- `apps/chat-api/src/app.module.ts`: os módulos `events` e `realtime`.
- `apps/chat-api/src/conversations/conversations.service.ts` e `conversations.repository.ts`:
  `listParticipantIds(conversationId)`.
- `apps/chat-api/src/messages/messages.service.ts` e `messages.module.ts`: a publicação do
  `history.item_added`.
- `apps/chat-api/src/config/env.schema.ts` e `env.schema.spec.ts`: a `WEB_ORIGIN`.
- `apps/chat-api/test/support/create-test-app.ts`: `listen(0, '127.0.0.1')` e o endereço.
- `apps/chat-api/test/support/realtime-client.ts` (novo): `connectSocket(app, token, options?)` e
  `nextEvent(socket)`.
- `apps/chat-api/test/realtime-handshake.e2e-spec.ts` e `realtime-messages.e2e-spec.ts` (novos).
- A configuração dos testes de ponta a ponta da API: a `WEB_ORIGIN` de teste.
- `.claude/rules/nest-api-testing.md`: o cliente Socket.IO na ponta a ponta.
- `apps/web/package.json` e o lockfile: `socket.io-client` e `chat-events` (`file:`).
- `apps/web/src/config/env.ts`: a `CHAT_API_PUBLIC_URL`.
- `apps/web/src/app/components/realtime-provider.tsx` (novo): `RealtimeProvider({ url })`.
- `apps/web/src/app/(app)/(shell)/layout.tsx`: o provedor dentro do `SwrProvider`, com o endereço.
- `apps/web/src/app/utils/history-merge.ts` e o teste: o `withConfirmed` sem repetir item.
- `apps/web/e2e/plans/05-tempo-real.plan.md` e os três arquivos do CA7.
- `compose.yaml`, `apps/chat-api/.env.example` e `apps/web/.env.example`: as duas variáveis.

## Testes existentes que mudam

- O `createTestApp()` passa a escutar numa porta, e os testes que já existem continuam usando o
  `app.getHttpServer()`. Nenhum cenário muda.
- O `history-merge.test.ts` ganha o caso do `withConfirmed` que não repete item.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, "Estrutura do código": o `chat-events` é JavaScript ESM com os tipos num `.d.ts`
  escrito à mão, sem build, e o teste da comparação fica na suíte de unidade da API do chat.
