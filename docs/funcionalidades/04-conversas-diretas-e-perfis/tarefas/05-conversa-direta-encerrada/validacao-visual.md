# Validação visual: Conversa direta encerrada (F04-T05)

Registro do CA7 da F04-T05, feito em 2026-12-21. Compara a Conversa direta encerrada com o frame
`Conversa / Estrutura / Conversa direta encerrada` do Pencil (`slack-ia.pen`), como manda o
`docs/design-system.md`, "Validação visual".

## Como o estado foi produzido

O frame foi lido pelo MCP do Pencil e exportado em 1440 × 900 pelo `export_nodes`, na escala 1,
para a comparação lado a lado com a captura da tela; o `get_screenshot` sai pequeno demais para
conferir os detalhes. A tela foi capturada com o Playwright no contêiner `e2e`, contra o
`pnpm dev`, em 1440 × 900, por um teste temporário que não ficou no repositório. As fixtures
`person`, `otherPerson`, `extraPerson` e `directConversation` gravaram no banco `chat` as Conversas
diretas da `person` com a `otherPerson` e com a `extraPerson`, com uma Mensagem de cada Pessoa na
segunda; o `removePerson` apagou a `extraPerson`, e a página abriu a Conversa com ela por
`/conversas/<id>`. As fixtures apagaram tudo no fim.

O tema escuro foi ligado com `data-theme="dark"` na raiz, e o estado foi capturado nos dois temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Cabeçalho | Avatar "?" de 24, "alguém", sem @usuário nem Presença | `UnknownAvatar` com `size-6` e o `h1` "alguém" | Igual |
| Avatar "?" | Fundo `#616061`, "?" branco, raio de 4 | `bg-fg-muted` e `text-fg-inverse` | Igual no claro; no escuro, `#ababad` com o "?" escuro, pelos tokens do tema |
| Barra lateral | A linha "alguém", com o avatar "?", por último e ativa | A linha da API, por último, com o `UnknownAvatar` e `aria-current` | Igual |
| Histórico | Só a Mensagem de quem ficou | Só a Mensagem da `person`, sem o começo da Conversa | Igual |
| Aviso | No lugar do campo de Mensagem: texto de 13, `#616061`, centralizado, sobre a borda `#dddddd` no topo, com recuo de 16, 20, 24 e 20 | `p` com `border-t border-border`, `pt-4 px-5 pb-6`, `text-small text-fg-muted text-center` | Igual |
| Tema escuro | Variables do tema escuro | Tokens do tema escuro | Coerente |

## Diferenças que ficam

- **O fundo do avatar "?" não é o `fg-subtle` do plano.** O plano previu `bg-fg-subtle` sem ter
  lido o frame, com o Pencil fechado, e mandou conferir a cor na validação. O frame usa `#616061`,
  que é o `fg-muted` do tema claro, e o código passou a usar `bg-fg-muted`, sem token novo.
- **O nome "alguém" no cabeçalho do frame** está em `#d1d2d3`, um tom do tema escuro sobre o fundo
  claro, como a F04-T01 registrou em "Problemas que já existiam no arquivo". O código segue o `fg`
  de cada tema, como o cabeçalho das outras Conversas diretas.
- **As iniciais dos avatares no tema escuro** ficam escuras sobre a cor da Pessoa, como a F04-T04
  registrou. O "?" segue o mesmo `text-fg-inverse`.
- **O resto da casca no frame é de outras funcionalidades ou de outros frames:** o item Atividade
  do Rail (F08), a seção Agentes (F10), as setas de recolher das seções, o botão de tema e a
  bolinha de Presença no avatar do usuário (F09). O separador de dia do frame, com a linha e a
  pílula escuras sobre o fundo claro, é outro tom do tema escuro herdado da cópia, como o nome do
  cabeçalho. Nenhum deles é da Conversa encerrada, e o código segue o que as tarefas deles
  entregaram.
- **O histórico do frame** traz uma Mensagem de ontem, com o texto em tom claro herdado da cópia; a
  captura traz uma de hoje. A posição, o avatar de 36 e o aviso logo abaixo batem.

## Conferência

As 2 capturas (o estado nos dois temas) e a exportação do frame foram geradas na pasta desta tarefa
e conferidas pelo usuário em 2026-12-21, que deu o de acordo. Elas foram apagadas antes do commit
(`AGENTS.md` da raiz, "Planejamento").
