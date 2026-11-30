# Validação visual: Criar Canal privado (F03-T02)

Registro do CA7 da F03-T02, feito em 2026-11-30. Compara o Switch "Tornar privado" e o cadeado do
Canal privado com os frames do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`,
"Validação visual".

## Como os estados foram produzidos

Com o `playwright-cli` no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um script
`run-code`. Foram gravados no banco `chat` uma Pessoa de verificação e o Canal privado
`diretoria`, com uma Mensagem, apagados no fim.

| Estado | Como foi produzido |
| --- | --- |
| Diálogo padrão | "Adicionar canal" na barra lateral |
| Switch ligado | Clique em "Tornar privado" |
| Canal privado | O `diretoria` aberto pelo endereço |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Linha "Tornar privado" | `Diálogos / Criar canal / Padrão`: o rótulo em negrito, a explicação abaixo, no tom apagado, e o Switch à direita, com `space_between` e `gap` 16 | `flex justify-between gap-4`, o rótulo em `text-body font-bold` e a explicação em `text-small text-fg-muted` | Igual |
| Switch | Trilho de 40 × 24, raio cheio, margem interna de 2, cinza forte desligado, botão branco de 20 | `Switch`: `h-6 w-10`, `rounded-full`, `p-0.5`, `bg-border-strong`, botão `size-5` em `bg-surface` | Igual |
| Switch ligado | Sem frame | `bg-primary`, com o botão à direita | Segue o design system ("Estados de interação") |
| Cadeado na barra lateral | `Conversa / Estrutura / Canal privado`: o cadeado de 16 no lugar do `#`, na linha ativa e nas outras | `ChannelIcon` com `Lock` de 16 | Igual |
| Cadeado no cabeçalho | O mesmo frame: o cadeado antes do nome | O `ChannelIcon` ao lado do título | Igual |
| Tema escuro | Sem variables no arquivo (F02-T01) | Tokens do tema escuro | Coerente |

## Diferenças que ficam

- **Contagem de Participantes no cabeçalho:** está no frame e é da tarefa 03.
- **Cadeado no começo do Canal:** o frame do Canal privado não mostra o começo do Canal. O código
  usa o mesmo `ChannelIcon` no quadro de 48, com o cadeado no lugar do `#`.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
