# Canais privados (F03): plano de testes e2e

Plano de testes e2e da F03 (`apps/web/AGENTS.md`, "Testes de ponta a ponta"). A spec da F03
(`docs/funcionalidades/03-canais-privados/spec.md`, "Decisões de teste") é dona do que é coberto;
este plano é dono dos passos de cada cenário. Cada tarefa de tela acrescenta os cenários dela.

**Seed:** `e2e/seed.spec.ts`

**Fixtures:** as da F02 (`e2e/plans/02-canais-publicos.plan.md`), e mais:
- `privateChannel`: uma função que cria um Canal privado com nome único `e2e-privado-<id>`, de que
  só as Pessoas passadas participam, gravado direto no banco e apagado ao fim.
- `extraPerson`: uma terceira Pessoa, "Carla Extra", que o teste pode apagar no meio do cenário com
  `removePerson`.
- `insertInviteNotice`: grava o Aviso no histórico de um Convite direto no banco, com a data
  opcional.
- `openInvite`, `inviteSearch`, `inviteResults` e `choosePerson`: abrem o diálogo de Convite pela
  lista de Participantes, buscam e escolhem uma Pessoa pelo @usuário, que é único entre os testes
  em paralelo.
- `routeInviteActions`: intercepta as Server Actions da busca e do Convite, separadas pelo corpo da
  chamada (o do Convite leva a lista de ids).

## 1. Criar Canal privado (F03-T02)

### 1.1 criar-canal-privado

**File:** `e2e/03-canais-privados/criar-canal-privado.spec.ts`

Steps:
1. Abrir "Criar canal" pela barra lateral.
2. Preencher o nome da fixture `createdChannelName`, ligar "Tornar privado" e clicar em "Criar
   canal".
3. Clicar em "Pular" no diálogo de Convite que abre em seguida (F03-T06).

Expected: no passo 1, o Switch "Tornar privado" desligado, com a explicação "Só pessoas convidadas
veem e participam de um canal privado."; no passo 3, a página do Canal novo, a linha dele
selecionada na barra lateral com o cadeado ("Canal privado" no nome acessível), o cadeado no
cabeçalho e o `#geral` ainda na lista.

### 1.2 criar-canal-privado-pelo-teclado

**File:** `e2e/03-canais-privados/criar-canal-privado-pelo-teclado.spec.ts`

Steps:
1. Levar o foco a "Adicionar canal" com Tab e apertar Enter.
2. Digitar o nome, levar o foco ao Switch com Tab e apertar Espaço.
3. Levar o foco a "Criar canal" com Tab e apertar Enter.
4. No diálogo de Convite que abre em seguida, levar o foco a "Pular" com Tab e apertar Enter
   (F03-T06).

Expected: no passo 2, o Switch ligado; no passo 3, o foco no campo de busca do Convite; no passo 4,
o diálogo fechado, o endereço sem o `?convidar=1`, a página do Canal novo, com a linha privada na
barra lateral, e o foco no campo de Mensagem.

### 1.3 canal-privado-invisivel-para-quem-nao-participa

**File:** `e2e/03-canais-privados/canal-privado-invisivel-para-quem-nao-participa.spec.ts`

Steps:
1. Criar, pela fixture `privateChannel`, um Canal privado só da `otherPerson`.
2. Com a Sessão da `person`, abrir o endereço dele.

Expected: a Conversa não encontrada, e o nome do Canal fora da barra lateral.

## 2. Participantes do Canal privado (F03-T03)

### 2.1 ver-participantes

**File:** `e2e/03-canais-privados/ver-participantes.spec.ts`

Steps:
1. Criar, pela fixture `privateChannel`, um Canal privado da `person` e da `otherPerson`, e abri-lo.
2. Clicar no botão da contagem, no cabeçalho.
3. Rodar o `@axe-core/playwright` com o diálogo aberto.

Expected: no passo 1, o botão "2 participantes", com o número 2; no passo 2, o diálogo
"Participantes de #<nome>", com "Ana Teste (você)" e "Bruno Outro", nessa ordem e com o @usuário,
e o botão "Convidar pessoas" (sem ele até a F03-T05); no passo 3, nenhuma violação.

### 2.2 ver-participantes-pelo-teclado

**File:** `e2e/03-canais-privados/ver-participantes-pelo-teclado.spec.ts`

Steps:
1. Abrir o Canal privado da fixture e levar o foco ao botão da contagem com Tab.
2. Apertar Enter.
3. Apertar Esc.

Expected: no passo 2, o diálogo aberto; no passo 3, o diálogo fechado e o foco de volta no botão da
contagem.

### 2.3 canal-publico-sem-contagem

**File:** `e2e/03-canais-privados/canal-publico-sem-contagem.spec.ts`

Steps:
1. Abrir o Canal da fixture `testChannel`.

Expected: o cabeçalho sem o botão da contagem de Participantes.

## 3. Aviso no histórico (F03-T04)

### 3.1 aviso-no-historico

**File:** `e2e/03-canais-privados/aviso-no-historico.spec.ts`

Steps:
1. Criar, pela fixture `privateChannel`, um Canal privado da `person`, da `otherPerson` e da
   `extraPerson`, com uma Mensagem de ontem, um Aviso de hoje (a `person` convidou as outras duas) e
   uma Mensagem depois dele.
2. Abrir o Canal.
3. Rodar o `@axe-core/playwright`.

Expected: no passo 2, o histórico com a Mensagem de ontem, o separador "Hoje", o Aviso
"@<person> convidou @<otherPerson> e @<extraPerson>" numa linha só com esse texto, sem autor, e a
Mensagem depois do Convite; no passo 3, nenhuma violação.

### 3.2 aviso-com-pessoa-apagada

**File:** `e2e/03-canais-privados/aviso-com-pessoa-apagada.spec.ts`

Steps:
1. Criar um Canal privado da `person` e da `extraPerson`, com o Aviso de que a `person` convidou a
   `extraPerson`.
2. Apagar a `extraPerson` com `removePerson` e abrir o Canal.

Expected: o Aviso "@<person> convidou alguém".

## 4. Convidar pela lista de Participantes (F03-T05)

### 4.1 convidar-pela-lista

**File:** `e2e/03-canais-privados/convidar-pela-lista.spec.ts`

Steps:
1. Criar um Canal privado só da `person` e abri-lo.
2. Abrir a lista pela contagem e clicar em "Convidar pessoas".
3. Buscar o @usuário da própria `person` e clicar no resultado.
4. Escolher a `otherPerson` e a `extraPerson`, tirar a ficha da `extraPerson` e escolhê-la de novo.
5. Clicar em "Convidar".

Expected: no passo 1, o botão "1 participante"; no passo 2, o diálogo "Convidar pessoas para
#<nome>", com "Quem você convidar vê todo o histórico do canal." e o foco no campo de busca; no
passo 3, o resultado com "Participante", `aria-disabled`, sem ficha; no passo 4, as fichas com
"Tirar <nome>"; no passo 5, o diálogo fechado, o foco no botão da contagem, que passa a "3
participantes", e o Aviso "@<person> convidou @<otherPerson> e @<extraPerson>" no histórico.

### 4.2 convidar-busca-espera-e-descarta

**File:** `e2e/03-canais-privados/convidar-busca-espera-e-descarta.spec.ts`

Steps, no primeiro caso:
1. Abrir o diálogo de Convite e contar as chamadas da Server Action da busca.
2. Digitar o @usuário da `otherPerson` tecla a tecla, a cada 30 ms.

Expected: o resultado da `otherPerson` e uma chamada só, com o termo inteiro.

Steps, no segundo caso:
1. Abrir o diálogo de Convite, segurando a primeira chamada da busca.
2. Buscar o @usuário da `otherPerson` e, com essa busca presa, um termo que não casa com ninguém.
3. Soltar a primeira chamada.

Expected: "Ninguém encontrado com esse nome ou @usuário." e nenhum resultado, mesmo depois de a
resposta antiga chegar.

### 4.3 convidar-ninguem-encontrado

**File:** `e2e/03-canais-privados/convidar-ninguem-encontrado.spec.ts`

Steps:
1. Abrir o diálogo de Convite e buscar um termo que não casa com ninguém.

Expected: "Ninguém encontrado com esse nome ou @usuário." e a lista de resultados escondida.

### 4.4 convidar-falha-ao-convidar

**File:** `e2e/03-canais-privados/convidar-falha-ao-convidar.spec.ts`

Steps:
1. Abrir o diálogo de Convite e escolher a `otherPerson`.
2. Segurar a Server Action do Convite e clicar em "Convidar".
3. Soltar a chamada, que é abortada.

Expected: no passo 2, "Convidar" com `aria-busy`; no passo 3, "Não foi possível convidar as
pessoas. Tente de novo.", o botão livre e a ficha da `otherPerson` mantida.

### 4.5 pessoa-convidada-ve-o-canal

**File:** `e2e/03-canais-privados/pessoa-convidada-ve-o-canal.spec.ts`

Steps:
1. Criar um Canal privado só da `person`, com uma Mensagem dela.
2. Convidar a `otherPerson` pela tela.
3. Entrar como a `otherPerson` em outro navegador e abrir o Canal pela barra lateral.

Expected: no passo 3, o Canal na barra lateral, e o histórico com a Mensagem anterior e o Aviso.

### 4.6 convidar-pelo-teclado

**File:** `e2e/03-canais-privados/convidar-pelo-teclado.spec.ts`

Steps:
1. Tab até a contagem e Enter; Tab até "Convidar pessoas" e Enter.
2. Para a `otherPerson` e a `extraPerson`: digitar o @usuário, Seta para baixo e Enter.
3. Tab até "Tirar <extraPerson>" e Enter.
4. Tab até "Convidar" e Enter.
5. Enter na contagem, Tab até "Convidar pessoas", Enter, e Esc.

Expected: no passo 1, o foco no campo de busca; no passo 2, as duas fichas; no passo 3, só a ficha
da `otherPerson`; no passo 4, o diálogo fechado, o foco na contagem e o Aviso com a `otherPerson`;
no passo 5, o diálogo fechado e o foco de volta à contagem.

### 4.7 acessibilidade-dialogo-convidar

**File:** `e2e/03-canais-privados/acessibilidade-dialogo-convidar.spec.ts`

Steps:
1. Abrir o diálogo de Convite, escolher a `otherPerson` e buscar o @usuário da `person`.
2. Rodar o `@axe-core/playwright`.

Expected: no passo 2, nenhuma violação, com a ficha e o resultado "Participante" na tela.

## 5. Convidar logo depois de criar (F03-T06)

### 5.1 criar-e-convidar

**File:** `e2e/03-canais-privados/criar-e-convidar.spec.ts`

Steps:
1. Criar um Canal privado pela tela, com o nome da fixture `createdChannelName`.
2. No diálogo de Convite que abre em seguida, escolher a `otherPerson` e clicar em "Convidar".

Expected: no passo 1, o endereço com `?convidar=1` e o diálogo "Convidar pessoas para #<nome>",
com "Só quem está no canal vê as mensagens dele.", sem o aviso de histórico, e com "Pular" no lugar
de "Cancelar"; no passo 2, o diálogo fechado, o endereço sem o parâmetro, a contagem "2
participantes" e o Aviso "@<person> convidou @<otherPerson>" como único item do histórico, logo
depois do começo do Canal.

### 5.2 criar-e-pular

**File:** `e2e/03-canais-privados/criar-e-pular.spec.ts`

Steps:
1. Criar um Canal privado pela tela.
2. Clicar em "Pular" no diálogo de Convite.

Expected: no passo 2, o diálogo fechado, o endereço sem o parâmetro, a contagem "1 participante" e
o histórico sem nenhum item.
