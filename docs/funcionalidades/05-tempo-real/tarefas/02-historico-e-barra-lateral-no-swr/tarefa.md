# 02: Histórico e barra lateral no SWR

**Status:** em andamento

**O que construir:** refatoração prévia, sem mudança visível para a Pessoa. A lista da Conversa e
as duas listas da barra lateral passam a ler do cache do SWR, com os dados iniciais vindos dos
Server Components, como hoje. O Histórico usa a paginação infinita do SWR, ainda com uma página
só. Uma função pura junta as páginas do servidor e as Mensagens desta aba ainda não confirmadas e
substitui o estado local da lista (spec da F02, "Estado do cliente"). Assim, as tarefas seguintes
só aplicam eventos e páginas ao cache.

Fonte: spec da F05, "BFF e telas" (SWR e "Juntar o Histórico") e história 15; LLD, "Cliente",
"Leituras e tempo real".

**Bloqueada por:** Nenhuma (pode começar imediatamente)

- [ ] **CA1** · O SWR entra na web, com as chaves da lista de Canais, da lista de Conversas
  diretas e do Histórico de cada Conversa, e com as Server Actions de leitura: a página do
  Histórico, com o `before` opcional, e as listas da barra lateral.
- [ ] **CA2** · A primeira página do Histórico e as listas da barra lateral continuam chegando
  pelos Server Components, como dados iniciais do cache, sem requisição a mais ao abrir a página.
- [ ] **CA3** · A função que junta o Histórico tira as duplicatas pela identidade do item (o autor
  com o `client_message_id` na Mensagem, o id no Aviso), ordena os confirmados pelo id e deixa os
  `sending` e `failed` no fim, na ordem de envio. A Mensagem devolvida pela nova tentativa vai
  para o lugar do id dela. Provado por Vitest.
- [ ] **CA4** · O envio otimista, a falha, o "Tentar de novo" e a linha da Conversa direta aberta
  e vazia continuam como na F02 e na F04: as suítes do Playwright e de unidade da web passam sem
  mudar os cenários.
- [ ] **CA5** · O LLD é atualizado pela skill `lld`: o SWR em "Leituras e tempo real" sai do
  planejado para o que existe.
