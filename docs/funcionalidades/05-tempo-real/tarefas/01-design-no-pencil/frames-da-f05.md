# Frames da F05 no Pencil

Registro do CA5 da F05-T01. Os frames estão no `slack-ia.pen` e foram editados só pelo MCP
`pencil`. A decisão "Frames" do [plano](plano.md) lista os frames.

## Frames

| Frame | Seção · grupo | Situação | O que mudou |
| --- | --- | --- | --- |
| `Casca / Banner de reconexão` | 05 Casca · Banner de reconexão | Ajustado | O texto passou a "Sem conexão. Tentando reconectar…". O `ConnectionBanner` saiu do topo da casca e foi para o topo da coluna da Conversa, acima do cabeçalho dela, sem botão. O fundo usa `$warning` e o texto e o ícone usam `$on-warning` |
| `Conversa / Lista / Novas mensagens abaixo` | 03 Conversa · Lista | Ajustado | Só as variables. A pílula usa `$primary` com `$on-primary` e mantém "Novas mensagens" com a seta para baixo, sem número |
| `Conversa / Lista / Novas mensagens abaixo com foco` | 03 Conversa · Lista | Novo | Copiado do anterior. A pílula é um botão e leva o foco global do design system ("Estados de interação"): um contorno de 2 px em `$focus`, afastado 2 px. O contorno é o frame `Focus outline`, sem preenchimento e com traço `$focus`, porque o Pencil não desenha sombra com variable |
| `Conversa / Lista / Digitando` | 03 Conversa · Lista | Ajustado | Só as variables. Antes, o frame misturava hex do tema escuro com o fundo claro. A linha `Typing` tem 20 px, com "Regina Fonseca está digitando…" |
| `Conversa / Lista / Digitando duas Pessoas` | 03 Conversa · Lista | Novo | Copiado do anterior, com "Regina Fonseca e Luiz Carlos estão digitando…" |
| `Conversa / Lista / Digitando várias Pessoas` | 03 Conversa · Lista | Novo | Copiado do anterior, com "Várias Pessoas estão digitando…" |
| `Conversa / Lista / Carregando anteriores` | 03 Conversa · Lista | Ajustado | Só as variables. O spinner fica no topo do Histórico, sem botão |
| `Conversa / Lista / Falha ao carregar anteriores` | 03 Conversa · Lista | Renomeado e ajustado | Antes se chamava `Conversa / Lista / Carregar mensagens anteriores`. O link de carregar deu lugar a uma linha de falha no topo: o ícone `circle-alert` e "Não foi possível carregar as mensagens anteriores." em `$danger-fg`, e o botão "Tentar de novo" em `$link` |
| `Conversa / Lista / Começo depois da última página` | 03 Conversa · Lista | Novo | Copiado de `Carregando anteriores`, sem o spinner. O `ConversationIntro` do `Início do canal com criador` ("Este é o começo do canal #geral", "@ana criou este canal em 20 de novembro.") fica no topo, com as Mensagens abaixo dele. O plano previa partir do `Início do canal com criador`, que só tem o Canal vazio. Partir do frame com Histórico e trazer só o `ConversationIntro` dá o mesmo começo, com as Mensagens já no lugar |

## Microtexto novo

- "Sem conexão. Tentando reconectar…" (PRD, H8)
- "Regina Fonseca e Luiz Carlos estão digitando…" e "Várias Pessoas estão digitando…" (PRD, H4).
  Os frames usam os nomes que já apareciam neles, em vez de "Ana" e "Bruno" do texto do critério.
- "Não foi possível carregar as mensagens anteriores." e "Tentar de novo", no padrão da falha no
  envio da F02

"Novas mensagens" (PRD, H6) e "Regina Fonseca está digitando…" já estavam nos frames. O plano lista "Novas mensagens" no microtexto novo, mas o inventário dele já registra que a pílula tinha esse texto.

## O que ficou fora

- `Conversa / Lista / Divisor de novas mensagens`: faz parte das Não lidas (F06).
- `Conversa / Lista / Agente digitando` e a versão escura dele: são da F10. Os dois foram para o
  grupo Lista da seção 03 Conversa, mas o conteúdo deles não mudou.
- `JumpStatusPill`: pular para uma Mensagem está fora do MVP, pelo PRD.
- Presença: fica para a F09. A seção 12 Presença não mudou.

## Como cada estado foi conferido

- **Estados.** Cada estado é um frame estático, montado a partir do frame base do fluxo. A
  conferência foi feita por captura do frame, em escala 1.
- **Variables.** Cor, espaçamento, raio, fonte, tamanho e entrelinha dos nove frames foram ligados
  às variables semânticas e de layout. Uma leitura da árvore de cada frame, depois dos ajustes, não
  encontrou hex em preenchimento nem em traço. Só sobra hex na cor das sombras, que o
  `docs/design-system.md` deixa de fora por ser elevação. Os textos em Inter passaram a
  `$font/sans`.
- **Tema escuro.** Cada frame recebeu `theme: { mode: "dark" }`, foi conferido por captura e depois
  voltou ao tema padrão, sem gerar uma cópia `(escuro)`. Nenhum texto ficou ilegível e nenhuma cor
  clara ficou sobre outra clara. No banner, o texto usa `$on-warning` e não `$fg`, porque `$fg`
  ficaria claro sobre o amarelo no escuro.
- **Organização.** Com `snapshot_layout`, os frames da seção 03 Conversa aparecem na grade (passo de
  1520 px, linhas de 1020 px). O cabeçalho dela diz "82 telas em 5 grupos", e o da 05 Casca, "22
  telas em 6 grupos".
- **Capturas.** As capturas dos nove frames foram feitas na pasta `capturas/` desta tarefa. Depois
  de quem revisa aprovar, elas foram apagadas antes do commit.

## Variables e organização do arquivo

Antes, o arquivo não tinha as variables nem a organização que o `docs/design-system.md` pede
("Variables" e "Organização do arquivo"). Esta tarefa:

- **Criou as variables.** Os primitivos ficam em `<família>/<tom>`. As semânticas ficam no eixo
  `mode`, com os temas `light` e `dark` iguais aos do `globals.css`. As de layout são `space/*`,
  `radius/*`, `size/*`, `font/*`, `text/*` e `leading/*`. Nenhuma variable ficou fora dos tokens que
  o design system documenta.
- **Organizou as seções.** As seções de componentes (01–04) e de telas (01–12) ganharam o cabeçalho,
  os rótulos de grupo e a grade. As seções foram empilhadas na ordem Capa, Foundations,
  componentes, telas.
- **Moveu nós sem seção.** Os nós soltos foram para o frame `Rascunhos (fora das seções)`, sem
  serem apagados.

Os frames de fora da F05 que não foram tocados ainda têm hex solto. O design system aceita isso até
alguém tocar no frame.
