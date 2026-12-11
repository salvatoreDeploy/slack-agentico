# Conversas diretas e perfis (F04): plano de testes e2e

Plano de testes e2e da F04 (`apps/web/AGENTS.md`, "Testes de ponta a ponta"). A spec da F04
(`docs/funcionalidades/04-conversas-diretas-e-perfis/spec.md`, "Decisões de teste") é dona do que
é coberto; este plano é dono dos passos de cada cenário. Cada tarefa de tela acrescenta os cenários
dela.

**Seed:** `e2e/seed.spec.ts`

**Fixtures:** as da F02 e da F03 (`e2e/plans/02-canais-publicos.plan.md` e
`e2e/plans/03-canais-privados.plan.md`), e mais:
- `directConversation`: uma função que abre, direto no banco, a Conversa direta entre as duas
  Pessoas passadas, ou a de uma Pessoa consigo mesma, com o `direct_key` e as participações da API
  do chat. A limpeza das Pessoas apaga as Conversas diretas cujo `direct_key` tem o id delas, também
  as abertas pela tela.
- `openNewConversation`, `searchConversation` e `conversationResult`: abrem "Nova conversa" pela
  seção Conversas diretas e buscam uma Pessoa pelo @usuário, que é único entre os testes em
  paralelo.
- `expectDirectConversation`, `directComposerOf` e `directHistoryOf`: conferem a Conversa direta
  pronta (o endereço, o cabeçalho e o título) e acham o campo de Mensagem e o histórico dela.
- `routeNewConversationActions`: intercepta as Server Actions da busca e da abertura, separadas pelo
  corpo da chamada (o da busca leva a Conversa nula entre os argumentos).
- `directConversationsSection` e `directConversationLink`: acham a seção Conversas diretas da barra
  lateral e a linha de uma Pessoa nela, pelo nome, com "(você)" na própria.

## 1. Abrir uma Conversa direta pela busca (F04-T02)

### 1.1 abrir-pela-busca

**File:** `e2e/04-conversas-diretas-e-perfis/abrir-pela-busca.spec.ts`

Steps:
1. Abrir "Nova conversa" pelo botão da seção Conversas diretas.
2. Buscar a `person` pelo @usuário e, depois, a `otherPerson`.
3. Clicar no resultado da `otherPerson`.
4. Escrever uma Mensagem no campo, apertar Enter e recarregar a página depois da confirmação.

Expected: no passo 1, a descrição "Escolha alguém para conversar em particular.", só a instrução
"Busque por nome ou @usuário" e nenhuma lista; no passo 2, a `person` com "(você)" e a
`otherPerson` sem; no passo 3, o diálogo fechado, `/conversas/<id>` com o cabeçalho da
`otherPerson` (nome e @usuário), o título com o nome dela, o começo da Conversa direta com o texto
do frame e o foco em "Mensagem para Bruno"; no passo 4, a Mensagem no histórico, antes e depois de
recarregar.

### 1.2 abrir-pelo-teclado

**File:** `e2e/04-conversas-diretas-e-perfis/abrir-pelo-teclado.spec.ts`

Steps:
1. Levar o foco a "Nova conversa" com Tab e apertar Enter.
2. Digitar o @usuário da `otherPerson` e apertar a seta para baixo.
3. Apertar Enter.

Expected: no passo 1, o foco na busca; no passo 2, o resultado marcado como selecionado; no passo 3,
a Conversa direta com a `otherPerson`, o diálogo fechado e o foco no campo de Mensagem.

### 1.3 abrir-de-novo-cai-na-mesma

**File:** `e2e/04-conversas-diretas-e-perfis/abrir-de-novo-cai-na-mesma.spec.ts`

Steps:
1. Abrir, pela fixture `directConversation`, a Conversa direta da `otherPerson` com a `person`, e
   gravar nela uma Mensagem da `otherPerson`.
2. Com a Sessão da `person`, abrir "Nova conversa", buscar a `otherPerson` e escolhê-la.

Expected: o endereço com o id da Conversa direta do passo 1, e a Mensagem gravada no histórico.

### 1.4 conversa-consigo-mesma

**File:** `e2e/04-conversas-diretas-e-perfis/conversa-consigo-mesma.spec.ts`

Steps:
1. Abrir "Nova conversa", buscar a `person` e escolhê-la.

Expected: o resultado com "(você)"; o cabeçalho "Ana Teste (você)" com o @usuário; o começo com
"Este é o seu espaço. Escreva notas e rascunhos que só você vê."; o foco em "Mensagem para você".

### 1.5 terceira-pessoa-ve-nao-encontrada

**File:** `e2e/04-conversas-diretas-e-perfis/terceira-pessoa-ve-nao-encontrada.spec.ts`

Steps:
1. Abrir, pela fixture `directConversation`, a Conversa direta entre a `otherPerson` e a
   `extraPerson`.
2. Com a Sessão da `person`, abrir `/conversas/<id>` e, depois, `/canais/<id>`.

Expected: nos dois endereços, o estado "Conversa não encontrada" dentro da casca.

### 1.6 endereco-do-tipo-errado-redireciona

**File:** `e2e/04-conversas-diretas-e-perfis/endereco-do-tipo-errado-redireciona.spec.ts`

Steps:
1. Abrir, pela fixture `directConversation`, a Conversa direta da `person` com a `otherPerson`.
2. Abrir `/canais/<id da Conversa direta>`.
3. Abrir `/conversas/<id do testChannel>`.

Expected: no passo 2, `/conversas/<id>` com a Conversa direta; no passo 3, `/canais/<id>` com o
Canal.

### 1.7 nova-conversa-ninguem-encontrado

**File:** `e2e/04-conversas-diretas-e-perfis/nova-conversa-ninguem-encontrado.spec.ts`

Steps:
1. Abrir "Nova conversa" e digitar um termo que não casa com ninguém.

Expected: o status "Ninguém encontrado com esse nome ou @usuário." e nenhuma lista.

### 1.8 nova-conversa-falha-ao-abrir

**File:** `e2e/04-conversas-diretas-e-perfis/nova-conversa-falha-ao-abrir.spec.ts`

Steps:
1. Fazer a Server Action de abrir falhar pelo `page.route`, deixando a busca passar.
2. Abrir "Nova conversa", buscar a `otherPerson` e escolhê-la.
3. Digitar outro termo e buscar a `otherPerson` de novo.
4. Liberar a Server Action e escolher de novo.

Expected: no passo 2, o alerta "Não foi possível abrir a conversa. Tente de novo.", o diálogo aberto
e o endereço sem mudar; no passo 3, o alerta some; no passo 4, a Conversa direta com a
`otherPerson`.

### 1.9 acessibilidade-conversa-direta

**File:** `e2e/04-conversas-diretas-e-perfis/acessibilidade-conversa-direta.spec.ts`

Steps:
1. Abrir, pela fixture, a Conversa direta da `person` com a `otherPerson`, com uma Mensagem gravada.
2. Abrir o endereço dela e rodar o axe-core.

Expected: nenhuma violação.

### 1.10 acessibilidade-dialogo-nova-conversa

**File:** `e2e/04-conversas-diretas-e-perfis/acessibilidade-dialogo-nova-conversa.spec.ts`

Steps:
1. Abrir "Nova conversa", buscar a `person` e rodar o axe-core com o resultado na tela.

Expected: nenhuma violação.

## 2. Conversas diretas na barra lateral (F04-T03)

### 2.1 barra-lateral-na-ordem

**File:** `e2e/04-conversas-diretas-e-perfis/barra-lateral-na-ordem.spec.ts`

Steps:
1. Abrir, pela fixture `directConversation`, as Conversas diretas da `person` com a `extraPerson`,
   consigo mesma e com a `otherPerson`, e gravar uma Mensagem em cada uma.
2. Abrir o endereço da Conversa direta com a `otherPerson`.

Expected: na seção Conversas diretas, as linhas "Ana Teste (você)", "Bruno Outro" e "Carla Extra",
nessa ordem; a de Bruno com `aria-current="page"` e a própria sem; "Nova conversa" no último item da
seção.

### 2.2 sair-sem-escrever-some-da-barra-lateral

**File:** `e2e/04-conversas-diretas-e-perfis/sair-sem-escrever-some-da-barra-lateral.spec.ts`

Steps:
1. Abrir "Nova conversa", buscar a `otherPerson` e escolhê-la.
2. Clicar em "geral" na seção Canais.

Expected: no passo 1, a linha da `otherPerson` na seção, com `aria-current="page"`; no passo 2, o
`#geral` aberto e a linha fora da seção.

### 2.3 escrever-e-a-outra-pessoa-ve

**File:** `e2e/04-conversas-diretas-e-perfis/escrever-e-a-outra-pessoa-ve.spec.ts`

Steps:
1. Abrir "Nova conversa", buscar a `otherPerson`, escolhê-la e enviar a primeira Mensagem.
2. Depois da confirmação, clicar em "geral" na seção Canais.
3. Num contexto novo do navegador, entrar com a `otherPerson` e clicar na linha da `person` na seção
   Conversas diretas.

Expected: no passo 2, a linha da `otherPerson` ainda na seção; no passo 3, a linha "Ana Teste" na
seção da `otherPerson` e, depois do clique, a Conversa direta com a Mensagem no histórico.
