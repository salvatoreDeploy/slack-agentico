# 03: Conversas diretas na barra lateral

**Status:** em andamento

**O que construir:** a seção Conversas diretas da barra lateral mostra as Conversas diretas da
Pessoa que têm Mensagem, com a Conversa consigo mesma em primeiro e as outras em ordem de nome. A
Conversa direta aberta e ainda vazia aparece enquanto está aberta e some quando a Pessoa sai dela,
sem deixar rastro para ninguém. Depois da primeira Mensagem, a outra Pessoa vê a Conversa direta na
barra lateral ao recarregar.

Fonte: PRD da F04, H2 e H3; spec da F04, "Rotas da API do chat" (`GET /v1/direct-conversations` e
lista da barra lateral) e "BFF e telas" (Barra lateral).

**Decisões consumidas de outras tarefas:**
- A forma da Conversa direta na API (`counterpart`, `is_self`): tarefa 02.
- O microtexto "(você)" e o frame da barra lateral: tarefa 01.

**Bloqueada por:** 02 (Abrir uma Conversa direta pela busca)

- [ ] **CA1** · `GET /v1/direct-conversations` traz só as Conversas diretas da Pessoa com ao menos
  uma Mensagem, cada uma com `id`, `is_self` e `counterpart`. A Conversa consigo mesma vem
  primeiro, depois as outras pela ordem de nome da outra Pessoa, a mesma da lista de Participantes
  da F03, com o @usuário como desempate. Provado por e2e, com o snapshot do contrato atualizado.
- [ ] **CA2** · A Conversa direta vazia não aparece na lista de nenhuma das duas Pessoas, e aparece
  na das duas depois da primeira Mensagem. Provado por e2e.
- [ ] **CA3** · A seção mostra as linhas na ordem da API, cada uma com o avatar e o nome da outra
  Pessoa, com "(você)" na Conversa consigo mesma e a linha da Conversa aberta destacada.
- [ ] **CA4** · A Conversa direta aberta que não está na lista aparece na posição da ordem enquanto
  estiver aberta e some ao sair dela. Depois da primeira Mensagem, a página é revalidada, e a linha
  passa a vir da API.
- [ ] **CA5** · A suíte do Playwright cobre: abrir e sair sem escrever, com a linha sumindo;
  escrever e a outra Pessoa ver a Conversa direta na barra lateral ao entrar, com a Mensagem; a
  Conversa consigo mesma em primeiro, com "(você)".
- [ ] **CA6** · O LLD é atualizado pela skill `lld`: a rota da lista entra em "Interfaces", e a
  tabela de telas ganha a seção Conversas diretas da barra lateral.
- [ ] **CA7** · Registro na pasta desta tarefa: a validação visual da seção com Conversas diretas,
  com a Conversa consigo mesma e com a linha destacada, nos dois temas.
