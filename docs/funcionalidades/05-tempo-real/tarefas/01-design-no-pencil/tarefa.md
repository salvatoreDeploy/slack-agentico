# 01: Design da F05 no Pencil

**Status:** em andamento

**O que construir:** os frames da F05 no `slack-ia.pen`, para as tarefas de tela terem o desenho e
o microtexto de cada estado antes do código. O design system já lista o `ConnectionBanner` e o
`NewMessagesPill`: a tarefa confere os frames que existem, ajusta-os ao PRD e desenha os que
faltam, seguindo o `docs/design-system.md`, "Fluxo com a ferramenta de design". O Pencil precisa
estar aberto no aplicativo para o MCP responder.

Fonte: spec da F05, "Design no Pencil" e "BFF e telas"; PRD da F05, H4, H5, H6, H8 e H10.

**Bloqueada por:** Nenhuma (pode começar imediatamente)

- [ ] **CA1** · Existe o frame da Conversa com a faixa de conexão, com o texto "Sem conexão.
  Tentando reconectar…" (PRD, H8), sem cobrir o campo de Mensagem.
- [ ] **CA2** · Existe o frame da Conversa lida mais acima com a pílula "Novas mensagens", sem
  contagem (PRD, H6), e o da pílula com o foco visível.
- [ ] **CA3** · Existem os frames do Aviso de digitando, entre o Histórico e o campo de Mensagem,
  para uma Pessoa ("Ana está digitando…"), duas ("Ana e Bruno estão digitando…") e três ou mais
  ("Várias Pessoas estão digitando…") (PRD, H4).
- [ ] **CA4** · Existem os frames do topo do Histórico carregando e com falha, com "Tentar de
  novo", e o do começo da Conversa acima da primeira Mensagem depois da última página (PRD, H5).
- [ ] **CA5** · Um registro na pasta desta tarefa lista os frames pelo nome, diz quais foram
  ajustados e quais foram desenhados, e o que ficou fora, como a Presença (F09) e as Não lidas
  (F06).
- [ ] **CA6** · Os frames da F05 ligam cor, espaçamento, raio e tipografia às variables semânticas
  e de layout, sem hex solto, ficam corretos com o tema escuro aplicado e estão no grupo deles da
  seção do fluxo, com a contagem do cabeçalho atualizada (`docs/design-system.md`, "Variables" e
  "Organização do arquivo").
