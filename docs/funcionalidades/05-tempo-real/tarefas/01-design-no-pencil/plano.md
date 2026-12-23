# Plano da F05-T01: Design da F05 no Pencil

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** revisão humana

**Cenário:** Quem revisa abre `Casca / Banner de reconexão` e encontra o `ConnectionBanner` no
topo da área da Conversa, com o texto "Sem conexão. Tentando reconectar…", sem botão e sem cobrir
o campo de Mensagem nem o cabeçalho da Conversa.

### CA2

**Marca:** revisão humana

**Cenário:** Quem revisa abre `Conversa / Lista / Novas mensagens abaixo` e encontra o Histórico
rolado para cima, com a `NewMessagesPill` acima do campo de Mensagem, com o texto "Novas
mensagens" e a seta para baixo, sem número. Em `Conversa / Lista / Novas mensagens abaixo com
foco`, encontra a mesma pílula com o anel de foco do design system.

### CA3

**Marca:** revisão humana

**Cenário:** Quem revisa abre os três frames do Aviso de digitando da decisão "Frames" e encontra,
na linha `Typing` entre o Histórico e o campo de Mensagem, com os mesmos 20 px de altura nos três:
- "Regina Fonseca está digitando…" em `Conversa / Lista / Digitando`;
- "Regina Fonseca e Luiz Carlos estão digitando…" em `Conversa / Lista / Digitando duas Pessoas`;
- "Várias Pessoas estão digitando…" em `Conversa / Lista / Digitando várias Pessoas`.

### CA4

**Marca:** revisão humana

**Cenário:** Quem revisa abre os frames do topo do Histórico da decisão "Frames" e encontra:
- em `Conversa / Lista / Carregando anteriores`, o spinner no topo, acima das Mensagens já
  mostradas, sem botão;
- em `Conversa / Lista / Falha ao carregar anteriores`, o texto "Não foi possível carregar as
  mensagens anteriores." e o botão "Tentar de novo" no topo, com as Mensagens já mostradas abaixo;
- em `Conversa / Lista / Começo depois da última página`, o começo do Canal (o `ConversationIntro`,
  com quem o criou e quando) acima da primeira Mensagem, com Mensagens abaixo dele.

### CA5

**Marca:** documento

**Cenário:** Quem revisa abre o `frames-da-f05.md` na pasta desta tarefa e encontra a tabela com
cada frame da decisão "Frames", se foi ajustado, renomeado ou é novo e o que mudou, o microtexto
novo e o que ficou fora: `Conversa / Lista / Divisor de novas mensagens` (F06), os frames do
Agente digitando (F10), o `JumpStatusPill` (pular para uma Mensagem, fora do MVP) e a Presença
(F09). As capturas da conferência ficam na pasta só até o de acordo de quem revisa e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").

### CA6

**Marca:** revisão humana

**Cenário:** Quem revisa seleciona cada frame da decisão "Frames" no Pencil e encontra:
- cor, espaçamento, raio e tipografia ligados às variables semânticas e de layout, sem hex solto;
- o frame correto, sem texto ilegível nem cor clara sobre clara, com `theme: { mode: "dark" }`
  aplicado;
- o frame no grupo dele da seção "03 Conversa" ou "05 Casca", na grade, e a contagem do
  cabeçalho da seção igual ao número de telas dela.

## Contrato

O contrato não muda.

## Verificação do contrato

Nenhuma: a tarefa não cria rota, evento nem tabela.

## Decisões

- **Inventário feito no plano.** Com o `slack-ia.pen` aberto, o MCP leu os frames que a F05 toca:
  - `Casca / Banner de reconexão` tem o `ConnectionBanner` no topo da casca, com "Sem conexão em
    tempo real. Reconectando…", que difere do PRD (H8);
  - `Conversa / Lista / Digitando` tem a linha `Typing`, de 20 px, entre o Histórico e o campo de
    Mensagem, com "Regina Fonseca está digitando…";
  - `Conversa / Lista / Novas mensagens abaixo` tem a `NewMessagesPill` com a seta para baixo e
    "Novas mensagens", sem número, como o PRD pede (H6);
  - `Conversa / Lista / Carregando anteriores` tem o spinner no topo do Histórico;
  - `Conversa / Lista / Carregar mensagens anteriores` tem o link "Carregar mensagens anteriores"
    no topo, que o PRD não tem, porque a carga é automática (H5);
  - os começos `Conversa / Lista / Início do canal`, `Início do canal com criador`, `Início da
    conversa direta` e `Início da conversa consigo mesma` existem, mas só com o Canal vazio;
  - os frames têm hex solto, como `#616061` no texto do Aviso de digitando e `#007a5a` na pílula;
  - fora da F05: `Conversa / Lista / Divisor de novas mensagens`, `Conversa / Lista / Agente
    digitando`, com a versão escura, e o `JumpStatusPill`.
- **Frames:**

  | Frame hoje | Frame depois | O que a tarefa faz |
  | --- | --- | --- |
  | `Casca / Banner de reconexão` | O mesmo | O texto "Sem conexão. Tentando reconectar…", sem botão |
  | `Conversa / Lista / Novas mensagens abaixo` | O mesmo | Só as variables: o texto e a forma já seguem o PRD |
  | — | `Conversa / Lista / Novas mensagens abaixo com foco` | Novo, a partir do anterior, com o anel de foco na pílula |
  | `Conversa / Lista / Digitando` | O mesmo | Só as variables: a linha de 20 px e o texto para uma Pessoa já seguem o PRD |
  | — | `Conversa / Lista / Digitando duas Pessoas` | Novo, a partir do anterior |
  | — | `Conversa / Lista / Digitando várias Pessoas` | Novo, a partir do anterior |
  | `Conversa / Lista / Carregando anteriores` | O mesmo | Só as variables: o spinner no topo já segue o PRD |
  | `Conversa / Lista / Carregar mensagens anteriores` | `Conversa / Lista / Falha ao carregar anteriores` | Renomeado e ajustado à falha (decisão "Sem botão de carregar") |
  | — | `Conversa / Lista / Começo depois da última página` | Novo, a partir de `Início do canal com criador`, com Mensagens abaixo do começo |

- **Sem botão de carregar.** O PRD (H5) carrega as Mensagens antigas sozinho, ao rolar. O frame
  `Carregar mensagens anteriores` vira o estado de falha, que é o único em que há um botão no topo,
  em vez de sobrar um frame sem uso.
- **Microtexto novo:**
  - "Sem conexão. Tentando reconectar…" (PRD, H8);
  - "Novas mensagens" (PRD, H6);
  - "Regina Fonseca e Luiz Carlos estão digitando…" e "Várias Pessoas estão digitando…", no
    formato do PRD (H4), com os nomes que o frame já usa;
  - "Não foi possível carregar as mensagens anteriores." e "Tentar de novo", no padrão da falha
    no envio da F02.
- **A linha do Aviso de digitando tem altura fixa** nos três frames, para o desenho já mostrar que
  ela não empurra o Histórico nem o campo de Mensagem (PRD, H4).
- **Fora da F05:** o `Divisor de novas mensagens` (Não lidas, F06), o `Agente digitando` (F10), o
  `JumpStatusPill` (pular para uma Mensagem, fora do MVP pelo PRD) e a Presença (F09) ficam como
  estão.
- **Variables e organização do arquivo.** O `docs/design-system.md` agora diz que o arquivo tem
  variables semânticas e de layout, com os temas claro e escuro, e regras de organização
  ("Fluxo com a ferramenta de design", "Variables" e "Organização do arquivo"). Por isso:
  - os frames da decisão "Frames" passam a ligar cor, espaçamento, raio e tipografia às variables
    semânticas e de layout, e o hex solto dos frames tocados vira a variable equivalente;
  - cada frame é conferido também com `theme: { mode: "dark" }`, sem criar uma cópia `(escuro)`;
  - os frames novos entram no grupo deles da seção "03 Conversa", na grade de 1440 × 900 com passo
    de 1520 px, e a contagem do cabeçalho da seção é atualizada; o banner continua na "05 Casca".
- **CA6 novo.** Nenhum critério da tarefa provava a decisão "Variables e organização do arquivo".
  O commit de plano acrescenta o CA6 à tarefa.
- **Sem MCP, a tarefa para.** Com o `slack-ia.pen` fechado ou o MCP sem responder, a implementação
  para e avisa.
- **Em aberto:** o PR #33, com o PRD, a spec e as tarefas da F05, ainda não teve merge. Recomendo
  o merge dele antes do commit de plano, que entra numa branch
  `feature/f05-t01-design-no-pencil` criada a partir da `main`, como nas funcionalidades
  anteriores.

## Arquivos e interfaces

- `slack-ia.pen`: os ajustes, a renomeação e os frames novos da decisão "Frames", editados só pelo
  MCP `pencil`.
- `docs/funcionalidades/05-tempo-real/tarefas/01-design-no-pencil/frames-da-f05.md`: o registro do
  CA5.

## Testes existentes que mudam

Nenhum.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/funcionalidades/05-tempo-real/spec.md`, seção "Design no Pencil": os nomes dos frames da
  decisão "Frames" entram no lugar da lista genérica.
- `tarefa.md` desta tarefa: entra o CA6.
