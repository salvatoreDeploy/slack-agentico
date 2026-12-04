# Validação visual: Participantes do Canal privado (F03-T03)

Registro do CA6 da F03-T03, feito em 2026-12-03. Compara o botão da contagem no cabeçalho e o
diálogo "Participantes de #nome" com os frames do Pencil (`slack-ia.pen`), como manda o
`docs/design-system.md`, "Validação visual".

## Como os estados foram produzidos

Com o Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um teste temporário
que não ficou no repositório. As fixtures `person`, `otherPerson` e `privateChannel` gravaram no
banco `chat` duas Pessoas e um Canal privado das duas, com uma Mensagem da `otherPerson`, apagados
no fim.

| Estado | Como foi produzido |
| --- | --- |
| Cabeçalho | O Canal privado aberto pelo endereço |
| Diálogo aberto | Clique no botão da contagem |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Botão da contagem | `Conversa / Estrutura / Canal privado`: no fim do cabeçalho, altura 28, `padding` 0 × 8, `gap` 4, raio 4, borda de 1, o ícone de pessoas de 16 e o número no tom apagado | `h-7 px-2 gap-1 rounded-control border border-border`, `Users` de 16 e o número em `text-small text-fg-muted`, com `ml-auto` | Igual |
| Título do diálogo | `Conversa / Sobreposições / Participantes do canal privado`: "Participantes de #diretoria", com o botão de fechar | `DialogHeader` com "Participantes de #<nome>" | Igual |
| Corpo | `padding` 12, 16, 20, 16; linhas com `padding` 8, `gap` 12 e raio 6 | `DialogBody` com `px-4 pt-3 pb-5`; linhas `p-2 gap-3 rounded-item` | Igual |
| Linha do Participante | Avatar de 36, o nome, "(você)" no tom apagado na própria Pessoa, e o @usuário abaixo, no tom apagado | `Avatar` de 36, o nome em `text-body font-bold`, "(você)" em `text-fg-muted` e o @usuário em `text-small text-fg-muted` | Igual |
| Rodapé | O botão "Convidar pessoas" à direita | Sem rodapé, até a tarefa 05 | Diferença prevista (CA4) |
| Tema escuro | Sem variables no arquivo (F02-T01) | Tokens do tema escuro | Coerente |

## Diferenças que ficam

- **"Convidar pessoas":** o botão e o rodapé do diálogo entram com a tarefa 05.
- **Peso do nome:** o frame usa o texto de exemplo em Inter 12, sem peso, como os outros frames da
  F03 ("Problemas que já existiam no arquivo", em `frames-da-f03.md`). O código segue o autor da
  Mensagem: Lato em `font-bold`.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
