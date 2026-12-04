# Validação visual: Convidar pela lista de Participantes (F03-T05)

Registro do CA5 da F03-T05, feito em 2026-12-04. Compara o diálogo de Convite e a lista de
Participantes com os frames do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`,
"Validação visual".

## Como os estados foram produzidos

Com o Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um teste temporário
que não ficou no repositório. As fixtures `person`, `otherPerson`, `extraPerson` e `privateChannel`
gravaram no banco `chat` três Pessoas e um Canal privado da `person` e da `extraPerson`, apagados
no fim.

| Estado | Frame | Como foi produzido |
| --- | --- | --- |
| Lista | `Conversa / Sobreposições / Participantes do canal privado` | Clique no botão da contagem |
| Escolhidas | `Diálogos / Convidar pessoas / Escolhidas` e `Pela lista de Participantes` | "Convidar pessoas", a `otherPerson` escolhida e a busca "e2e", com resultados e quem já participa |
| Ninguém encontrado | `Diálogos / Convidar pessoas / Ninguém encontrado` | Busca de um termo que não casa com ninguém |
| Enviando | `Diálogos / Convidar pessoas / Enviando` | Clique em "Convidar", com a Server Action do Convite segurada pelo `page.route` |
| Falha ao convidar | `Diálogos / Convidar pessoas / Falha ao convidar` | A mesma chamada, abortada |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas. Os frames dos quatro estados estão no modo de criação: a comparação deles ignora o "Pular"
e a descrição, que são do modo de criação (F03-T01, "Os estados valem nos dois modos").

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Lista de Participantes | Corpo com `padding` 12, 16, 20, 16 e rodapé com "Convidar pessoas" à direita, `padding` 12, 24, 20, 24 | `DialogBody` com `px-4 pt-3 pb-5` e o `DialogFooter` com o `Button` primário | Igual |
| Título e aviso | "Convidar pessoas para #<nome>" e "Quem você convidar vê todo o histórico do canal." | `DialogHeader` com o título e a descrição `INVITE_HISTORY_NOTICE` | Igual |
| Corpo | `padding` 12 × 16, `gap` 12; a busca e as fichas com recuo de 8 | `DialogBody` com `px-4 gap-3`; a busca e as fichas com `px-2` | Igual, depois do ajuste |
| Busca | Altura 36, raio 4, borda `#868686`, `padding` 0 × 12, a lupa de 16 e `gap` 8 | `h-9 rounded-control border-border-strong`, a lupa de 16 e o texto em `pl-9` | Igual |
| Ficha | Raio 999, fundo `#f8f8f8`, `padding` 2, 4, 2, 12, `gap` 4, o nome em Lato 13 bold e o botão de tirar de 28 com o X de 18 | `rounded-pill bg-surface-subtle py-0.5 pr-1 pl-3 gap-1`, `text-small font-bold` e o botão `size-7` com o X de 18 | Igual, depois do ajuste |
| Resultado | Linha com `padding` 8, `gap` 12, raio 6, o avatar de 36, o nome e o @usuário | `p-2 gap-3 rounded-item`, `Avatar` de 36, o nome em `font-bold` e o @usuário em `text-small text-fg-muted` | Igual |
| Quem já participa | "Participante" logo depois do nome, no tom apagado, e a linha em 50% | " Participante" em `text-small text-fg-muted` depois do nome, e a linha em `opacity-50` | Igual, depois do ajuste |
| Ninguém encontrado | "Ninguém encontrado com esse nome ou @usuário.", Lato 15 em `#616061`, `padding` 12, 0, 12, 8 | `text-body text-fg-muted`, `py-3 pl-2` | Igual, depois do ajuste |
| Falha ao convidar | "Não foi possível convidar as pessoas. Tente de novo.", Lato 13 em `#c01343`, abaixo dos resultados | `text-small text-danger-fg`, `role="alert"`, abaixo dos resultados | Igual |
| Rodapé | `padding` 12, 24, 20, 24, `gap` 12; "Cancelar" secundário e "Convidar" primário | `DialogFooter` com os dois `Button` | Igual |
| Enviando | O spinner em "Convidar" | `Button` com `loading`: o spinner e `aria-busy` | Igual |
| Tema escuro | Sem variables no arquivo (F02-T01) | Tokens do tema escuro | Coerente |

## Ajustes feitos na validação

- **Recuo do corpo:** de `px-6` para `px-4`, com a busca e as fichas em `px-2`, para os avatares
  dos resultados ficarem a 24 da borda, como no frame.
- **Ficha:** de raio 4 e altura 28 para a pílula do frame, com o botão de tirar de 28.
- **"Participante":** do fim da linha para logo depois do nome.
- **Ninguém encontrado:** de `text-small` para `text-body`, com o recuo do frame. A falha da busca,
  que não tem frame, segue o mesmo estilo, na cor de erro.

## Diferenças que ficam

- **Marca da escolha:** o resultado escolhido leva um check verde à direita, além do
  `aria-selected`. O frame não mostra um resultado escolhido na lista, e o check diz que o clique
  tira a escolha.
- **Ficha no tema escuro:** o `surface-subtle` do tema escuro fica muito perto do fundo do
  diálogo, e a ficha quase não se destaca. O token é o do frame, e o arquivo não tem as variables
  do tema escuro (F02-T01): o contraste fica para a revisão do tema escuro no design system.
- **Peso do nome:** como na F03-T03, o frame usa o texto de exemplo em Inter 12, e o código segue
  o autor da Mensagem: Lato em `font-bold`.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
