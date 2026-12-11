# Validação visual: Conversas diretas na barra lateral (F04-T03)

Registro do CA7 da F04-T03, feito em 2026-12-11. Compara a seção Conversas diretas da barra lateral
com os frames do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`, "Validação visual".

## Como os estados foram produzidos

Os frames foram exportados pelo MCP do Pencil. As telas foram capturadas com o Playwright no
contêiner `e2e`, contra o build de produção (`pnpm start`), em 1440 × 900, por um teste temporário
que não ficou no repositório. As fixtures `person`, `otherPerson`, `extraPerson` e
`directConversation` gravaram no banco `chat` as Pessoas, as três Conversas diretas e as Mensagens,
apagadas no fim.

| Estado | Frame | Como foi produzido |
| --- | --- | --- |
| Conversa com outra Pessoa aberta | `Conversa / Estrutura / Conversa direta` (linha de Regina destacada) | As Conversas diretas da `person` consigo mesma, com a `otherPerson` e com a `extraPerson`, cada uma com uma Mensagem, e o endereço da Conversa com a `otherPerson` |
| Conversa consigo mesma aberta | `Conversa / Lista / Início da conversa consigo mesma` (linha própria destacada) | O endereço da Conversa da `person` consigo mesma, ainda vazia, que entra na lista pelo contexto do cliente |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Posição da seção | Abaixo de Canais, com "Nova conversa" no fim | `DirectConversationsSection` depois dos Canais, com `NewConversationDialog` no último item | Igual |
| Ordem das linhas | A própria em primeiro, as outras pelo nome | A ordem da API, e a Conversa aberta e vazia posicionada por `withOpenConversation` | Igual |
| Linha | Altura de 28, avatar de 20 com as iniciais, o nome ao lado | `SidebarRow`, com `Avatar` `size-5 rounded-control text-micro` | Igual |
| "(você)" | O sufixo esmaecido (opacidade 0,7), separado do nome por 8 | `ml-1 opacity-70`, com o espaço do texto | Corrigido na validação: o sufixo estava colado ao nome, só com o espaço |
| Linha aberta | Fundo de destaque e o nome em branco | O estado selecionado do `SidebarRow`, com `aria-current="page"` | Igual |
| Linha própria aberta | O destaque na linha própria, com "(você)" | O mesmo destaque | Igual |
| Tema escuro | Variables do tema escuro | Tokens do tema escuro | Coerente |

O sufixo "(você)" usa `opacity-70`, como o frame, porque não há token de texto apagado para a barra
lateral.

## Diferenças que ficam

- **Tamanho do texto das linhas:** no frame, as linhas das Conversas diretas usam 12, e algumas de
  Canais e "Nova conversa" usam 15. O código segue o `SidebarRow` dos Canais, no tamanho do corpo,
  para as seções ficarem iguais.
- **Barra lateral e Rail:** os frames trazem a seção Agentes, Atividade, o ícone de nova mensagem no
  cabeçalho, as setas de recolher as seções, o quadro em volta do "+" e a Presença no avatar, que
  são de outras funcionalidades ou já divergiam desde a F02.
- **Avatar da própria linha aberta:** no frame e no código, a cor do avatar pode coincidir com o
  fundo de destaque; as iniciais continuam legíveis.

As capturas da conferência ficam em `capturas/`, na pasta da tarefa, até o de acordo do usuário, e
são apagadas antes do commit (`AGENTS.md` da raiz, "Planejamento").
