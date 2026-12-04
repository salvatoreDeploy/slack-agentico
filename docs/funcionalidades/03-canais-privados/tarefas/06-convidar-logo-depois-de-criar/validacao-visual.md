# Validação visual: Convidar logo depois de criar (F03-T06)

Registro do CA3 da F03-T06, feito em 2026-12-04. Compara o diálogo "Convidar pessoas" no modo de
criação com os frames do Pencil (`slack-ia.pen`), como manda o `docs/design-system.md`, "Validação
visual".

## Como os estados foram produzidos

Com o Playwright no contêiner `e2e`, contra o `pnpm dev`, em 1440 × 900, por um teste temporário
que não ficou no repositório. A `person` criou pela tela um Canal privado com o nome da fixture
`createdChannelName`, e o diálogo abriu em seguida. As fixtures `otherPerson` e `extraPerson`
deram as Pessoas escolhidas. Tudo foi apagado no fim.

| Estado | Frame | Como foi produzido |
| --- | --- | --- |
| Escolhidas | `Diálogos / Convidar pessoas / Escolhidas` | A `otherPerson` e a `extraPerson` escolhidas e a busca "e2e", com quem já participa |
| Ninguém encontrado | `Diálogos / Convidar pessoas / Ninguém encontrado` | Busca de um termo que não casa com ninguém |
| Enviando | `Diálogos / Convidar pessoas / Enviando` | Clique em "Convidar", com a Server Action do Convite segurada pelo `page.route` |
| Falha ao convidar | `Diálogos / Convidar pessoas / Falha ao convidar` | A mesma chamada, abortada |

O tema escuro foi ligado com `data-theme="dark"` na raiz, e cada estado foi capturado nos dois
temas.

## Resultado

| Item | Frame | Código | Resultado |
| --- | --- | --- | --- |
| Título | "Convidar pessoas para #planejamento-q4" | "Convidar pessoas para #<nome>" | Igual |
| Descrição | "Só quem está no canal vê as mensagens dele.", sem o aviso de histórico | A mesma, pela `description` do `InvitePeopleDialog` | Igual |
| Botão da esquerda | "Pular", secundário | "Pular", pelo `dismissLabel` | Igual |
| Corpo, fichas, resultados e estados | Os mesmos do modo normal | O mesmo `InvitePeopleDialog`, validado na F03-T05 (`validacao-visual.md` dela) | Igual |
| Por trás do diálogo | O Canal com o cabeçalho e o começo | O Canal novo, com o cadeado, a contagem "1" e o começo do Canal | Igual |
| Tema escuro | Sem variables no arquivo (F02-T01) | Tokens do tema escuro | Coerente |

## Diferenças que ficam

As mesmas da F03-T05, porque o corpo do diálogo é o mesmo: o check no resultado escolhido, a ficha
pouco destacada no tema escuro e o peso do nome.

As capturas da conferência ficam na pasta da tarefa até o de acordo do usuário e são apagadas
antes do commit (`AGENTS.md` da raiz, "Planejamento").
