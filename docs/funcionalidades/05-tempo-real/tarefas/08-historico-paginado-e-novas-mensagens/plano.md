# Plano da F05-T08: Histórico paginado e "Novas mensagens"

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste no Playwright

**Cenário:**
- Dado um Canal com 60 Mensagens gravadas pela fixture, quando a Pessoa abre o Canal e rola o
  Histórico até o topo com o mouse, então a página anterior é pedida com o `before` da Mensagem
  mais antiga mostrada, as Mensagens mais antigas aparecem acima, e a Mensagem que estava no topo
  da tela antes da carga continua na mesma posição.
- Dado o mesmo Canal, quando a Pessoa leva o foco ao Histórico e aperta Home, então a página
  anterior carrega como pela rolagem do mouse.

**Teste previsto:** Playwright, em `e2e/05-tempo-real/`:
- `historico-carrega-anteriores-ao-rolar.spec.ts`, "rolar até o topo carrega as Mensagens
  anteriores sem mover a que estava na tela";
- `historico-carrega-anteriores-pelo-teclado.spec.ts`, "o Home no Histórico carrega as Mensagens
  anteriores".

### CA2

**Marca:** teste no Playwright

**Cenário:**
- Dado um Canal com 60 Mensagens e a leitura da página anterior segura pelo teste, quando a Pessoa
  rola até o topo, então o topo mostra o carregamento.
- Dado a leitura da página anterior falhando, quando a Pessoa rola até o topo, então o topo mostra
  "Não foi possível carregar as mensagens anteriores." e "Tentar de novo", as 50 Mensagens já
  mostradas continuam na lista, e o começo do Canal não aparece; quando a leitura volta a
  funcionar e a Pessoa aciona "Tentar de novo", então as anteriores carregam.
- Dado o Canal com 60 Mensagens, quando a Pessoa rola até o topo e a segunda página chega com
  `has_more: false`, então o começo do Canal aparece acima da primeira Mensagem, e nenhuma outra
  leitura é pedida.

**Teste previsto:** Playwright, em `e2e/05-tempo-real/`:
- `historico-carregando-e-falha-ao-carregar.spec.ts`, "o topo mostra o carregamento e, na falha,
  Tentar de novo, sem perder as Mensagens mostradas";
- `historico-mostra-o-comeco-no-fim.spec.ts`, "o começo do Canal só aparece depois da última
  página".

### CA3

**Marca:** teste no Playwright

**Cenário:**
- Dado duas Pessoas no Canal com 60 Mensagens, e a primeira lendo mais acima, quando a outra envia
  uma Mensagem, então a tela da primeira não se mexe (a Mensagem que ela lia fica na mesma
  posição), e a pílula "Novas mensagens" aparece, sem número; quando ela clica na pílula, então a
  lista vai ao fim, a Mensagem nova fica visível, e a pílula some.
- Dado a primeira Pessoa lendo acima com a pílula na tela, quando ela rola até o fim, então a
  pílula some.
- Dado a pílula na tela, quando a Pessoa chega a ela por Tab e aperta Enter, então a lista vai ao
  fim, e o foco vai para o campo de Mensagem.
- Dado a Pessoa lendo acima, quando ela envia uma Mensagem nesta aba, então a lista vai ao fim, e a
  pílula não aparece.
- Dado a Pessoa com duas abas no Canal, lendo acima na segunda, quando ela envia uma Mensagem pela
  primeira, então a segunda mostra a pílula, como com a Mensagem de outra Pessoa.

**Teste previsto:** Playwright, em `e2e/05-tempo-real/`:
- `novas-mensagens-aparece-e-leva-ao-fim.spec.ts`, "lendo acima, a Mensagem de outra Pessoa não
  mexe na tela e mostra a pílula, que leva ao fim";
- `novas-mensagens-some-ao-rolar-ate-o-fim.spec.ts`, "a pílula some quando a lista chega ao fim
  pela rolagem";
- `novas-mensagens-pelo-teclado.spec.ts`, "a pílula é alcançada por Tab e leva ao fim com Enter";
- `novas-mensagens-envio-leva-ao-fim.spec.ts`, "a Mensagem enviada nesta aba leva ao fim sem a
  pílula, e a outra aba mostra a pílula".

### CA4

**Marca:** teste no Playwright

**Cenário:** A suíte do CA1 ao CA3 cobre a paginação, o começo da Conversa, a pílula e o teclado,
com uma Conversa de 60 itens gravada pela fixture. O axe roda no Canal com a pílula na tela e o
Histórico rolado acima, sem violações.

**Teste previsto:** Playwright, `e2e/05-tempo-real/acessibilidade-novas-mensagens.spec.ts`, "o
Canal com a pílula Novas mensagens não tem violações do axe-core".

### CA5

**Marca:** documento

**Cenário:** Quem revisa encontra, em `validacao-visual.md` na pasta desta tarefa, o topo
carregando, o topo com falha, o começo da Conversa depois da última página e a pílula, com e sem
foco, em 1440 × 900, nos temas claro e escuro, comparados com os frames `Conversa / Lista /
Carregando anteriores`, `Conversa / Lista / Falha ao carregar anteriores`, `Conversa / Lista /
Começo depois da última página`, `Conversa / Lista / Novas mensagens abaixo` e `Conversa / Lista /
Novas mensagens abaixo com foco`.

## Contrato

O contrato não muda. A web passa a pedir a página anterior pela rota que já existe,
`GET /v1/conversations/:id/messages` com o `before`, pela Server Action `listHistoryPage`, que já
existe desde a F05-T02.

## Verificação do contrato

Nenhum item novo. A leitura com o `before` e o `has_more` é exercida pelo CA1 e pelo CA2.

## Decisões

- **Sentinela.** Um elemento no topo do Histórico, observado por um `IntersectionObserver` com o
  contêiner de rolagem como raiz e uma margem de uma tela acima, pede a próxima página pelo
  `setSize` da paginação infinita quando aparece. Ele só pede quando a última página traz
  `has_more: true`, nenhuma leitura está em curso e a última não falhou. Como o observador só olha a
  posição, a rolagem pelo teclado carrega como a do mouse.
- **Histórico alcançável pelo teclado.** O contêiner de rolagem recebe `tabIndex={0}`, para as
  setas, o Page Up e o Home rolarem o Histórico (PRD, H10) e o axe não acusar região rolável sem
  foco. Ele fica entre o cabeçalho e o campo de Mensagem na ordem do Tab.
- **Mensagem visível no lugar.** O contêiner continua em `flex-col-reverse`, em que a posição da
  rolagem é contada a partir do fim: os itens que entram acima não movem os que estão na tela. Para
  os itens que entram no fim enquanto a Pessoa lê acima, a lista guarda, antes de cada mudança, a
  distância do topo da tela ao item que está nela e a devolve depois, se o navegador não a
  preservou.
- **Topo do Histórico.** Enquanto a página anterior carrega, o topo mostra o `Spinner` numa linha de
  48 px, com o nome acessível "Carregando mensagens anteriores". Na falha, a mesma linha mostra o
  ícone de alerta, "Não foi possível carregar as mensagens anteriores." e o botão "Tentar de
  novo", como nos frames. "Tentar de novo" pede só a página que falhou, e o sentinela não tenta
  sozinho depois de uma falha.
- **Começo da Conversa.** O Server Component passa sempre o começo (o `ConversationIntro` ou o
  começo da Conversa direta), e a lista o mostra só quando a última página do cache traz
  `has_more: false`. Hoje a página decide pela primeira página, o que esconderia o começo depois da
  paginação.
- **Quando a pílula aparece.** A lista guarda a chave do último item. Quando ela muda e a lista não
  está no fim, a pílula aparece. A página anterior muda o primeiro item, e não o último, e a
  confirmação de uma Mensagem desta aba mantém a chave, então nenhuma das duas mostra a pílula.
- **Fim da lista.** A lista está no fim quando a rolagem está a até 8 px do fim, uma constante do
  componente: o valor absorve o arredondamento da rolagem e não é uma regra do produto, por isso não
  entra no LLD. A rolagem até o fim tira a pílula.
- **Envio nesta aba.** Ao enviar, a lista vai ao fim antes de a Mensagem pendente entrar, e a pílula
  some. A Mensagem enviada pela outra aba chega pelo `history.item_added`, como a de outra Pessoa.
- **A pílula.** Um `NewMessagesPill`, botão na base da lista, centrado e por cima dela, com o ícone
  de seta para baixo e o texto "Novas mensagens", nos tokens do frame (`bg-primary`,
  `text-on-primary`, `rounded-pill`, `shadow-2`, anel de foco visível). Acionada pelo clique ou pelo
  Enter, a lista rola ao fim e a pílula some.
- **Foco depois da pílula.** Acionada a pílula, o foco vai para o campo de Mensagem, onde a Pessoa
  continua depois de ler o que chegou. Na Conversa encerrada, sem campo, o foco vai ao contêiner do
  Histórico.
- **Fixture.** Um atalho `insertMessages(database, { channelId, authorId, count })` grava as
  Mensagens com datas crescentes e ids na mesma ordem, como o `insertMessage`, numa consulta só.

## Arquivos e interfaces

- `apps/web/src/app/components/channel-conversation.tsx`: o sentinela, o topo do Histórico, o
  começo da Conversa pela última página, a pílula, o contêiner focável e a ida ao fim no envio.
- `apps/web/src/app/hooks/use-history-scroll.ts` (novo): a posição da lista em relação ao fim, a
  preservação da Mensagem visível, a chave do último item e o estado da pílula; devolve
  `isAtEnd`, `hasNewItems` e `scrollToEnd()`.
- `apps/web/src/app/hooks/use-conversation-history.ts`: devolve também `loadOlder()`,
  `retryOlder()` e o estado da página anterior (carregando, falhou, sem mais).
- `apps/web/src/app/components/history-top.tsx` (novo): a linha do topo, carregando ou com falha.
- `apps/web/src/app/components/new-messages-pill.tsx` (novo): o `NewMessagesPill`.
- `apps/web/src/app/(app)/(shell)/canais/[id]/page.tsx` e
  `apps/web/src/app/(app)/(shell)/conversas/[id]/page.tsx`: passam o começo da Conversa sempre.
- `apps/web/e2e/fixtures.ts`: `insertMessages`, e atalhos para a pílula e o topo do Histórico.
- `apps/web/e2e/05-tempo-real/`: os testes do CA1 ao CA4.
- `apps/web/e2e/plans/05-tempo-real.plan.md`: a seção "7. Histórico paginado e Novas mensagens".

## Testes existentes que mudam

Os testes pelo teclado que contam os Tabs entre o cabeçalho e o campo de Mensagem ganham uma parada,
a do Histórico, se algum contar. Os que usam o `tabUntilFocused` não mudam. Os testes que olham o
começo da Conversa continuam valendo, porque a primeira página de um Canal curto já traz
`has_more: false`.

## Mudança de dados

Nenhuma.

## Documentos atualizados

Nenhum. O LLD já registra a paginação pelo `before` em "Interfaces" e as páginas do Histórico na
paginação infinita em "Leituras e tempo real"; o comportamento da rolagem e da pílula fica na spec
da F05, "BFF e telas".
