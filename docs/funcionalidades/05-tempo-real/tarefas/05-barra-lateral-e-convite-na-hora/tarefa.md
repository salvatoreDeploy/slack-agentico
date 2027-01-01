# 05: Barra lateral e Convite na hora

**Status:** em andamento

**O que construir:** a barra lateral se atualiza sozinha. O Canal público criado aparece para todas
as Pessoas, o Canal privado aparece para quem foi convidado, com o Histórico anterior, e a
Conversa direta aparece para as duas Pessoas na primeira Mensagem, cada um no lugar da ordem. Num
Canal privado, o Aviso no histórico do Convite e a contagem de Participantes mudam na hora para os
Participantes. A Conversa aberta não perde o destaque, e a tela de Conversa não encontrada continua
como está.

Fonte: PRD da F05, H2, H3 e H7; spec da F05, "Eventos" (`conversation.added`,
`conversation.participant_count_changed` e a primeira Mensagem da Conversa direta), "Módulos da
API do chat" e "BFF e telas" (Barra lateral, Convite e Conversa não encontrada).

**Decisões consumidas de outras tarefas:**
- O envelope, a interface de publicação do `events` e a leitura dos ids dos Participantes:
  tarefa 03.
- As chaves do SWR das listas da barra lateral e a identidade de um item do Histórico: tarefa 02.
- O atalho do cliente Socket.IO nos testes e os dois contextos no Playwright: tarefa 03.

**Bloqueada por:** 03 (Mensagens na hora)

- [ ] **CA1** · Criar um Canal público entrega `conversation.added` a todas as Pessoas, e um Canal
  privado, só a quem o criou. Provado por e2e.
- [ ] **CA2** · O Convite entrega `conversation.added` a quem foi convidado, e o
  `history.item_added` do Aviso e o `conversation.participant_count_changed` aos Participantes. Um
  Convite sem Pessoa nova não entrega nada. Provado por e2e.
- [ ] **CA3** · A primeira Mensagem de uma Conversa direta entrega `conversation.added` às duas
  Pessoas, ou à única na Conversa consigo mesma, e a segunda não entrega. Provado por e2e.
- [ ] **CA4** · Na web, o `conversation.added` acrescenta o Canal na ordem de nome e a Conversa
  direta pela função de ordem que já existe, e ignora a Conversa que já está na lista. A primeira
  Mensagem da Conversa direta deixa de revalidar o layout.
- [ ] **CA5** · A contagem de Participantes do cabeçalho lê de um estado do cliente, atualizado
  pelo evento, e o Aviso entra no Histórico sem duplicar com a revalidação de quem convidou.
- [ ] **CA6** · A suíte do Playwright cobre: o Canal público criado aparece na barra lateral da
  outra Pessoa; o Canal privado aparece para quem foi convidado, com o Aviso e a contagem para
  quem está com ele aberto; a Conversa direta aparece para a outra Pessoa depois da primeira
  Mensagem.
- [ ] **CA7** · O LLD é atualizado pela skill `lld`: a alteração planejada da barra lateral toma o
  lugar da revalidação do layout.
