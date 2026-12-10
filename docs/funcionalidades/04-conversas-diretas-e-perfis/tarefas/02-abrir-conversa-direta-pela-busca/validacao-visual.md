# Validação visual: Abrir uma Conversa direta pela busca (F04-T02)

Registro do CA9 da F04-T02, feito em 2026-12-09. Compara o diálogo "Nova conversa", o cabeçalho da
Conversa direta e os dois começos de Conversa com os frames do Pencil (`slack-ia.pen`), como manda
o `docs/design-system.md`, "Validação visual".

## Como os estados foram produzidos

Os frames foram exportados pelo MCP do Pencil. As telas foram capturadas com o Playwright no
contêiner `e2e`, contra o build de produção (`pnpm start`), em 1440 × 900, por um teste temporário
que não ficou no repositório. As fixtures `person`, `otherPerson` e `directConversation` gravaram no
banco `chat` as Pessoas, as Conversas diretas e duas Mensagens, apagadas no fim.

| Estado | Frame | Como foi produzido |
| --- | --- | --- |
| Antes de digitar | `Diálogos / Nova conversa / Antes de digitar` | "Nova conversa" na barra lateral |
| Resultados | `Diálogos / Nova conversa / Resultados` | Busca pelo @usuário da `otherPerson` |
| Abrindo | `Diálogos / Nova conversa / Abrindo` | Clique no resultado, com a Server Action de abrir presa pelo `page.route` |
| Falha ao abrir | `Diálogos / Nova conversa / Falha ao abrir` | A mesma Server Action, abortada |
| Ninguém encontrado | `Diálogos / Nova conversa / Ninguém encontrado` | Um termo que não casa com ninguém |
| Cabeçalho | `Conversa / Estrutura / Conversa direta` | A Conversa direta com duas Mensagens, aberta pelo endereço |
| Começo da Conversa direta | `Conversa / Lista / Início da conversa direta` | A Conversa direta sem Mensagens |
| Começo da Conversa consigo mesma | `Conversa / Lista / Início da conversa consigo mesma` | A Conversa da `person` consigo mesma |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Título e descrição | "Nova conversa" e "Escolha alguém para conversar em particular.", com o botão de fechar | `DialogHeader` com os dois textos | Igual |
| Campo de busca | Ícone de lupa, placeholder "Buscar por nome ou @usuário", contorno de foco | `combobox` com `Search` de 16 e o mesmo placeholder | Corrigido na validação: o placeholder repetia a instrução |
| Instrução antes de digitar | "Busque por nome ou @usuário", centralizada, no tom do texto | `text-center text-body text-fg` | Corrigido na validação: estava à esquerda, no tom apagado |
| Resultados | Avatar de 36, o nome, "(você)" no tom apagado na própria Pessoa, o @usuário abaixo | `Avatar` de 36, o nome em `font-bold`, "(você)" em `text-fg-muted`, o @usuário em `text-small text-fg-muted` | Igual |
| Abrindo | A lista esmaecida | A lista e o campo com `opacity-50`, a lista com `aria-busy` | Igual |
| Falha ao abrir | O texto do erro em tamanho de corpo, na cor de perigo, abaixo da lista | `text-body text-danger-fg`, `role="alert"` | Corrigido na validação: estava em `text-small` |
| Ninguém encontrado | O quadro de 48 com a lupa e o texto apagado, centralizados | Quadro `size-12 rounded-card bg-surface-inset` com `Search` de 24 e o texto em `text-fg-muted` | Corrigido na validação: era só o texto, à esquerda |
| Rodapé | Sem rodapé | Sem rodapé | Corrigido na validação: tinha "Cancelar", que o frame não tem |
| Cabeçalho da Conversa direta | Avatar de 24, o nome e o @usuário no tamanho do corpo, sem Status nem Presença | `Avatar` `size-6`, o nome em `text-body text-fg` e o @usuário em `text-body text-fg-muted` | Corrigido na validação: o nome estava em `text-title font-black` |
| "(você)" no cabeçalho | "Leonan Luppi (você)" | O nome com " (você)" | Igual |
| Começo da Conversa direta | Avatar de 48 e o convite numa linha, no tom apagado | `Avatar` `size-12` e o texto em `text-fg-muted` | Corrigido na validação: estava no tom do texto, com largura máxima |
| Começo da Conversa consigo mesma | "Este é o seu espaço. Escreva notas e rascunhos que só você vê." | O mesmo texto | Igual |
| Campo de Mensagem | "Mensagem para Regina" e "Mensagem para você" | O primeiro nome da outra Pessoa, ou "você" | Igual |
| Tema escuro | Variables do tema escuro | Tokens do tema escuro | Coerente |

## Diferenças que ficam

- **Linhas da seção Conversas diretas:** estão nos frames e são da tarefa 03. Nesta tarefa, a seção
  tem só "Nova conversa".
- **Barra lateral e Rail:** os frames trazem a seção Agentes, Atividade, o ícone de nova mensagem no
  cabeçalho, as setas de recolher as seções e o quadro em volta do "+", que são de outras
  funcionalidades ou já divergiam desde a F02.
- **Tons dos nomes:** nos frames, o título do diálogo e os nomes usam o tom do tema escuro sobre fundo
  claro, com contraste baixo, como já registrado na F04-T01 (`frames-da-f04.md`). O código segue os
  tokens.
- **Composer:** os frames mostram o botão de menção e as teclas em destaque, que são da F05.

## Correção de comportamento achada na validação

O aviso "Não foi possível abrir a conversa. Tente de novo." continuava na tela depois de a Pessoa
digitar outro termo. Ele passou a sumir quando o termo muda, e o teste
`nova-conversa-falha-ao-abrir` confere isso.

As capturas da conferência ficam em `capturas/`, na pasta da tarefa, até o de acordo do usuário, e
são apagadas antes do commit (`AGENTS.md` da raiz, "Planejamento").
