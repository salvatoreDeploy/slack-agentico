# Plano da F05-T04: Fim da Sessão no tempo real

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:** Dado uma Pessoa com duas Sessões, a primeira com duas conexões (duas abas do mesmo
navegador) e a segunda com uma, quando ela sai pela rota com a primeira Sessão, então:
- as duas conexões da primeira Sessão recebem `session.ended` e são desconectadas pelo servidor;
- a conexão da segunda Sessão continua. O teste envia depois uma Mensagem num Canal dela e confere
  que o próximo evento dessa conexão é o `history.item_added`, sem esperar um tempo.

**Teste previsto:** e2e da API, `test/realtime-session-end.e2e-spec.ts`, "sair entrega
session.ended e fecha as conexões da Sessão, e a outra Sessão da Pessoa continua".

### CA2

**Marca:** teste HTTP

**Cenário:** Dado uma Pessoa com três Sessões conectadas, quando ela troca a senha pela rota com a
primeira, então as conexões das outras duas recebem `session.ended` e são desconectadas, e a da
primeira continua, provado como no CA1 pelo evento seguinte. A revogação devolve os ids das
Sessões apagadas, e é por eles que a API encerra as salas: quem revisa encontra isso no
`SessionsService`.

**Teste previsto:** e2e da API, `test/realtime-session-end.e2e-spec.ts`, "trocar a senha fecha as
conexões das outras Sessões, e a atual continua".

### CA3

**Marca:** teste HTTP

**Cenário:** Dado uma conexão cuja Sessão deixou de valer fora de uma requisição, e a conexão de
outra Pessoa com a Sessão válida, quando o teste chama a conferência das Sessões conectadas pelo
gateway, sem esperar o intervalo, então a primeira recebe `session.ended` e é desconectada, e a
segunda continua, provado pelo evento seguinte. Os três casos:
- a Sessão apagada no banco, como no `revoke-sessions` do comando de contas;
- a Sessão vencida, envelhecida no banco;
- a Pessoa apagada, com as Sessões dela em cascata.

Quem revisa encontra o disparo a cada `intervalo da conferência das Sessões conectadas` no
gateway, parado quando a aplicação fecha.

**Teste previsto:** e2e da API, `test/realtime-session-end.e2e-spec.ts`, "a conferência fecha a
conexão da Sessão %s", como `it.each` nos três casos.

### CA4

**Marca:** teste HTTP

**Cenário:**
- Dado uma conexão aberta e a Sessão dela envelhecida depois, além do `intervalo de renovação da
  sessão`, quando o teste chama a conferência e a conexão recebe um `history.item_added`, então o
  `last_used_at` e o `expires_at` da Sessão não mudam, e a conexão continua.
- Dado uma Sessão envelhecida além do `intervalo de renovação da sessão`, quando um cliente conecta
  com ela, então a Sessão é renovada, como numa requisição REST.

**Teste previsto:** e2e da API, `test/realtime-session-end.e2e-spec.ts`, "a conferência e os
eventos não renovam a Sessão" e "o handshake renova a Sessão no prazo de renovação".

### CA5

**Marca:** teste no Playwright

**Cenário:**
- O `session.ended`: provado pelo CA6.
- A conexão recusada: Dado uma Pessoa com a casca aberta e a conexão do tempo real ainda sem
  conseguir conectar, quando as Sessões dela são apagadas no banco e a conexão volta a tentar,
  então a recusa com `unauthenticated` leva a página a Entrar, com a página atual no `voltar`.

Quem revisa encontra, no `RealtimeProvider`, os dois casos levando a
`/api/sessao/expirada?voltar=<página atual>`, e o menu da Pessoa fechando a conexão antes da ação
Sair (Decisões).

**Teste previsto:** Playwright, `e2e/05-tempo-real/conexao-recusada-leva-a-entrar.spec.ts`, "a
conexão recusada leva a Entrar com a página atual no voltar". A conexão começa recusada pela
interceptação do Socket.IO, que o teste retira depois de apagar as Sessões.

### CA6

**Marca:** teste no Playwright

**Cenário:** Dado uma Pessoa com o mesmo Canal aberto em duas páginas do mesmo contexto, quando ela
sai por uma delas, então a outra vai para Entrar, com o Canal no `voltar`, sem nenhuma ação nela, e
a que saiu vai para `/entrar`, como antes.

**Teste previsto:** Playwright, `e2e/05-tempo-real/sair-leva-a-outra-aba-a-entrar.spec.ts`, "sair
numa aba leva a outra a Entrar sem ação nela". Os cenários do CA5 e do CA6 entram no
`e2e/plans/05-tempo-real.plan.md`.

### CA7

**Marca:** documento

**Cenário:** Quem revisa encontra no `docs/lld.md`, atualizado pela skill `lld`:
- em "Sessão e login", a renovação pelo handshake e as "Conexões de tempo real" sem a marca de
  planejada;
- em "Processos de segundo plano", a "Conferência das Sessões conectadas" como `existe`;
- em "Sessão no cliente", a reação ao `session.ended` e à conexão recusada, que já entra como regra
  atual no commit de plano (Documentos atualizados);
- nos módulos `events` e `realtime`, o encerramento da conexão de uma Sessão e a conferência como
  `existe`.

## Contrato

### session.ended · servidor → cliente · nova emissão

O tipo já está no `chat-events` desde a F05-T03; esta tarefa passa a emiti-lo.

| Item | O que descreve |
| --- | --- |
| Quem recebe | A sala `session:<id>` de cada Sessão encerrada, numa emissão só |
| Autenticação | A da conexão |
| Carga | No nome `event`: `{ id: null, type: "session.ended", data: {} }` |
| Confirmação | Nenhuma. Logo depois, o servidor desconecta as conexões da sala, e o cliente recebe a desconexão com o motivo `io server disconnect`, sem reconexão automática |
| Erros | Nenhum |

Quando sai: na rota de sair, para a Sessão da requisição; na troca de senha, para as outras
Sessões apagadas; e na conferência das Sessões conectadas, para as que não valem mais.

As rotas REST e o snapshot OpenAPI não mudam. Nenhuma tabela muda.

## Verificação do contrato

- `session.ended` e a desconexão na sala da Sessão, ao sair: CA1.
- O mesmo para as outras Sessões, na troca de senha: CA2.
- O mesmo na conferência, para a Sessão apagada, vencida e da Pessoa apagada: CA3.
- Nenhuma emissão para as Sessões que continuam valendo: CA1, CA2 e CA3, pelo evento seguinte.
- A reação do cliente ao evento e à conexão recusada: CA5 e CA6.

## Decisões

- **Encerrar uma Sessão no `events`.** O `EventsService` ganha `endSessions(sessionIds)`: emite o
  `session.ended` às salas `session:<id>` e, em seguida, desconecta as conexões delas. A
  desconexão sem fechar o transporte à força manda o pacote de desconexão depois do evento, na
  mesma conexão, então o cliente recebe os dois na ordem. Sem servidor, como no comando de contas,
  não faz nada.
- **Quem encerra.** O `sessions` passa a depender do `events`, como a spec prevê ("Módulos da API
  do chat"), e não do `realtime`:
  - sair apaga a Sessão e chama o `endSessions` com o id dela;
  - na troca de senha, a revogação devolve os ids apagados, e o `endSessions` roda depois que a
    transação da senha nova retorna (ADR 0027);
  - o `revokeAll` passa a devolver os ids, e o comando de contas mostra a contagem pelo tamanho da
    lista, sem mudar a saída. Como o comando não tem servidor do Socket.IO, as conexões das
    Sessões que ele revoga caem na conferência.
- **Conferência das Sessões conectadas.**
  - O gateway dispara a conferência a cada `intervalo da conferência das Sessões conectadas`, com
    um temporizador iniciado no `afterInit` e parado quando o módulo fecha, para o `app.close()`
    dos testes terminar.
  - Ela junta os ids distintos das Sessões das conexões abertas e pergunta ao `sessions` quais
    ainda valem, numa leitura só, pelos ids e pelo `expires_at`, sem renovar. As outras vão para o
    `endSessions`.
  - Uma falha na leitura fica no log, e as conexões continuam até a próxima conferência (LLD,
    "Processos de segundo plano").
  - O método é público, para o teste chamá-lo pelo gateway. A rule de testes da API passa a dizer
    que um processo de segundo plano é chamado pelo método público no Act, sem esperar o
    intervalo.
- **Renovação.** O handshake já passa pelo `authenticateCookie`, que renova. Receber eventos e a
  conferência não chamam o `authenticate`, então não renovam. O CA4 prova as duas coisas.
- **Web: a reação.** No `RealtimeProvider`, o `session.ended` e o `connect_error` com a mensagem
  `unauthenticated` levam a página, por navegação completa, a
  `/api/sessao/expirada?voltar=<caminho e consulta atuais>`, pelo `expiredSessionPath` que já
  existe. O Route Handler confere a Sessão de novo, apaga o cookie e manda para Entrar. Os outros
  erros de conexão seguem a reconexão automática do Socket.IO.
- **Web: a aba que sai.** O `session.ended` chega à aba que saiu antes da resposta da ação Sair, e
  a levaria a Entrar com o `voltar` da página, e não a `/entrar`. Por isso:
  - o `RealtimeProvider` passa a envolver a casca e expõe, por contexto, o fechamento da conexão;
  - o menu da Pessoa fecha a conexão antes de chamar a ação Sair, que continua sendo quem
    redireciona, como a spec diz ("Fim da Sessão").
- **Fora desta tarefa:** a revalidação na primeira conexão e o `sync` (F05-T06), e o Aviso de
  digitando, que também não renova a Sessão (F05-T07).

## Arquivos e interfaces

- `apps/chat-api/src/events/events.service.ts`: `endSessions(sessionIds: readonly string[])`.
- `apps/chat-api/src/sessions/sessions.repository.ts`:
  - `deleteByPerson` devolve os ids apagados (`DELETE … RETURNING id`);
  - `findValidIds(ids)`: os ids que existem e não venceram, sem renovar.
- `apps/chat-api/src/sessions/sessions.service.ts`:
  - `logout` chama o `endSessions`;
  - `revokeAll` devolve `string[]`;
  - `changePassword` encerra as Sessões revogadas depois da transação;
  - `findValidSessionIds(ids)`, para a conferência.
- `apps/chat-api/src/sessions/sessions.module.ts`: importa o `EventsModule`.
- `apps/chat-api/src/accounts/accounts-command.ts`: a contagem pelo tamanho da lista.
- `apps/chat-api/src/realtime/realtime.gateway.ts`: `checkConnectedSessions()`, o temporizador e o
  `OnModuleDestroy`.
- `apps/chat-api/src/realtime/realtime-rules.ts` (novo): a constante do `intervalo da conferência
  das Sessões conectadas`.
- `apps/chat-api/test/support/realtime-client.ts`: um atalho que espera a desconexão pelo servidor,
  com prazo.
- `apps/chat-api/test/realtime-session-end.e2e-spec.ts` (novo).
- `.claude/rules/nest-api-testing.md`: o processo de segundo plano chamado pelo método público.
- `apps/web/src/app/components/realtime-provider.tsx`: envolve a casca, reage ao `session.ended`
  e ao `unauthenticated`, e expõe `useRealtime().close()`.
- `apps/web/src/app/(app)/(shell)/layout.tsx`: o provedor envolvendo a casca, dentro do
  `SwrProvider`.
- `apps/web/src/app/components/user-menu.tsx`: fecha a conexão antes de sair.
- `apps/web/e2e/fixtures.ts`: o que os dois cenários novos precisarem, como apagar as Sessões, que
  já existe (`deleteSessions`).
- `apps/web/e2e/05-tempo-real/sair-leva-a-outra-aba-a-entrar.spec.ts` e
  `conexao-recusada-leva-a-entrar.spec.ts` (novos), e `e2e/plans/05-tempo-real.plan.md`.

## Testes existentes que mudam

- `apps/chat-api/src/sessions/sessions.service.int-spec.ts`: os dois casos do `revokeAll` passam a
  conferir os ids devolvidos, em vez da contagem. Os cenários não mudam.
- `e2e/01-entrar-e-sair/outra-aba-vai-para-entrar.spec.ts` continua passando sem mudança: a outra
  aba já estará em Entrar quando o teste a recarregar, e ele confere só que ela está em `/entrar`.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, "Sessão no cliente": a "Alteração `planejada`" da reação ao `session.ended` e à
  conexão recusada toma o lugar da regra do 401 no WebSocket, com a navegação completa e a aba que
  sai fechando a conexão antes da ação Sair.
