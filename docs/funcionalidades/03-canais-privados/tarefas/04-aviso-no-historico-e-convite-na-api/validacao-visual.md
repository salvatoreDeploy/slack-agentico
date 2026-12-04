# Validação visual: Aviso no histórico (F03-T04)

Registro do CA6 da F03-T04, feito em 2026-12-04. Compara o Aviso no histórico com o frame
`Conversa / Lista / Aviso no histórico` do Pencil (`slack-ia.pen`), como manda o
`docs/design-system.md`, "Validação visual".

## Como o estado foi produzido

Com o Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um teste temporário
que não ficou no repositório. As fixtures `person`, `otherPerson`, `extraPerson`, `privateChannel`
e `insertInviteNotice` gravaram no banco `chat` três Pessoas e um Canal privado com uma Mensagem, o
Aviso de que a primeira convidou as outras duas e uma Mensagem depois dele, apagados no fim.

O tema escuro foi ligado com `data-theme="dark"` na raiz, e o estado foi capturado nos dois temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Posição | Entre as Mensagens, depois do separador "Hoje", numa linha própria | Um `li` da lista, entre as Mensagens, dentro do separador de dia | Igual |
| Recuo | `padding` 4, 20, 4, 64: o texto alinhado ao das Mensagens | `py-1 pr-5 pl-16` | Igual |
| Texto | "@ana convidou @bruno e @carla", em Lato 13 no tom apagado | `inviteNoticeText`, em `text-small text-fg-muted` | Igual |
| Sem avatar e sem horário | Só o texto | Só o texto; a data num `time` vazio | Igual |
| Tema escuro | Sem variables no arquivo (F02-T01) | Tokens do tema escuro | Coerente |

## Diferenças que ficam

Nenhuma.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
