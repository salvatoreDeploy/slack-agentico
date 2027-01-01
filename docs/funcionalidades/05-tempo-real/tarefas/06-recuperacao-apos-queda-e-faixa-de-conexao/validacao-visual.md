# Validação visual: faixa de conexão (F05-T06)

Registro do CA7 da F05-T06, feito em 2027-01-01. Compara a faixa de conexão com o frame
`Casca / Banner de reconexão` do Pencil (`slack-ia.pen`), no nó `ConnectionBanner`, como manda o
`docs/design-system.md`, "Validação visual".

## Como o estado foi produzido

Com um spec temporário do Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, apagado
depois da captura. A Pessoa e o Canal de teste vieram das fixtures, com uma Mensagem gravada no
banco. O tempo real foi bloqueado pelo `blockRealtime`, e a faixa apareceu depois da `espera da faixa
de conexão`. O tema escuro foi ligado com `data-theme="dark"` na raiz, e o estado foi capturado nos
dois temas. As medidas vieram do `getComputedStyle` e do `boundingBox` da faixa.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Lugar | Topo da coluna da Conversa, acima do cabeçalho, na largura dela | Primeiro filho do `<main>` da casca, 1112 px de largura em 1440 | Igual |
| Caixa | `fill: $warning`, altura 26, `padding` 4 × 16, `gap` 8, centrada | `bg-warning`, 26 px, `px-4 py-1`, `gap-2`, `justify-center` | Igual |
| Ícone | `wifi-off` de 16, traço `$on-warning` | `WifiOff` com `size-4`, herdando `text-on-warning` | Igual |
| Texto | "Sem conexão. Tentando reconectar…", Lato 13, peso 700, entrelinha 18, `$on-warning` | `text-small font-bold text-on-warning` (13 px, 700, 18 px) | Igual |
| Botão | Nenhum | Nenhum | Igual |
| Tema escuro | `$warning` e `$on-warning` iguais nos dois temas | Os mesmos tokens, sem valor no bloco escuro | Coerente |

## Diferenças que ficam

Nenhuma.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
