# 03: Mensagens na hora

**Status:** em andamento

**O que construir:** o tracer bullet do tempo real. A Mensagem de outra Pessoa aparece para quem
está com a Conversa aberta sem recarregar, e a da mesma Pessoa enviada em outra aba aparece uma
vez só, sem a marca de "enviando". As Mensagens ficam na ordem de recebimento pelo servidor, a
mesma para todos, e nada chega a quem não participa da Conversa. A tarefa cria o caminho inteiro:
o pacote `chat-events`, o gateway do WebSocket com a Sessão, o módulo `events`, que só emite (a
gravação no Redis entra na tarefa 06), a publicação depois do commit e o `RealtimeProvider` na
web.

Fonte: PRD da F05, H1 e H7; spec da F05, "Conexão (API do chat)", "Eventos", "Publicação e
eventos de reconexão" (identificador e publicação depois do commit), "Módulos da API do chat",
"BFF e telas" (Conexão) e "Decisões de teste"; ADR 0002, ADR 0017, ADR 0019, ADR 0020 e ADR 0027.

**Decisões consumidas de outras tarefas:**
- As chaves do SWR, as Server Actions de leitura e a identidade de um item do Histórico: tarefa 02.

**Bloqueada por:** 02 (Histórico e barra lateral no SWR)

- [ ] **CA1** · O pacote `packages/chat-events/` existe, com os tipos do envelope
  (`{ id, type, data }`), dos eventos da spec e a função que compara dois identificadores, e entra
  na web e na API do chat como dependência `file:`. A comparação é provada por Vitest.
- [ ] **CA2** · O gateway Socket.IO sobe no mesmo servidor da API. O handshake confere a origem
  contra a `WEB_ORIGIN` e a Sessão do cookie pelo `SessionsService.authenticate`, e cada conexão
  entra nas salas `person:<id>` e `session:<id>`. Sem cookie, com a Sessão revogada ou vencida e
  com a origem errada, a conexão é recusada com `unauthenticated`. Provado por e2e.
- [ ] **CA3** · O módulo `events` gera o identificador `<ms>-<seq>`, nunca menor que o último, e
  emite o evento uma vez para as salas de todos os destinatários. O `conversations` ganha a
  leitura dos ids dos Participantes de uma Conversa.
- [ ] **CA4** · O envio publica `history.item_added` depois do commit, só quando a Mensagem é
  gravada agora. Chega aos Participantes, inclusive à outra conexão de quem enviou; a repetição do
  `client_message_id` não entrega de novo; no Canal privado e na Conversa direta, quem não
  participa não recebe nada. Provado por e2e.
- [ ] **CA5** · Na web, o `RealtimeProvider` da casca abre uma conexão por aba no endereço da
  `CHAT_API_PUBLIC_URL`, passado pelo layout, e aplica o `history.item_added` ao cache do
  Histórico, sem nova requisição. A Mensagem enviada nesta aba não duplica quando o evento chega.
- [ ] **CA6** · A base de testes da API ganha o `createTestApp()` escutando numa porta temporária
  em `127.0.0.1` e um atalho que conecta um cliente Socket.IO com o cookie de uma Sessão. A rule
  de testes da API passa a aceitar o cliente Socket.IO na ponta a ponta.
- [ ] **CA7** · A suíte do Playwright, com dois contextos de navegador, cobre: a Mensagem de outra
  Pessoa aparece sem recarregar; a própria aparece uma vez só na outra aba; a terceira Pessoa, fora
  do Canal privado, não a vê. O plano de testes e2e ganha o arquivo da F05.
- [ ] **CA8** · As variáveis `WEB_ORIGIN` e `CHAT_API_PUBLIC_URL` entram nos schemas `zod`, nos
  `.env.example` e no `compose.yaml`. O LLD é atualizado pela skill `lld`: os módulos `events` e
  `realtime`, o `chat-events` e as variáveis passam a existir.
