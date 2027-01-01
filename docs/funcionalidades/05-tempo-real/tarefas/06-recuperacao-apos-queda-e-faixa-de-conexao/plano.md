# Plano da F05-T06: Recuperação depois de uma queda e faixa de conexão

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** revisão humana

**Cenário:** Quem revisa encontra, no diff:
- no `compose.yaml`, o serviço `redis`, com healthcheck, e a `chat-api` dependendo dele saudável;
- a `REDIS_URL` no schema `zod`, no `.env.example` da API e no `environment` da `chat-api`;
- no suporte dos testes, as suítes no banco 1 do mesmo Redis, esvaziado pelo `globalSetup`.

O `AGENTS.md` da raiz já lista o serviço, o endereço e o `--wait` do `redis`, e segue conferindo
com o Compose. As suítes da API, na verificação completa, rodam contra esse Redis.

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado duas Pessoas com uma Conversa e conexões abertas, quando uma envia uma Mensagem, então a
  reconexão com o identificador anterior a ela traz o `history.item_added` no `sync`, o que prova a
  gravação no stream de cada destinatário.
- Dado um stream de uma Pessoa com um evento de identificador futuro, gravado no Arrange para a
  próxima gravação falhar, quando a outra Pessoa envia uma Mensagem, então:
  - a conexão da primeira recebe o `history.item_added` assim mesmo;
  - o log recebe um `warn` sem o conteúdo da Mensagem;
  - a reconexão com um identificador anterior à falha responde `lost` (CA3).

**Teste previsto:** e2e da API, `test/realtime-reconnection.e2e-spec.ts`:
- "a reconexão com o último identificador traz os eventos seguintes, em ordem";
- "com a gravação no Redis falhando, o evento chega assim mesmo e a falha vai para o log";
- "a reconexão com um identificador anterior a uma falha de gravação responde lost".

### CA3

**Marca:** teste HTTP

**Cenário:** Dado uma Pessoa conectada, quando ela reconecta:
- com o identificador do penúltimo de três eventos, o `sync` responde `replay` só com o último;
- com o identificador do último, o `sync` responde `replay` sem eventos;
- sem identificador, o `sync` responde `lost`;
- com um identificador de 6 minutos atrás, montado no Arrange, o `sync` responde `lost`;
- com um identificador anterior a uma falha de gravação, o `sync` responde `lost` (CA2).

**Teste previsto:** e2e da API, `test/realtime-reconnection.e2e-spec.ts`:
- "a reconexão com o último identificador traz os eventos seguintes, em ordem";
- "a reconexão com o identificador do último evento traz o replay vazio";
- "a primeira conexão, sem identificador, responde lost";
- "a reconexão com um identificador mais antigo que a retenção responde lost".

### CA4

**Marca:** teste de unidade

**Cenário:**
- Dado um `sync` ainda não recebido, quando chegam eventos duráveis, então eles esperam.
- Quando chega o `replay`, então os eventos dele são aplicados primeiro e os que esperavam depois.
- Todo evento com identificador igual ou anterior ao último aplicado é descartado, inclusive o que
  chega nos dois caminhos.
- Quando chega o `lost`, então a revalidação é pedida, e os que esperavam são aplicados depois.
- Os eventos efêmeros passam direto.

O `lost` na tela é provado no Playwright: dado um Canal privado aberto e, gravados no banco entre a
página carregar e a conexão abrir, uma Mensagem e um Participante novo, quando a conexão abre,
então o `lost` da primeira conexão revalida: a Mensagem aparece e a contagem passa a 2. O texto
que estava no campo de Mensagem continua lá.

**Teste previsto:**
- Vitest, `src/app/utils/realtime-sync.test.ts`:
  - "segura os eventos até o sync e aplica o replay antes deles";
  - "descarta o evento com identificador igual ou anterior ao último aplicado";
  - "no lost, pede a revalidação e aplica os eventos que esperavam";
  - "os eventos efêmeros passam direto".
- Playwright, `e2e/05-tempo-real/primeira-conexao-revalida.spec.ts`, "a Mensagem gravada antes de
  a conexão abrir aparece com a contagem nova, e o texto do campo de Mensagem fica".

### CA5

**Marca:** teste no Playwright

**Cenário:**
- Dado uma Conversa aberta, quando a rede cai, então a faixa "Sem conexão. Tentando reconectar…"
  não está lá antes de 2 segundos e aparece depois, em `role="status"`, com o foco onde estava.
- Enquanto a rede está cortada, uma Mensagem enviada pela página sai pela Server Action, como
  não enviada, com "Tentar de novo".
- Quando a rede volta, então a faixa some.

**Teste previsto:** Playwright, `e2e/05-tempo-real/queda-e-volta-da-rede.spec.ts`, "a faixa de
conexão aparece depois de 2 segundos de queda, sem mover o foco, e some ao reconectar".

### CA6

**Marca:** teste no Playwright

**Cenário:**
- Dado duas Pessoas com o mesmo Canal privado aberto, quando a rede de uma é cortada e a outra
  envia uma Mensagem, então, quando a rede volta, a Mensagem aparece uma vez só no Histórico da
  primeira, sem recarregar.
- Com a faixa na tela, o axe não encontra violações.

**Teste previsto:** Playwright:
- `e2e/05-tempo-real/queda-e-volta-da-rede.spec.ts`, "a Mensagem enviada durante a queda aparece
  uma vez quando a rede volta";
- `e2e/05-tempo-real/acessibilidade-faixa-de-conexao.spec.ts`, "a Conversa com a faixa de conexão
  não tem violações".

Os cenários entram no `e2e/plans/05-tempo-real.plan.md`, numa seção "5. Queda e reconexão".

### CA7

**Marca:** documento

**Cenário:** Quem revisa encontra:
- No `docs/lld.md`, no commit de plano, as regras desta tarefa:
  - em "Eventos por pessoa (Redis)", a chave do stream e a conferência do identificador no stream;
  - em "Interfaces", o `sync` como evento próprio do Socket.IO;
  - em "Leituras e tempo real", a reação do cliente;
  - o Redis dos testes.
- No mesmo documento, no PR: a Situação do que passa a existir:
  - a gravação e a leitura no `events`;
  - o `sync` no `realtime`;
  - o `last_event_id`;
  - a queda do WebSocket e a reação ao "perdido";
  - o Redis em "Ambiente de desenvolvimento" e nos testes.
- Na pasta da tarefa, o `validacao-visual.md`: a faixa no código comparada com o frame
  `Casca / Banner de reconexão`, em 1440 × 900, nos temas claro e escuro.

## Contrato

### Handshake do WebSocket · cliente → servidor · alterado

| Item | O que descreve |
| --- | --- |
| Quem envia | A web, em cada tentativa de conexão |
| Autenticação | A mesma do handshake: a origem e o cookie `session` |
| Carga | Antes: `auth` vazio. Depois: `auth.last_event_id`, `string` opcional no formato `<ms>-<seq>`, o último evento durável que a aba aplicou. Ausente na primeira conexão da aba. Um valor fora do formato vale como ausente |
| Confirmação | O `sync`, abaixo |
| Erros | Os de hoje (`unauthenticated`, `connection_refused`). O `last_event_id` não recusa a conexão |

### sync · servidor → cliente · novo

| Item | O que descreve |
| --- | --- |
| Quem recebe | A conexão que acabou de entrar nas salas, e só ela, uma vez por conexão |
| Autenticação | A do handshake |
| Carga | No nome `sync` do Socket.IO, fora do envelope `event`, porque não é evento durável nem efêmero. `{ status: "replay", events: DurableEvent[] }`, com os eventos do stream da Pessoa posteriores ao `last_event_id`, em ordem, no mesmo envelope `{ id, type, data }` do nome `event`; ou `{ status: "lost" }` |
| Confirmação | Nenhuma |
| Erros | Nenhum: a falha de leitura do Redis responde `lost` |

No `chat-events`: o `SyncName` (`"sync"`) e o `SyncPayload`.

### Stream `events:person:<id>` · Redis · novo

- Uma entrada por evento durável que a Pessoa recebe. O id da entrada é o identificador do evento
  (`XADD` com id explícito), e o campo `event` guarda o envelope em JSON.
- Na mesma gravação, o `MINID` corta as entradas mais antigas que a `retenção dos eventos de
  reconexão`, e o `PEXPIRE` faz a chave vencer depois da mesma retenção sem gravação nova.
- Uma pipeline por evento, com as gravações de todos os destinatários.

## Verificação do contrato

- O `last_event_id` com os eventos seguintes, em ordem, e o `replay` vazio: CA3.
- O `lost` sem identificador, com identificador mais antigo que a retenção e depois de uma falha de
  gravação: CA3 e CA2.
- A gravação no stream de cada destinatário: CA2, pelo `replay` de duas Pessoas.
- O evento emitido com a gravação falhando e o `warn` no log: CA2.
- A reação da web ao `sync`: CA4 e CA6.
- O corte pelo `MINID` e o vencimento da chave não têm teste. Provar o corte pediria esperar a
  retenção ou mudar o relógio, que a rule de testes da API não permite. O `lost` do identificador
  antigo (CA3) prova a regra que o cliente vê. O corte e o vencimento só limitam o tamanho do
  Redis, e a revisão humana os confere no código.

## Decisões

- **`sync` como evento próprio.** O `sync` sai no nome `sync`, e não como um `type` no nome
  `event`. Ele não tem identificador nem é guardado, e o cliente o trata antes de qualquer evento.
  No envelope, ele seria um terceiro tipo de evento, nem durável nem efêmero.
- **Conferência pelo próprio identificador.**
  - O `replay` lê o stream a partir do `last_event_id`, inclusive, e exige que a primeira entrada
    seja ele. Sem ela, responde `lost`.
  - Isso cobre o identificador mais antigo que a retenção e também um Redis que reiniciou sem os
    dados. Nesse segundo caso, um `replay` vazio esconderia a perda.
  - Todo evento que a aba aplicou foi gravado no stream dela, então o identificador está lá quando
    nada se perdeu.
  - A conferência da retenção pelo tempo do identificador fica também, como a spec diz.
- **Falha de gravação.**
  - A API guarda a hora da última falha, no milissegundo do identificador do evento que falhou.
  - Um `last_event_id` com tempo igual ou anterior a essa hora responde `lost`, para todas as
    Pessoas: a falha pode ter sido numa gravação de qualquer destinatário.
  - O `warn` leva o identificador e o tipo do evento, sem o `data`.
- **Cliente do Redis.** O node-redis fica com a fila offline desligada (`disableOfflineQueue`).
  Com o Redis fora, o comando falha na hora, em vez de esperar a reconexão e segurar o envio. A
  conexão sobe em segundo plano: a API sobe com o Redis fora, e o cliente reconecta sozinho.
- **Onde fica a leitura.**
  - O `EventsService` ganha a gravação, dentro do `publish`, e o `readSince(personId, lastEventId)`,
    que devolve o `SyncPayload`.
  - O gateway entra nas salas, chama o `readSince` e emite o `sync`, nessa ordem. Um evento
    publicado entre a entrada nas salas e a leitura chega pelos dois caminhos, e o cliente o
    descarta pelo identificador.
- **Estado da sincronização na web.**
  - Uma classe pura, `RealtimeSync`, guarda o último identificador aplicado e os eventos que
    esperam o `sync`, e decide o que aplicar. Ela é o ponto dos testes do CA4.
  - O `RealtimeProvider` passa a aplicar os eventos por ela.
  - O `auth` do `socket.io-client` é uma função, para cada tentativa levar o último identificador.
- **Revalidação no `lost`.**
  - O `RealtimeProvider` pede a revalidação das listas da barra lateral pelo `mutate` das chaves.
  - A Conversa aberta recebe um aviso pelo contexto. O `useConversationHistory` o assina: lê a
    primeira página pela Server Action, a põe no lugar das páginas do cache pelo `withServerPage`,
    descartando as anteriores, e volta o tamanho da paginação a 1.
  - Os itens confirmados depois da leitura ficam. O campo de Mensagem não remonta, então o texto
    fica.
  - A primeira conexão da aba recebe `lost` e passa pelo mesmo caminho (história 11), sem nada
    visível.
- **Faixa de conexão.**
  - O `ConnectionBanner` fica no topo do `<main>` da casca, acima do cabeçalho da Conversa, como o
    frame `Casca / Banner de reconexão`.
  - Ele lê do `RealtimeProvider` se a conexão está caída há a `espera da faixa de conexão`. Isso
    vale também para a primeira conexão que não abre.
  - O texto fica num `role="status"` que existe desde o começo, para o leitor de tela anunciar a
    mudança.
  - A recusa `connection_refused` deixa a faixa na tela, porque a página fica de fato sem o tempo
    real.
- **Rede cortada no Playwright.** O `context.setOffline(true)` fecha o WebSocket aberto no Chromium,
  e o Socket.IO vê a queda na hora. Se na implementação a queda só aparecer pelo prazo do ping, o
  teste passa a fechar a conexão de outro jeito, e o critério não muda.
- **A contagem de Participantes no `lost`** (aprovada na revisão do plano). Uma Server Action nova
  lê a `participant_count` pela rota da Conversa que já existe, como fetcher da chave da contagem,
  e o `lost` revalida essa chave junto com as listas. Sem isso, a contagem de um Convite perdido na
  queda ficaria errada até a Pessoa abrir o Canal de novo.

## Arquivos e interfaces

- `compose.yaml`: o serviço `redis` (`redis:8`, healthcheck com `redis-cli ping`, porta 6379) e a
  `chat-api` dependendo dele saudável, com a `REDIS_URL` `redis://redis:6379/0`.
- `apps/chat-api/package.json`: o `redis`.
- `apps/chat-api/src/config/env.schema.ts`, `.env.example` e um `redis.config.ts`: a `REDIS_URL`.
- `apps/chat-api/src/events/`:
  - `redis-client.ts`: o provider do cliente, que conecta em segundo plano, registra as falhas
    como `warn` e fecha no fim do módulo;
  - `event-streams.ts`: a gravação em pipeline e o `readSince`, com as regras de `lost`;
  - `events.service.ts`: o `publish` grava antes de emitir, e o `readSince` nasce;
  - `events.module.ts`: os providers.
- `apps/chat-api/src/realtime/realtime.gateway.ts`: a leitura do `last_event_id` e o `sync` no
  `handleConnection`.
- `packages/chat-events/index.d.ts` e `index.js`: o `SyncName` e o `SyncPayload`.
- `apps/chat-api/test/support/`:
  - `use-test-database.ts`: a `REDIS_URL` no banco 1;
  - `global-setup.ts`: o `FLUSHDB` do banco 1;
  - `realtime-client.ts`: o `connectSocket` passa a esperar o `sync` e aceita o `lastEventId`, e
    o `connectWithSync` devolve o socket e o `sync`;
  - um atalho que grava no stream de uma Pessoa, para o Arrange do CA2.
- `apps/chat-api/test/realtime-reconnection.e2e-spec.ts` (novo).
- `apps/web/src/app/utils/realtime-sync.ts` e o `.test.ts` (novos): a classe `RealtimeSync`.
- `apps/web/src/app/components/realtime-provider.tsx`:
  - o `auth` com o `last_event_id`;
  - o `sync` pela `RealtimeSync`;
  - a revalidação no `lost`;
  - o estado da conexão para a faixa;
  - o `useRealtimeLost(callback)` e o `useIsRealtimeDown()`.
- `apps/web/src/app/components/connection-banner.tsx` (novo) e o `(app)/(shell)/layout.tsx`.
- `apps/web/src/app/hooks/use-conversation-history.ts`: assina o `lost`.
- `apps/web/src/app/actions/read-participant-count.ts` (nova) e `channel-participants.tsx`, com o
  fetcher da chave da contagem.
- `apps/web/e2e/`:
  - `05-tempo-real/primeira-conexao-revalida.spec.ts`, `queda-e-volta-da-rede.spec.ts` e
    `acessibilidade-faixa-de-conexao.spec.ts` (novos);
  - `plans/05-tempo-real.plan.md`;
  - em `fixtures.ts`, o `realtimeOf` (abaixo).

## Testes existentes que mudam

- `e2e/05-tempo-real/abre-a-conversa-sem-leitura-a-mais.spec.ts`:
  - Hoje ele prova que abrir a Conversa não chama nenhuma Server Action. Com a história 11, a
    primeira conexão passa a revalidar.
  - O teste bloqueia o tempo real com o `blockRealtime`, para seguir provando o que é dele: os
    dados iniciais vêm do Server Component, como cache.
- O `realtimeOf` das fixtures passa a esperar também a rede parada depois do upgrade. Assim, a
  revalidação da primeira conexão termina antes do cenário. Sem isso, as Server Actions dela
  entrariam na conta dos testes que registram as Server Actions, como o
  `mensagem-de-outra-pessoa-sem-recarregar`.
- Os e2e da API que conectam sockets não mudam de texto. O `connectSocket` passa a resolver no
  `sync`, depois da entrada nas salas, o que tira a corrida entre conectar e publicar.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, seção "Integrações externas", "Eventos por pessoa (Redis)": a chave
  `events:person:<id>`, a conferência do identificador no stream e a falha de gravação pela hora
  do identificador.
- `docs/lld.md`, seção "Interfaces": o `sync` como evento próprio do Socket.IO, fora do envelope.
- `docs/lld.md`, seção "Cliente", "Leituras e tempo real": o caminho do `lost` na Conversa aberta e
  na barra lateral, e a contagem de Participantes.
- `docs/lld.md`, seção "Ambiente de desenvolvimento": o `redis` na tabela de serviços, no lugar de
  "Entram depois".
- A data do LLD.
