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

## 1. Criar Canal privado (F03-T02)

### 1.1 criar-canal-privado

**File:** `e2e/03-canais-privados/criar-canal-privado.spec.ts`

Steps:
1. Abrir "Criar canal" pela barra lateral.
2. Preencher o nome da fixture `createdChannelName`, ligar "Tornar privado" e clicar em "Criar
   canal".

Expected: no passo 1, o Switch "Tornar privado" desligado, com a explicação "Só pessoas convidadas
veem e participam de um canal privado."; no passo 2, a página do Canal novo, a linha dele
selecionada na barra lateral com o cadeado ("Canal privado" no nome acessível), o cadeado no
cabeçalho e o `#geral` ainda na lista.

### 1.2 criar-canal-privado-pelo-teclado

**File:** `e2e/03-canais-privados/criar-canal-privado-pelo-teclado.spec.ts`

Steps:
1. Levar o foco a "Adicionar canal" com Tab e apertar Enter.
2. Digitar o nome, levar o foco ao Switch com Tab e apertar Espaço.
3. Levar o foco a "Criar canal" com Tab e apertar Enter.

Expected: no passo 2, o Switch ligado; no passo 3, a página do Canal novo, com a linha privada na
barra lateral.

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
sem o botão "Convidar pessoas"; no passo 3, nenhuma violação.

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
