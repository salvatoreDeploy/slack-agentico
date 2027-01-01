# Validação visual: Histórico paginado e "Novas mensagens" (F05-T08)

Registro do CA5 da F05-T08, feito em 2027-01-01. Compara o topo do Histórico, o começo da Conversa
depois da última página e a pílula com os frames do Pencil (`slack-ia.pen`), como manda o
`docs/design-system.md`, "Validação visual":
- `Conversa / Lista / Carregando anteriores`;
- `Conversa / Lista / Falha ao carregar anteriores`;
- `Conversa / Lista / Começo depois da última página`;
- `Conversa / Lista / Novas mensagens abaixo`;
- `Conversa / Lista / Novas mensagens abaixo com foco`.

## Como cada estado foi produzido

Com specs temporárias do Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, apagadas
depois da captura. Cada Canal privado de teste recebeu 60 Mensagens pela fixture `insertMessages`.
O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois temas.
As medidas vieram do `getComputedStyle` e do `getBoundingClientRect`.

- **Topo carregando:** a leitura da página anterior foi segurada pelo `holdOlderPages`, e a roda do
  mouse levou o Histórico até ela ser pedida. A linha do topo foi rolada até a tela para a captura,
  porque a carga começa uma tela antes do topo.
- **Topo com falha:** a mesma leitura, depois falhada pelo `fail()`.
- **Começo da Conversa:** as leituras soltas, e o Histórico rolado até a segunda página, que traz
  `has_more: false`.
- **Pílula:** a Pessoa leu acima, com a Mensagem 45 na tela, e a outra Pessoa, num segundo
  contexto, enviou uma Mensagem. Para o estado com foco, a pílula recebeu o foco pelo Shift+Tab a
  partir do campo de Mensagem.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Topo carregando | Linha de 48, largura da coluna, centrada; `Spinner` de 20 em `$fg-muted` | `h-12`, 1112 px em 1440; `Spinner` `size-5` em `text-fg-muted` (`#616061` no claro) | Igual |
| Topo com falha | Linha de 48, `gap` `$space/2`; `circle-alert` de 16 em `$danger-fg`; texto `$text/small` peso normal em `$danger-fg`; "Tentar de novo" em `$text/caption` e `$link` | `h-12 gap-2` (8 px); `CircleAlert` `size-4`; texto 13/18, 400, `#c01343` no claro e `#e96379` no escuro; botão link 12/16 em `$link` | Igual |
| Texto da falha | "Não foi possível carregar as mensagens anteriores." | O mesmo | Igual |
| Começo da Conversa | `ConversationIntro` acima da primeira Mensagem, depois da última página | O `ConversationIntro` acima da Mensagem 01, só depois da página com `has_more: false` | Igual |
| Pílula | `NewMessagesPill`: altura 28, `padding` `[0, $space/3]`, `gap` `$space/2`, `$primary`, `$radius/pill`, `arrow-down` de 16, "Novas mensagens" em `$text/small` 700 `$on-primary`, sombra `elevation-2` | `h-7 px-3 gap-2` (28, 12, 8), `bg-primary` `#007a5a`, `rounded-pill`, `ArrowDown` `size-4`, 13/18 700 branco, `shadow-2` | Igual |
| Lugar da pílula | Centrada na coluna, 10 px abaixo do fim da lista, sobre a linha do Aviso de digitando | `left-1/2 -translate-x-1/2 -bottom-2.5`: centro em 884, fundo 10 px abaixo da lista | Igual |
| Pílula com foco | Contorno `$focus` por fora | O anel de foco global, 2 px `#1d9bd1` com afastamento de 2 | Igual |
| Tema escuro | Os tokens acima | Os mesmos tokens; a sombra da pílula troca para a do bloco escuro | Coerente |

## Diferenças que ficam

- **Largura da pílula:** 162 px no código e 152 no frame, que abraça o conteúdo. O texto mede 114 px
  em Lato 13 bold no navegador, contra cerca de 104 no Pencil, e os espaços e o ícone são os mesmos.
  A diferença está na medida da fonte entre as duas ferramentas, e não em um token.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas antes
do commit (`AGENTS.md` da raiz, "Planejamento").
