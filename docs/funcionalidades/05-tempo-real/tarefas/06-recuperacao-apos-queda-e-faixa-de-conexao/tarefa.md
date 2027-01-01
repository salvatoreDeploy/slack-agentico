# 06: Recuperação depois de uma queda e faixa de conexão

**Status:** em andamento

**O que construir:** quem perde a conexão sabe disso e, ao voltar, recebe o que perdeu sem
recarregar a página. A faixa de conexão aparece depois de 2 segundos de queda e some ao
reconectar. Dentro da retenção de 5 minutos, os eventos perdidos chegam uma vez só e na ordem,
inclusive depois de uma reimplantação da API. Depois disso, ou com o Redis fora, a Conversa e a
barra lateral recarregam sozinhas, com o texto do campo de Mensagem preservado. A primeira conexão
de uma aba também revalida, para não haver buraco entre a página carregar e a conexão abrir.

Fonte: PRD da F05, H8; spec da F05, "Publicação e eventos de reconexão", "Reconexão", "BFF e
telas" (Faixa de conexão), "Ambiente" e histórias 11, 12 e 13; ADR 0027; LLD, "Eventos por pessoa
(Redis)".

**Decisões consumidas de outras tarefas:**
- O envelope, o identificador `<ms>-<seq>`, a comparação de identificadores e a interface de
  publicação do `events`: tarefa 03.
- As chaves do SWR e as Server Actions de leitura, que a revalidação usa: tarefa 02.
- O nome do frame e o microtexto da faixa de conexão: tarefa 01.

**Bloqueada por:** 01 (Design da F05 no Pencil), 03 (Mensagens na hora)

- [ ] **CA1** · O serviço `redis` entra no `compose.yaml`, com healthcheck, e a `chat-api` depende
  dele. A `REDIS_URL` entra no schema, no `.env.example` e no Compose, e as suítes da API usam o
  banco 1, esvaziado pelo `globalSetup`. O `AGENTS.md` da raiz confere com o serviço novo.
- [ ] **CA2** · Cada evento durável é gravado no stream de cada destinatário com o identificador
  do evento, cortado pela `retenção dos eventos de reconexão`. Com o Redis falhando, o evento é
  emitido assim mesmo, a falha vai para o log como `warn`, e a API guarda a hora da última falha.
- [ ] **CA3** · O handshake aceita o `last_event_id`, e o servidor responde `sync`: com o
  identificador, os eventos seguintes, em ordem; sem identificador, com um mais antigo que a
  retenção ou com uma falha de gravação depois dele, `lost`. Provado por e2e, com o identificador
  antigo montado no Arrange.
- [ ] **CA4** · Na web, os eventos que chegam antes do `sync` esperam; o `replay` é aplicado antes
  deles, e todo evento com identificador igual ou anterior ao último aplicado é descartado. No
  `lost`, a Conversa aberta volta à primeira página e a barra lateral é revalidada, com o texto
  do campo de Mensagem preservado.
- [ ] **CA5** · O `ConnectionBanner` aparece depois da `espera da faixa de conexão`, em
  `role="status"`, sem mover o foco, e some ao reconectar; o envio continua pela Server Action
  durante a queda.
- [ ] **CA6** · A suíte do Playwright cobre: com a rede cortada pelo `context.setOffline`, a faixa
  aparece depois de 2 segundos, e a Mensagem enviada por outra Pessoa durante a queda aparece
  quando a rede volta, uma vez só. O axe roda na Conversa com a faixa, sem violações.
- [ ] **CA7** · O LLD é atualizado pela skill `lld`: os eventos de reconexão, a convenção do
  `sync`, a reação do cliente e o Redis no ambiente passam a existir. Registro na pasta desta
  tarefa: a validação visual da faixa, nos dois temas.
