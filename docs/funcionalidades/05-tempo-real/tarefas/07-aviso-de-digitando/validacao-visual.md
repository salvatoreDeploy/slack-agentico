# Validação visual: Aviso de digitando (F05-T07)

Registro do CA6 da F05-T07, feito em 2027-01-01. Compara a linha do Aviso de digitando com os frames
`Conversa / Lista / Digitando`, `Conversa / Lista / Digitando duas Pessoas` e `Conversa / Lista /
Digitando várias Pessoas` do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`,
"Validação visual".

## Como o estado foi produzido

Com uma spec temporária do Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900,
apagada depois da captura. Quatro Pessoas de teste num Canal privado, com uma Mensagem gravada no
banco. Quem olha abriu o Canal, e as outras três, cada uma no próprio navegador, escreveram no campo
de Mensagem uma depois da outra. Cada estado, com uma, duas e três Pessoas escrevendo, foi capturado
nos dois temas. O tema escuro foi ligado com `data-theme="dark"` na raiz. As medidas vieram do
`getComputedStyle` e do `getBoundingClientRect` da linha e do campo.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Lugar | Logo acima do MessageComposer, na largura da coluna | Acima do `<form>` do campo, sem espaço entre os dois (fundo da linha em 798, topo do campo em 798), 1112 px de largura em 1440 | Igual |
| Caixa | Altura 20, `padding` `[0, $space/5]` | `h-5 px-5` (20 px de altura, 20 px nas laterais) | Igual |
| Texto | `$text/caption`, peso normal, `$leading/caption`, `$fg-muted` | `text-caption text-fg-muted` (Lato 12 px, 400, 16 px); `#616061` no claro e `#ababad` no escuro | Igual |
| Uma Pessoa | "Regina Fonseca está digitando…" | "Bruno Outro está digitando…" | Igual, com o nome da Pessoa de teste |
| Duas Pessoas | "<nome> e <nome> estão digitando…" | "Bruno Outro e Carla Extra estão digitando…" | Igual |
| Três ou mais | "Várias Pessoas estão digitando…" | "Várias Pessoas estão digitando…" | Igual |
| Sem aviso | Sem linha visível; o campo não se move | A linha fica, vazia, com a mesma altura (o CA5 prova que o campo não se move) | Coerente |

## Diferenças que ficam

Nenhuma.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
