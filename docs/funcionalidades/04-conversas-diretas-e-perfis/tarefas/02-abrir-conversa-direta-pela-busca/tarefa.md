# 02: Abrir uma Conversa direta pela busca

**Status:** em andamento

**O que construir:** a Pessoa usa o botão da seção Conversas diretas da barra lateral, busca alguém
por nome ou @usuário no diálogo "Nova conversa", escolhe e cai na Conversa direta com essa Pessoa,
nova ou já existente, onde lê e escreve Mensagens como num Canal. Ela também abre a Conversa direta
consigo mesma. Uma terceira Pessoa não acessa a Conversa direta, e o endereço de um tipo de
Conversa aberto como o outro leva ao endereço certo. As linhas da seção na barra lateral ficam com
a tarefa 03.

Fonte: PRD da F04, H1, H2 e H3; spec da F04, histórias 6 e 7, "Conversas e participação", "Busca
de Pessoas e perfil", "Rotas da API do chat" (`POST /v1/direct-conversations`,
`GET /v1/conversations/:id` e `GET /v1/people`) e "BFF e telas" (Endereço, Chamadas, "Nova
conversa" e Conversa direta); ADR 0024 e ADR 0025.

**Decisões consumidas de outras tarefas:**
- Os nomes dos frames e o microtexto de "Nova conversa" e da Conversa direta: tarefa 01.

**Bloqueada por:** 01 (Design da F04 no Pencil)

- [ ] **CA1** · A migração acrescenta `direct_conversation` ao enum do tipo da Conversa e a coluna
  `direct_key`, exigida só na Conversa direta por um `CHECK` e única por um índice parcial.
- [ ] **CA2** · `POST /v1/direct-conversations` com `person_id` encontra ou cria a Conversa direta
  e grava a participação das duas Pessoas, ou uma só na Conversa consigo mesma. Abrir de novo, por
  qualquer uma das duas, e dois pedidos simultâneos devolvem a mesma Conversa, e o banco tem uma
  só. O `person_id` malformado responde 400, e o de uma Pessoa que não existe responde 404. Provado
  por e2e.
- [ ] **CA3** · `GET /v1/conversations/:id` da Conversa direta traz `type`, `is_self` e
  `counterpart` (`{ id, name, username }`). A Conversa, o histórico e o envio respondem 404 com o
  mesmo corpo para uma terceira Pessoa e para um id que não existe. Provado por e2e.
- [ ] **CA4** · `GET /v1/people?q=` sem `conversation_id` busca no Workspace todo, com a comparação,
  o limite e a ordem da F03, inclui a própria Pessoa e devolve `is_participant: null`. Com a
  Conversa, os testes da F03 continuam passando. Provado por e2e, com o snapshot do contrato
  atualizado.
- [ ] **CA5** · A seção Conversas diretas, abaixo de Canais, tem o botão que abre "Nova conversa".
  O diálogo segue os frames: a instrução antes de digitar, os resultados com "(você)" na própria
  Pessoa, Ninguém encontrado, Abrindo e Falha ao abrir. Escolher leva a `/conversas/<id>` com o
  foco no campo de Mensagem.
- [ ] **CA6** · A página `/conversas/<id>` tem o cabeçalho com o avatar, o nome e o @usuário da
  outra Pessoa, o estado vazio da Conversa direta e o da Conversa consigo mesma, e as Mensagens da
  F02. A página do Canal com o id de uma Conversa direta, e a da Conversa direta com o id de um
  Canal, redirecionam para o endereço certo.
- [ ] **CA7** · A suíte do Playwright cobre: buscar e abrir a Conversa direta, inclusive só pelo
  teclado; abrir de novo pela busca e cair na mesma; a Conversa consigo mesma; a terceira Pessoa
  com a Conversa não encontrada; o redirecionamento do tipo errado; Ninguém encontrado e a falha ao
  abrir, com a Server Action bloqueada pelo `page.route`; e o axe na Conversa direta e no diálogo
  com resultados. A fixture de Conversa direta, entre as Pessoas escolhidas pelo teste, entra no
  `e2e/fixtures.ts`, e o plano de testes e2e ganha o arquivo da F04.
- [ ] **CA8** · O LLD é atualizado pela skill `lld`: a pendência da conferência na Conversa direta
  sai, o tipo e o `direct_key` entram em "Dados", e as rotas desta tarefa e a `/conversas/<id>`
  entram em "Interfaces".
- [ ] **CA9** · Registro na pasta desta tarefa: a validação visual de "Nova conversa", do cabeçalho
  e dos dois estados vazios, nos dois temas.
