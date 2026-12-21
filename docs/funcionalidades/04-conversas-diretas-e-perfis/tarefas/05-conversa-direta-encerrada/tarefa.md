# 05: Conversa direta encerrada

**Status:** em andamento

**O que construir:** quando a outra Pessoa de uma Conversa direta é apagada (o que só acontece fora
do produto), a Conversa continua para quem ficou, só para leitura: com as Mensagens de quem ficou,
"alguém" no cabeçalho e na barra lateral, onde fica por último, e o aviso do PRD no lugar do campo
de Mensagem. A API recusa Mensagens nela também fora da tela.

Fonte: PRD da F04, H2 (Conversa encerrada); spec da F04, história 8, "Conversas e participação"
(Outra Pessoa e encerramento, Mensagem na Conversa encerrada), "Rotas da API do chat" e "BFF e
telas" (Barra lateral e Conversa direta).

**Decisões consumidas de outras tarefas:**
- A forma da Conversa direta na API (`counterpart`, `is_self`): tarefa 02.
- A linha da Conversa direta na barra lateral e a ordem da lista: tarefa 03.
- O frame da Conversa direta encerrada e o microtexto: tarefa 01.

**Bloqueada por:** 03 (Conversas diretas na barra lateral)

- [ ] **CA1** · Com a outra Pessoa apagada no banco, `GET /v1/conversations/:id` responde com
  `counterpart: null`, o histórico traz só as Mensagens de quem ficou, e a Conversa consigo mesma
  nunca se encerra. Provado por e2e.
- [ ] **CA2** · `GET /v1/direct-conversations` traz a Conversa encerrada por último, com
  `counterpart: null`. Provado por e2e.
- [ ] **CA3** · Enviar Mensagem na Conversa encerrada responde 422 `conversation_closed`, e nada é
  gravado. O código entra no tipo de códigos e no mapa de status do filter. Provado por e2e, com o
  snapshot do contrato atualizado.
- [ ] **CA4** · A Conversa encerrada mostra "alguém" no cabeçalho e na linha da barra lateral, sem
  perfil, e o aviso "Esta Pessoa não está mais no Workspace. A conversa fica só para leitura." no
  lugar do campo de Mensagem.
- [ ] **CA5** · A suíte do Playwright cobre a Conversa encerrada, com a outra Pessoa apagada pela
  `extraPerson` e o `removePerson` do `e2e/fixtures.ts`.
- [ ] **CA6** · O LLD é atualizado pela skill `lld`: a regra do encerramento entra junto das
  Conversas em "Dados", e o 422 `conversation_closed` na linha da rota de envio em "Interfaces".
- [ ] **CA7** · Registro na pasta desta tarefa: a validação visual da Conversa encerrada, nos dois
  temas.
