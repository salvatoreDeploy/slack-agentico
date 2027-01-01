# Plano da F05-T07: Aviso de digitando

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado duas Pessoas num Canal privado, e quem escreve com duas conexões, quando uma conexão dela
  emite `typing` com o `conversation_id`, então:
  - a conexão da outra Pessoa recebe `typing.started` com o `conversation_id` e a Pessoa
    (`id` e `name`);
  - a segunda conexão de quem escreve não recebe o aviso: o próximo evento dela é o
    `history.item_added` de uma Mensagem enviada depois.
- Dado uma Pessoa que não participa do Canal privado, quando ela emite `typing` para ele e recebe a
  confirmação, e depois um Participante emite `typing`, então o próximo evento do outro
  Participante é o `typing.started` do Participante, e não o dela.

**Teste previsto:** e2e da API, `test/realtime-typing.e2e-spec.ts`:
- "o typing chega como typing.started aos outros Participantes e a nenhuma conexão de quem escreve";
- "quem não participa da Conversa não consegue emitir para ela".

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado uma Pessoa escrevendo num Canal privado, quando ela emite `typing_stopped`, então a conexão
  do outro Participante recebe `typing.stopped` com o `conversation_id` e o `person_id`.
- Dado uma Pessoa escrevendo num Canal privado, quando a conexão dela cai, então a conexão do outro
  Participante recebe `typing.stopped` dessa Conversa.

**Teste previsto:** e2e da API, `test/realtime-typing.e2e-spec.ts`:
- "o typing_stopped chega como typing.stopped";
- "a conexão que cai emite typing.stopped para as Conversas em que escrevia".

### CA3

**Marca:** teste de unidade

**Cenário:** Dado o `TypingEmitter` de uma Conversa, com o relógio passado a cada chamada:
- quando o texto muda e não está vazio, ele pede `typing` na primeira vez e de novo só depois do
  `intervalo do Aviso de digitando`;
- quando o texto fica vazio depois de um `typing`, ele pede `typing_stopped`;
- quando a Mensagem é enviada ou a Pessoa sai da Conversa depois de um `typing`, ele pede
  `typing_stopped`, e nada quando não houve `typing`.

O fim a fim (o aviso some ao enviar) fica no CA6.

**Teste previsto:** Vitest, `src/app/utils/typing-emitter.test.ts`.

### CA4

**Marca:** teste de unidade

**Cenário:**
- Dado o aviso de uma Pessoa numa Conversa, quando passa a `duração do Aviso de digitando` sem novo
  `typing.started`, então ele sai; um novo `typing.started` renova o prazo.
- Dado o aviso de uma Pessoa, quando chega o `typing.stopped` dela ou um `history.item_added` de uma
  Mensagem dela na Conversa, então ele sai.
- Dado uma, duas, e três ou mais Pessoas escrevendo, então o texto é "Regina Fonseca está
  digitando…", "Regina Fonseca e Luiz Carlos estão digitando…" e "Várias Pessoas estão
  digitando…".

**Teste previsto:** Vitest, `src/app/utils/typing.test.ts`.

### CA5

**Marca:** teste no Playwright

**Cenário:** Dado uma Pessoa com a Conversa aberta, quando outra Pessoa começa a escrever, então a
linha do aviso, em `aria-live="polite"`, mostra o texto, e o campo de Mensagem fica na mesma posição
de antes do aviso.

**Teste previsto:** Playwright, `e2e/05-tempo-real/digitando-nao-move-o-campo.spec.ts`, "o Aviso de
digitando aparece sem mover o campo de Mensagem".

### CA6

**Marca:** teste no Playwright

**Cenário:**
- Dado duas Pessoas com o Canal aberto, quando uma escreve, então a outra vê "<nome> está
  digitando…", e o aviso some quando a primeira envia a Mensagem.
- Dado três Pessoas, quando duas escrevem, então a terceira vê as duas pelo nome.
- Dado uma Pessoa com duas abas, quando ela escreve numa, então a outra aba não mostra o aviso dela:
  quando outra Pessoa escreve em seguida, a segunda aba mostra só o aviso dessa outra Pessoa.
- O axe roda na Conversa com o aviso na tela, sem violações.
- Registro na pasta desta tarefa, `validacao-visual.md`: o aviso em 1440 × 900, nos temas claro e
  escuro, comparado com os frames `Conversa / Lista / Digitando`, `Digitando duas Pessoas` e
  `Digitando várias Pessoas`.

**Teste previsto:** Playwright, em `e2e/05-tempo-real/`:
- `digitando-aparece-e-some-ao-enviar.spec.ts`, "o Aviso de digitando aparece com o nome e some ao
  enviar";
- `digitando-duas-pessoas.spec.ts`, "duas Pessoas escrevendo aparecem pelo nome";
- `digitando-nao-aparece-para-si-mesma.spec.ts`, "a Pessoa não vê o próprio Aviso de digitando em
  outra aba";
- `acessibilidade-aviso-de-digitando.spec.ts`, "a Conversa com o Aviso de digitando não tem
  violações do axe-core".

### CA7

**Marca:** documento

**Cenário:** Quem revisa encontra, no `docs/lld.md` do PR:
- no módulo `realtime`, o Aviso de digitando com a Situação `existe`;
- os valores `intervalo do Aviso de digitando` e `duração do Aviso de digitando`, já na tabela,
  citados pelo nome no código;
- os eventos do cliente e a confirmação, gravados no commit de plano (abaixo, "Documentos
  atualizados"), sem marca de planejado.

## Contrato

### typing · cliente → servidor · novo

| Item | O que descreve |
| --- | --- |
| Quem recebe | O gateway. Pode enviar qualquer conexão aceita; só a de um Participante da Conversa gera aviso |
| Autenticação | A da conexão, conferida no handshake. A emissão não renova a Sessão |
| Carga | `{ conversation_id: string }`, obrigatório |
| Confirmação | O ack do Socket.IO, sem dados, depois de o servidor repassar ou ignorar o aviso |
| Erros | Nenhum. A Conversa inexistente, o id malformado e a Conversa de que a Pessoa não participa são ignorados com a mesma confirmação, sem revelar nada |

### typing_stopped · cliente → servidor · novo

| Item | O que descreve |
| --- | --- |
| Quem recebe | O gateway, como o `typing` |
| Autenticação | A da conexão, sem renovar a Sessão |
| Carga | `{ conversation_id: string }`, obrigatório |
| Confirmação | O ack do Socket.IO, sem dados |
| Erros | Nenhum. Uma Conversa em que a conexão não estava escrevendo é ignorada |

### typing.started · servidor → cliente · sem mudança de forma

O tipo já está no `chat-events` desde a F05-T03. Passa a ser emitido: às salas dos Participantes da
Conversa, menos a de quem escreve, no envelope de sempre, com `id: null`, e
`data: { conversation_id, person: { id, name } }`.

### typing.stopped · servidor → cliente · sem mudança de forma

O tipo já está no `chat-events`. Passa a ser emitido, aos mesmos destinatários, com `id: null` e
`data: { conversation_id, person_id }`, no `typing_stopped` e na queda da conexão que escrevia.

Os dois eventos do cliente entram no `packages/chat-events/index.d.ts`, dono do contrato do
WebSocket, como `ClientEvents` (o nome e a carga de cada um).

## Verificação do contrato

- `typing`, repassado como `typing.started` aos outros Participantes e a nenhuma conexão de quem
  escreve: CA1.
- `typing` de quem não participa, ignorado com a confirmação: CA1.
- `typing_stopped`, repassado como `typing.stopped`: CA2.
- `typing.stopped` na queda da conexão que escrevia: CA2.
- A reação da web aos dois eventos: CA4 e CA6.

## Decisões

- **Confirmação igual para tudo.** O servidor confirma o `typing` e o `typing_stopped` pelo ack do
  Socket.IO, sem dados, também quando ignora. O teste prova a ausência pela confirmação seguida de
  um evento que chega antes, como a rule de testes pede, e a confirmação igual não revela se a
  Conversa existe. A web não espera a confirmação.
- **Participação guardada na conexão.** A primeira emissão para uma Conversa confere a participação
  pelo `ConversationsService.assertParticipant`, e a conexão guarda as Conversas conferidas, como
  diz a spec. A recusa não é guardada, e a próxima emissão confere de novo, para o Convite recebido
  depois valer.
- **Destinatários lidos a cada aviso.** Os ids dos Participantes vêm do `listParticipantIds` a cada
  emissão, no máximo uma por `intervalo do Aviso de digitando` por Pessoa, para quem entrou por
  Convite passar a receber. Quem escreve sai da lista, e com ele todas as abas dele.
- **Conversas em que a conexão escreve.** A conexão guarda as Conversas do último `typing` sem
  `typing_stopped`. Na queda (`handleDisconnect`), o gateway emite `typing.stopped` para cada uma.
  Um `typing_stopped` de uma Conversa fora dessa lista é ignorado.
- **Falha no repasse.** Uma falha inesperada ao conferir a participação ou ao ler os destinatários
  vai para o log como `warn`, e a emissão é confirmada como as outras: o aviso é efêmero, e o
  próximo `typing` tenta de novo.
- **Emissão volátil na web.** O navegador emite pelo `socket.volatile`, que descarta o aviso com a
  conexão caída, em vez de o Socket.IO guardar e entregar um aviso velho na reconexão.
- **Quando a web emite.** Uma classe pura, `TypingEmitter`, por Conversa, decide a partir do texto e
  do relógio, como o CA3. O `MessageComposer` a usa: cada mudança do texto, o envio e a saída da
  Conversa (a desmontagem do campo, ou a troca do `conversation_id`).
- **Onde o aviso fica na web.** No cache do SWR da casca, numa chave por Conversa, com a Pessoa e a
  hora em que o aviso vence. A chave não tem leitura no servidor e fica fora da revalidação do
  `lost`. O `applyEvent` do `RealtimeProvider` trata o `typing.started`, o `typing.stopped` e tira o
  aviso do autor de cada `history.item_added` de Mensagem. Um hook da Conversa lê a chave, filtra os
  vencidos e agenda um novo render para o próximo vencimento.
- **Nome no aviso.** O `name` da Pessoa, inteiro, como nos frames ("Regina Fonseca está
  digitando…"). O PRD dá "Ana" como exemplo de nome.
- **Linha do aviso.** Um `TypingIndicator` entre o Histórico e o campo de Mensagem, com a altura da
  linha `Typing` do frame (20 px), sempre na tela, vazia sem aviso, com `aria-live="polite"`. Na
  Conversa encerrada, sem campo, a linha não aparece.

## Arquivos e interfaces

- `packages/chat-events/index.d.ts`: `ClientEvents`, com `typing` e `typing_stopped`, as cargas
  `{ conversation_id: string }` e o ack sem dados.
- `apps/chat-api/src/realtime/realtime.gateway.ts`: os handlers `@SubscribeMessage('typing')` e
  `@SubscribeMessage('typing_stopped')`, o `handleDisconnect` (`OnGatewayDisconnect`), e no
  `SocketData` as Conversas conferidas e as Conversas em que a conexão escreve.
- `apps/chat-api/src/realtime/realtime.module.ts`: importa o `ConversationsModule`.
- `apps/chat-api/test/support/realtime-client.ts`: `emitWithAck(socket, name, data)`.
- `apps/chat-api/test/realtime-typing.e2e-spec.ts`: novo.
- `apps/web/src/app/utils/typing-emitter.ts` e o teste: a classe `TypingEmitter`, com
  `changed(text, now)`, `sent()` e `left()`, que devolvem o que emitir.
- `apps/web/src/app/utils/typing.ts` e o teste: `withTyping`, `withoutTyping`, `activeTyping` e
  `typingText`.
- `apps/web/src/app/utils/swr-keys.ts`: a chave do Aviso de digitando por Conversa.
- `apps/web/src/app/components/realtime-provider.tsx`: o `applyEvent` trata os dois eventos e o
  `history.item_added` de Mensagem; `RealtimeActions` ganha `emitTyping(conversationId)` e
  `emitTypingStopped(conversationId)`.
- `apps/web/src/app/hooks/use-typing.ts`: `useTypingPeople(conversationId)`.
- `apps/web/src/app/components/typing-indicator.tsx`: a linha do aviso.
- `apps/web/src/app/components/message-composer.tsx`: recebe o `conversationId` e usa o
  `TypingEmitter`.
- `apps/web/src/app/components/channel-conversation.tsx`: põe o `TypingIndicator` acima do campo.
- `apps/web/e2e/05-tempo-real/`: os cinco testes do CA5 e do CA6; `e2e/fixtures.ts`, se faltar um
  atalho para a linha do aviso.
- `apps/web/e2e/plans/05-tempo-real.plan.md`: a seção "6. Aviso de digitando".

## Testes existentes que mudam

Nenhum. A linha do aviso fica vazia sem aviso, e os testes que olham o campo de Mensagem o acham
pelo nome acessível.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, seção "Interfaces", bullet do WebSocket: o cliente emite `typing` e
  `typing_stopped`, com o `conversation_id`; o servidor confirma os dois pelo ack do Socket.IO, sem
  dados, também quando ignora a emissão, para não revelar a Conversa.
- `docs/lld.md`, seção "Leituras e tempo real": o Aviso de digitando fica no cache numa chave por
  Conversa, sem leitura no servidor e fora da revalidação do `lost`.
