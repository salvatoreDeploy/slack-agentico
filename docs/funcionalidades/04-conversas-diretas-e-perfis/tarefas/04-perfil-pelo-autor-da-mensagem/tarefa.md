# 04: Perfil pelo autor da Mensagem

**Status:** em andamento

**O que construir:** num Canal ou numa Conversa direta, a Pessoa clica no nome ou no avatar de quem
escreveu uma Mensagem e vê o perfil dessa Pessoa num painel ao lado da Conversa, com o nome, o
@usuário e os campos que chegam com a F09 em "—". Pelo painel, ela abre a Conversa direta com essa
Pessoa, ou consigo mesma no próprio perfil. O painel fecha ao trocar de Conversa e avisa quando a
Pessoa não existe mais.

Fonte: PRD da F04, H4 e H5; spec da F04, "Busca de Pessoas e perfil" (Perfil), "Rotas da API do
chat" (`GET /v1/people/:id`) e "BFF e telas" (Painel de perfil).

**Decisões consumidas de outras tarefas:**
- A Server Action de abrir a Conversa direta e o redirecionamento: tarefa 02.
- Os frames do painel de perfil e o microtexto: tarefa 01.

**Bloqueada por:** 02 (Abrir uma Conversa direta pela busca)

- [ ] **CA1** · `GET /v1/people/:id` responde 200 com `person` (`{ id, name, username }`) para
  qualquer Pessoa com Sessão. O id malformado e a Pessoa que não existe, ou que foi apagada no
  banco, respondem 404 `not_found`. Provado por e2e, com o snapshot do contrato atualizado.
- [ ] **CA2** · O nome e o avatar do autor de cada Mensagem são um botão, alcançável por Tab, que
  abre o painel de perfil à direita da Conversa. Abrir com o painel já aberto troca a Pessoa do
  painel.
- [ ] **CA3** · O painel segue os frames: Carregando, o perfil com cargo, telefone, Status e
  Presença com o rótulo e "—", "Pessoa não encontrada" no 404 e o erro ao carregar numa falha de
  rede.
- [ ] **CA4** · "Enviar mensagem" mostra "Abrindo", abre a Conversa direta com a Pessoa do painel,
  ou consigo mesma no próprio perfil, e fecha o painel. Na falha, mostra o estado de falha do
  frame.
- [ ] **CA5** · O painel fecha com Esc e quando o endereço muda, e o foco volta ao botão que o
  abriu.
- [ ] **CA6** · A suíte do Playwright cobre: o perfil pelo autor de uma Mensagem num Canal, com os
  campos em "—"; "Enviar mensagem" levando à Conversa direta que já existe; o próprio perfil; o
  fluxo só pelo teclado; e o axe no painel aberto.
- [ ] **CA7** · O LLD é atualizado pela skill `lld`: a rota do perfil entra em "Interfaces", e a
  tabela de telas troca "Perfil próprio e de outras pessoas" pelo painel de perfil.
- [ ] **CA8** · Registro na pasta desta tarefa: a validação visual do painel de outra Pessoa, do
  próprio perfil, de "Pessoa não encontrada" e do autor com foco, nos dois temas.
