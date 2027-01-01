# 08: Histórico paginado e "Novas mensagens"

**Status:** em andamento

**O que construir:** a Pessoa rola até o topo da Conversa, com o mouse ou o teclado, e os 50 itens
anteriores do Histórico carregam sozinhos, sem a tela pular. No começo da Conversa, aparece o
começo dela, e a carga para. Enquanto ela lê mais acima, uma Mensagem nova não mexe na tela, e a
pílula "Novas mensagens" a leva de volta ao fim. A Mensagem enviada nesta aba sempre leva ao fim.

Fonte: PRD da F05, H5, H6 e H10; spec da F05, "BFF e telas" (Paginação e "Novas mensagens"); LLD,
"Interfaces" (paginação do histórico).

**Decisões consumidas de outras tarefas:**
- A chave do Histórico na paginação infinita do SWR, a Server Action da página e a junção do
  Histórico: tarefa 02.
- O `history.item_added` aplicado ao cache, que faz a pílula aparecer: tarefa 03.
- O nome dos frames e o microtexto do topo do Histórico e da pílula: tarefa 01.

**Bloqueada por:** 01 (Design da F05 no Pencil), 03 (Mensagens na hora)

- [ ] **CA1** · Um sentinela no topo pede a página anterior pelo `before` quando aparece, pela
  rolagem do mouse ou do teclado (setas, Page Up, Home), e a Mensagem que estava visível fica no
  mesmo lugar.
- [ ] **CA2** · O topo mostra o carregamento e, na falha, o aviso com "Tentar de novo", sem perder
  os itens já mostrados. O começo da Conversa só aparece quando a página traz `has_more: false`.
- [ ] **CA3** · A `NewMessagesPill` aparece quando chega um item e a lista não está no fim, não diz
  quantas Mensagens chegaram, leva ao fim com o clique ou o Enter e some quando a lista chega ao
  fim. A Mensagem enviada nesta aba leva a lista ao fim sem mostrar a pílula; a enviada em outra
  aba chega como a de outra Pessoa.
- [ ] **CA4** · A suíte do Playwright cobre: com uma Conversa de mais de 50 itens gravada pela
  fixture, rolar até o topo carrega a página anterior e, no fim, mostra o começo da Conversa;
  lendo acima, a pílula aparece com a Mensagem de outra Pessoa e leva ao fim, inclusive pelo
  teclado. O axe roda na Conversa com a pílula, sem violações.
- [ ] **CA5** · Registro na pasta desta tarefa: a validação visual do topo carregando, com falha,
  do começo da Conversa e da pílula, nos dois temas.
