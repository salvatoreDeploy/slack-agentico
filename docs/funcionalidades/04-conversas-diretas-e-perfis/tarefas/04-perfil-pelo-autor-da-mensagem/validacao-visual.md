# Validação visual: Perfil pelo autor da Mensagem (F04-T04)

Registro do CA8 da F04-T04, feito em 2026-12-11. Compara o painel de perfil e o autor da Mensagem
com foco com os frames do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`, "Validação
visual".

## Como os estados foram produzidos

Os frames foram exportados pelo MCP do Pencil. As telas foram capturadas com o Playwright no
contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um teste temporário que não ficou no
repositório. As fixtures `person`, `otherPerson`, `extraPerson` e `testChannel` gravaram no banco
`chat` as Pessoas, o Canal e uma Mensagem de cada uma, apagados no fim.

| Estado | Frame | Como foi produzido |
| --- | --- | --- |
| Perfil de outra Pessoa | `Painel de perfil / Outra pessoa` | Clique no nome da `otherPerson` no histórico do Canal |
| Próprio perfil | `Painel de perfil / Próprio perfil` | Clique no nome da `person`, com o painel ainda aberto, o que troca a Pessoa do painel |
| Pessoa não encontrada | `Painel de perfil / Pessoa não encontrada` | A `extraPerson` apagada no banco com a página aberta, e depois o clique no nome dela |
| Autor com foco | `Conversa / Lista / Autor da Mensagem com foco` | O painel fechado e o foco levado ao nome da `otherPerson` pelo teclado (Shift+Tab e Tab) |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Lugar e largura | À direita da Conversa, 384 de largura, com a borda à esquerda | `<aside>` depois do `<main>`, `w-panel` e `border-l` | Igual |
| Cabeçalho | "Perfil" no tamanho de título e o X de "Fechar perfil", 49 de altura | `h-header`, `text-title font-black` e o botão de 36 com o X | Igual |
| Avatar | 96 × 96, raio de 12, com as iniciais e a cor da Pessoa | `Avatar` com `size-24 rounded-panel` | Igual, com as iniciais em `text-title` (ver "Diferenças que ficam") |
| Nome e @usuário | O nome e o @usuário um sobre o outro, com 4 entre eles | `text-title font-black` e `text-body text-fg-muted`, com `gap-1` | Igual |
| "Enviar mensagem" | Botão de 36 com o ícone de mensagem, contornado | `Button` `secondary` com `MessageSquare` | Igual |
| Campos | Cargo, Telefone, Status e Presença com "—", abaixo de uma linha, com 12 entre eles | `dl` com `border-t pt-5` e `gap-3` | Igual |
| Próprio perfil | Os mesmos campos e "Enviar mensagem", sem "Editar perfil" | O mesmo `Profile` | Igual |
| Pessoa não encontrada | Só o texto "Este perfil não está mais disponível.", centralizado, sem ícone | O texto centralizado, com o recuo do frame | Igual |
| Autor com foco | Contorno de 2 px em `focus`, afastado 2 px, em volta do avatar e do nome | O contorno global de foco no nome e, pelo `group-has`, o mesmo no avatar | Igual |
| Tema escuro | Variables do tema escuro | Tokens do tema escuro | Coerente |

## Diferenças que ficam

- **As iniciais do avatar do painel:** no frame, ficam em 12, herdadas da cópia do avatar pequeno.
  O código as aumenta para o tamanho de título, para não ficarem perdidas no quadro de 96.
- **Os tons de texto do frame:** o título, o nome e o botão usam tons do tema escuro sobre o fundo
  claro, como a F04-T01 registrou em "Problemas que já existiam no arquivo". O código segue os
  tokens de cada tema.
- **As iniciais dos avatares no tema escuro:** ficam escuras sobre a cor da Pessoa, com contraste
  baixo, em todos os avatares da casca. É o `text-fg-inverse` do `Avatar`, anterior a esta tarefa,
  e fica fora dela.

## Conferência

As 8 capturas (os 4 estados, nos dois temas) foram geradas na pasta desta tarefa e conferidas pelo
usuário em 2026-12-11, que deu o de acordo. Elas foram apagadas antes do commit (`AGENTS.md` da raiz,
"Planejamento").
