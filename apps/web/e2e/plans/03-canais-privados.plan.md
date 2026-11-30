# Canais privados (F03): plano de testes e2e

Plano de testes e2e da F03 (`apps/web/AGENTS.md`, "Testes de ponta a ponta"). A spec da F03
(`docs/funcionalidades/03-canais-privados/spec.md`, "Decisões de teste") é dona do que é coberto;
este plano é dono dos passos de cada cenário. Cada tarefa de tela acrescenta os cenários dela.

**Seed:** `e2e/seed.spec.ts`

**Fixtures:** as da F02 (`e2e/plans/02-canais-publicos.plan.md`), e mais:
- `privateChannel`: uma função que cria um Canal privado com nome único `e2e-privado-<id>`, de que
  só as Pessoas passadas participam, gravado direto no banco e apagado ao fim.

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
