# Tempo real (F05): plano de testes e2e

Plano de testes e2e da F05 (`apps/web/AGENTS.md`, "Testes de ponta a ponta"). A spec da F05
(`docs/funcionalidades/05-tempo-real/spec.md`, "Decisões de teste") é dona do que é coberto; este
plano é dono dos passos de cada cenário. Cada tarefa de tela acrescenta os cenários dela.

**Seed:** `e2e/seed.spec.ts`

**Fixtures:** as da F02 à F04 (`e2e/plans/02-canais-publicos.plan.md` a
`e2e/plans/04-conversas-diretas-e-perfis.plan.md`).

## 1. Leituras no cache do SWR

### 1.1 abre-a-conversa-sem-leitura-a-mais

**File:** `e2e/05-tempo-real/abre-a-conversa-sem-leitura-a-mais.spec.ts`

Steps:
1. Bloquear o tempo real da página, porque a primeira conexão revalida as listas, e gravar uma
   Mensagem no Canal da fixture.
2. Com Sessão, passar a registrar as chamadas de Server Action (o `POST` com o cabeçalho
   `next-action`).
3. Abrir o Canal pelo endereço e esperar a rede ficar parada.

Expected: o histórico mostra a Mensagem, a barra lateral mostra o Canal, e nenhuma Server Action
foi chamada: o Histórico e as listas da barra lateral vêm dos Server Components, como dados
iniciais do cache.

## 2. Mensagens na hora

As fixtures `realtimeOf`, `frameWith` e `collectRealtimePayloads` esperam a conexão do tempo real
da página, um quadro com um texto e o que o tempo real entregou à página.

### 2.1 mensagem-de-outra-pessoa-sem-recarregar

**File:** `e2e/05-tempo-real/mensagem-de-outra-pessoa-sem-recarregar.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa.
2. Num segundo contexto, entrar como a outra Pessoa, abrir o Canal e esperar o tempo real dela.
3. Abrir o Canal na página da Pessoa e passar a registrar as Server Actions da outra Pessoa.
4. Enviar uma Mensagem pela página da Pessoa.

Expected: a Mensagem aparece no Histórico da outra Pessoa sem recarregar e sem nenhuma Server
Action na página dela.

### 2.2 propria-mensagem-uma-vez-na-outra-aba

**File:** `e2e/05-tempo-real/propria-mensagem-uma-vez-na-outra-aba.spec.ts`

Steps:
1. Criar um Canal privado só com a Pessoa e abri-lo em duas páginas do mesmo contexto, esperando o
   tempo real de cada uma.
2. Na página que envia, segurar a resposta do envio até o evento da mesma Mensagem chegar a ela.
3. Enviar uma Mensagem e esperar a resposta seguir.

Expected: nas duas páginas, a Mensagem aparece uma vez só, sem "Enviando" (`aria-busy`).

### 2.3 fora-do-canal-privado-nao-recebe

**File:** `e2e/05-tempo-real/fora-do-canal-privado-nao-recebe.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa, e outro com a Pessoa e a terceira Pessoa.
2. Abrir o primeiro Canal na página da outra Pessoa, com o tempo real pronto.
3. Num terceiro contexto, passar a juntar o que o tempo real entrega, entrar como a terceira Pessoa
   e esperar o tempo real dela.
4. Enviar uma Mensagem no primeiro Canal pela página da Pessoa.
5. Enviar a Mensagem seguinte no Canal da terceira Pessoa e esperar o quadro dela chegar.

Expected: a outra Pessoa vê a primeira Mensagem, e nada do que chegou à terceira Pessoa, nos quadros
do WebSocket e nas respostas do polling, traz o texto dela.

## 3. Fim da Sessão

### 3.1 sair-leva-a-outra-aba-a-entrar

**File:** `e2e/05-tempo-real/sair-leva-a-outra-aba-a-entrar.spec.ts`

Steps:
1. Criar um Canal privado só com a Pessoa e abri-lo em duas páginas do mesmo contexto, esperando o
   tempo real da outra página.
2. Sair pelo menu do usuário na primeira página.

Expected: a primeira página vai a Entrar sem `voltar`, e a outra, sem nenhuma ação nela, vai a
Entrar com o Canal no `voltar`.

### 3.2 conexao-recusada-leva-a-entrar

**File:** `e2e/05-tempo-real/conexao-recusada-leva-a-entrar.spec.ts`

Steps:
1. Bloquear o tempo real da página e abrir um Canal privado só com a Pessoa.
2. Apagar as Sessões da Pessoa no banco e desbloquear o tempo real.

Expected: a reconexão é recusada com `unauthenticated`, e a página vai a Entrar com o Canal no
`voltar`.

## 4. Barra lateral e Convite na hora

### 4.1 barra-lateral-na-hora

**File:** `e2e/05-tempo-real/barra-lateral-na-hora.spec.ts`

#### o Canal público criado aparece na barra lateral da outra Pessoa

Steps:
1. Num segundo contexto, entrar como a outra Pessoa e esperar o tempo real dela.
2. Criar um Canal público pelo diálogo "Criar canal" na página da Pessoa.

Expected: o Canal aparece uma vez na seção Canais da outra Pessoa, sem recarregar, e a seção segue
na ordem de nome, byte a byte.

#### o Canal privado aparece para quem foi convidado, com o Histórico

Steps:
1. Criar um Canal privado só com a Pessoa, com uma Mensagem gravada antes do Convite.
2. Num segundo contexto, entrar como a outra Pessoa e esperar o tempo real dela.
3. Abrir o Canal na página da Pessoa e convidar a outra Pessoa pela lista de Participantes.

Expected: o Canal aparece na barra lateral da outra Pessoa, sem recarregar, e ao abri-lo o
Histórico mostra a Mensagem anterior e o Aviso do Convite.

#### a Conversa direta aparece para a outra Pessoa depois da primeira Mensagem

Steps:
1. Gravar Conversas diretas com Mensagem da outra Pessoa consigo mesma e com a terceira Pessoa.
2. Num segundo contexto, entrar como a outra Pessoa e esperar o tempo real dela.
3. Na página da Pessoa, abrir a Conversa direta com a outra Pessoa por "Nova conversa" e enviar a
   primeira Mensagem.

Expected: a barra lateral da outra Pessoa passa a ter a Conversa com a Pessoa entre a consigo mesma
e a com a terceira Pessoa, sem recarregar; na página da Pessoa, a Mensagem sai de "Enviando" e a
linha da Conversa segue destacada.

### 4.2 convite-na-hora

**File:** `e2e/05-tempo-real/convite-na-hora.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa.
2. Num segundo contexto, entrar como a outra Pessoa, abrir o Canal e esperar o tempo real dela.
3. Abrir o Canal na página da Pessoa e convidar a terceira Pessoa pela lista de Participantes.

Expected: na página da outra Pessoa, a contagem passa a "3 participantes" e o Aviso aparece uma vez,
sem recarregar; na da Pessoa, a contagem também é 3 e o Aviso aparece uma vez só.

## 5. Queda e reconexão

A queda é cortada pelo `controlNetwork` dos fixtures: a rede sai do ar e o WebSocket aberto fecha na
hora, porque o `setOffline` sozinho não fecha a conexão já aberta.

### 5.1 primeira-conexao-revalida

**File:** `e2e/05-tempo-real/primeira-conexao-revalida.spec.ts`

Steps:
1. Bloquear o tempo real da página e abrir um Canal privado só com a Pessoa.
2. Escrever um texto no campo de Mensagem, sem enviar.
3. Gravar no banco uma Mensagem no Canal e a participação da outra Pessoa.
4. Desbloquear o tempo real.

Expected: quando a conexão abre, a Mensagem aparece no Histórico, a contagem passa a
"2 participantes" e o texto do campo de Mensagem fica.

### 5.2 queda-e-volta-da-rede

**File:** `e2e/05-tempo-real/queda-e-volta-da-rede.spec.ts`

#### a faixa de conexão aparece depois de 2 segundos de queda, sem mover o foco, e some ao reconectar

Steps:
1. Abrir um Canal privado só com a Pessoa, esperar o tempo real e pôr o foco no campo de Mensagem.
2. Cortar a rede.
3. Enviar uma Mensagem durante a queda.
4. Devolver a rede.

Expected: a faixa "Sem conexão. Tentando reconectar…" não aparece logo, aparece depois de 2 segundos
de queda e o foco fica no campo de Mensagem; a Mensagem enviada fica não enviada, com "Tentar de
novo"; depois da volta da rede, a faixa some.

#### a Mensagem enviada durante a queda aparece uma vez quando a rede volta

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa.
2. Num segundo contexto, entrar como a outra Pessoa, abrir o Canal e esperar o tempo real dela.
3. Cortar a rede da outra Pessoa e esperar a faixa de conexão.
4. Na página da Pessoa, enviar uma Mensagem no Canal.
5. Devolver a rede da outra Pessoa.

Expected: a faixa some e a Mensagem aparece uma vez só no Histórico da outra Pessoa, sem recarregar.

### 5.3 acessibilidade-faixa-de-conexao

**File:** `e2e/05-tempo-real/acessibilidade-faixa-de-conexao.spec.ts`

Steps:
1. Bloquear o tempo real da página e abrir o Canal de teste.
2. Esperar a faixa de conexão.

Expected: a página com a faixa não tem violações do axe-core.

## 6. Aviso de digitando

Cada cenário abre a Conversa em todas as páginas e espera o tempo real delas antes de escrever.

### 6.1 digitando-aparece-e-some-ao-enviar

**File:** `e2e/05-tempo-real/digitando-aparece-e-some-ao-enviar.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa.
2. Num segundo contexto, entrar como a outra Pessoa e abrir o Canal.
3. Abrir o Canal na página da Pessoa e escrever no campo de Mensagem, sem enviar.
4. Enviar a Mensagem.

Expected: a linha do Aviso de digitando da outra Pessoa mostra "<nome da Pessoa> está digitando…"
e fica vazia depois do envio.

### 6.2 digitando-duas-pessoas

**File:** `e2e/05-tempo-real/digitando-duas-pessoas.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa, a outra Pessoa e a terceira Pessoa.
2. Em dois contextos, entrar como a outra Pessoa e como a terceira e abrir o Canal.
3. Abrir o Canal na página da Pessoa.
4. Escrever no campo da outra Pessoa e, com o aviso dela na tela, no da terceira.

Expected: a página da Pessoa mostra "<outra Pessoa> e <terceira Pessoa> estão digitando…".

### 6.3 digitando-nao-aparece-para-si-mesma

**File:** `e2e/05-tempo-real/digitando-nao-aparece-para-si-mesma.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa.
2. Abrir o Canal em duas abas da Pessoa e, num segundo contexto, na página da outra Pessoa.
3. Escrever na primeira aba da Pessoa e esperar o aviso dela na página da outra Pessoa.
4. Escrever na página da outra Pessoa.

Expected: a segunda aba da Pessoa mostra só "<outra Pessoa> está digitando…", sem o aviso da
própria Pessoa.

### 6.4 digitando-nao-move-o-campo

**File:** `e2e/05-tempo-real/digitando-nao-move-o-campo.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa, com uma Mensagem gravada.
2. Abrir o Canal nas duas páginas e medir a posição da Mensagem e do campo na página da Pessoa.
3. Escrever na página da outra Pessoa.

Expected: a linha do aviso, em `aria-live="polite"`, mostra o texto, e a Mensagem e o campo ficam
na mesma posição.

### 6.5 acessibilidade-aviso-de-digitando

**File:** `e2e/05-tempo-real/acessibilidade-aviso-de-digitando.spec.ts`

Steps:
1. Criar um Canal privado com a Pessoa e a outra Pessoa e abrir o Canal nas duas páginas.
2. Escrever na página da outra Pessoa e esperar o aviso na página da Pessoa.

Expected: a página da Pessoa com o aviso não tem violações do axe-core.
