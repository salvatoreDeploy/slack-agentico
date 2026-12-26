# 04: Fim da Sessão no tempo real

**Status:** em andamento

**O que construir:** quando a Sessão acaba, o tempo real daquele navegador acaba junto, sem esperar
uma ação da Pessoa. Sair numa aba leva todas as abas do navegador a Entrar na hora, e trocar a
senha corta na hora as outras Sessões. A revogação pelo comando de contas, o vencimento e a Pessoa
apagada cortam a conexão em menos de 1 minuto, pela conferência periódica. Receber eventos nunca
renova a Sessão.

Fonte: PRD da F05, H9; spec da F05, "Fim da Sessão", "Conexão (API do chat)" (Renovação da
Sessão) e história 14; LLD, "Sessão e login" e "Processos de segundo plano".

**Decisões consumidas de outras tarefas:**
- As salas `session:<id>`, o envelope e a interface de publicação do `events`: tarefa 03.
- O atalho do cliente Socket.IO nos testes e os dois contextos no Playwright: tarefa 03.

**Bloqueada por:** 03 (Mensagens na hora)

- [ ] **CA1** · Sair apaga a Sessão e, em seguida, entrega `session.ended` e fecha as conexões
  daquela Sessão; as conexões de outra Sessão da mesma Pessoa continuam. Provado por e2e.
- [ ] **CA2** · Trocar a senha devolve os ids das Sessões apagadas e fecha as conexões de cada uma;
  a Sessão atual continua conectada. Provado por e2e.
- [ ] **CA3** · A conferência das Sessões conectadas roda a cada `intervalo da conferência das
  Sessões conectadas`, confere numa leitura só quais Sessões ainda valem, sem renovar, e fecha as
  outras com `session.ended`. O teste apaga a Sessão no banco e chama a conferência pelo gateway,
  sem esperar o intervalo. Provado por e2e.
- [ ] **CA4** · A conferência periódica e os eventos não mudam o `last_used_at` da Sessão; só o
  handshake e o REST a renovam. Provado por e2e, com a Sessão envelhecida no Arrange.
- [ ] **CA5** · Na web, o `session.ended` e a conexão recusada com `unauthenticated` levam a
  `/api/sessao/expirada?voltar=<página atual>`.
- [ ] **CA6** · A suíte do Playwright cobre: sair numa aba leva a outra aba do mesmo contexto a
  Entrar, sem ação nela.
- [ ] **CA7** · O LLD é atualizado pela skill `lld`: a regra de renovação, as conexões no fim da
  Sessão, a conferência periódica e a reação do cliente passam de planejadas a existentes.
