# Plano da F03-T05: Convidar pela lista de Participantes

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado da Ana, quando ela busca:
  - o começo da segunda palavra do nome de uma Pessoa, então a acha;
  - o começo do @usuário, então acha a Pessoa;
  - um pedaço do meio de uma palavra, então não a acha;
  - o termo com maiúsculas e sem acento ("JOSE"), então acha "José";
  - o termo com espaços nas pontas, então o resultado é o mesmo do termo cortado.
- Com onze Pessoas que casam com o termo, a resposta traz dez, em ordem de nome.
- Cada Pessoa vem com `id`, `name`, `username` e `is_participant`: `true` em quem já participa,
  inclusive a própria Ana, e `false` nas outras.
- `%` e `_` no termo valem como texto, e não como curinga.
- Erros:
  - o termo vazio ou só com espaços, e a falta de `q` ou de `conversation_id`, respondem 400
    `validation_failed`;
  - um Canal público responde 422 `conversation_not_private`;
  - o id malformado, a Conversa inexistente e o Canal privado de que a Ana não participa
    respondem o mesmo 404 `not_found`;
  - sem Sessão, 401.
- O snapshot do contrato é igual ao gravado.

**Teste previsto:** e2e da API, `test/people.e2e-spec.ts`:
- "acha pelo começo de qualquer palavra do nome";
- "acha pelo começo do @usuário";
- "não acha pelo meio de uma palavra";
- "não diferencia maiúsculas e acentos";
- "corta o termo nas pontas";
- "devolve no máximo 10, em ordem de nome";
- "marca quem já participa com is_participant";
- "% e _ no termo não são curinga";
- "%s responde 400" (o `it.each` do termo vazio, do termo só com espaços, sem `q` e sem
  `conversation_id`);
- "num Canal público responde 422";
- "%s responde o mesmo 404" (o `it.each` dos três casos);
- "responde 401 sem Sessão";
- `test/openapi.e2e-spec.ts`, que já existe.

A extensão `unaccent` é provada pelo caso dos acentos, que falha sem ela.

### CA2

**Marca:** teste no Playwright

**Cenário:**
- **Abertura:** dado um Canal privado da `person`, quando ela abre a lista de Participantes e
  clica em "Convidar pessoas", então a lista dá lugar ao diálogo "Convidar pessoas para #nome",
  com o aviso "Quem você convidar vê todo o histórico do canal.", e o foco fica no campo de busca.
- **Busca:**
  - ao digitar o @usuário da `otherPerson`, os resultados mostram o nome e o @usuário dela;
  - digitando sem pausa, sai uma busca só, depois da espera;
  - uma busca lenta que termina depois de uma mais nova não troca os resultados da mais nova.
- **Participante:** ao buscar o @usuário da própria `person`, o resultado tem a marca
  "Participante" e não pode ser escolhido, nem pelo clique nem pelo Enter.
- **Escolhas:** escolher a `otherPerson` e a `extraPerson` cria duas fichas, cada uma com o botão
  "Tirar <nome>". Tirar uma ficha a tira das escolhas.
- **Estados:**
  - Ninguém encontrado: um termo que não casa com ninguém mostra "Ninguém encontrado com esse nome
    ou @usuário.";
  - Enviando: o botão "Convidar" fica ocupado durante o Convite;
  - Falha ao convidar: com a Server Action do Convite bloqueada, o diálogo continua aberto com as
    fichas e mostra "Não foi possível convidar as pessoas. Tente de novo.".

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `convidar-pela-lista.spec.ts`: a abertura, a busca, as fichas e o "Participante";
- `convidar-busca-espera-e-descarta.spec.ts`: a busca única depois da espera e a resposta antiga
  descartada, com a Server Action da busca segurada pelo `page.route`;
- `convidar-ninguem-encontrado.spec.ts`;
- `convidar-falha-ao-convidar.spec.ts`: Enviando e a falha, com a Server Action do Convite
  segurada e depois bloqueada.

### CA3

**Marca:** teste no Playwright

**Cenário:** Dado o diálogo com a `otherPerson` e a `extraPerson` escolhidas, quando a `person`
clica em "Convidar", então o diálogo fecha, o foco volta ao botão da contagem, o botão passa de
"1 participante" a "3 participantes", e o histórico mostra o Aviso "@<person> convidou @<other> e
@<extra>", sem recarregar a página.

**Teste previsto:** Playwright, `e2e/03-canais-privados/convidar-pela-lista.spec.ts` (o mesmo do
CA2).

### CA4

**Marca:** teste no Playwright

**Cenário:**
- **Convite com Aviso e contagem:** o CA3.
- **Pessoa convidada:** dado um Canal privado com uma Mensagem da `person`, quando ela convida a
  `otherPerson` pela tela, e a `otherPerson` entra em outro navegador, então o Canal aparece na
  barra lateral dela, com o cadeado, e o histórico mostra a Mensagem anterior e o Aviso.
- **Ninguém encontrado e falha:** os do CA2.
- **Teclado:** Tab até o botão da contagem, Enter abre a lista; Tab até "Convidar pessoas", Enter
  abre o diálogo; no campo, digitar, Seta para baixo e Enter escolhem um resultado; Tab chega ao
  "Tirar <nome>" de uma ficha, e Enter a tira; Tab até "Convidar", Enter convida; o diálogo fecha,
  e o foco volta ao botão da contagem. Num diálogo aberto de novo, o Esc o fecha, e o foco volta
  ao mesmo botão.
- **Acessibilidade:** o `@axe-core/playwright` no diálogo com resultados e com fichas, sem
  violações.

**Teste previsto:** Playwright, em `e2e/03-canais-privados/`:
- `convidar-pela-lista.spec.ts`: o Convite, com o Aviso e a contagem;
- `pessoa-convidada-ve-o-canal.spec.ts`;
- `convidar-ninguem-encontrado.spec.ts` e `convidar-falha-ao-convidar.spec.ts`;
- `convidar-pelo-teclado.spec.ts`;
- `acessibilidade-dialogo-convidar.spec.ts`.

### CA5

**Marca:** documento

**Cenário:** Quem revisa abre o `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames `Diálogos / Convidar pessoas / Pela lista de Participantes`, `Escolhidas`, `Ninguém
encontrado`, `Enviando` e `Falha ao convidar`, e `Conversa / Sobreposições / Participantes do
canal privado` (agora com o botão "Convidar pessoas"), nos temas claro e escuro, em 1440 × 900, e
como cada estado foi produzido. Os frames dos quatro estados estão no modo de criação: a comparação
deles ignora o botão da esquerda e a descrição, que são do modo de criação (F03-T01, "Os estados
valem nos dois modos").

## Contrato

### GET /v1/people · nova

| Item | Descrição |
| --- | --- |
| Autenticação | Sessão, pelo cookie `session` |
| Parâmetros de consulta | `q`, string, obrigatório, não vazio depois do corte das pontas; `conversation_id`, string, obrigatório; um valor que não é UUID recebe 404 |
| Resposta de sucesso | 200 com `{ people: [{ id, name, username, is_participant }] }`, até o `tamanho da busca de Pessoas`, em ordem de nome e, no empate, de @usuário |
| Erros | 400 `validation_failed` (`q` ausente ou vazio, `conversation_id` ausente); 401 `unauthenticated`; 404 `not_found` (id malformado, Conversa inexistente, Conversa sem participação de quem pede); 422 `conversation_not_private` |

### Extensão `unaccent` · chat · nova

A migração cria a extensão com `CREATE EXTENSION IF NOT EXISTS unaccent`, e o `down` a remove. A
`unaccent` é uma extensão confiável do Postgres, que o dono do banco (`chat`) cria sem
superusuário. A busca não tem índice (ver "Decisões", "Sem índice").

### Página `/canais/<id>` (web) · alterada

No Canal privado, a lista de Participantes ganha o botão "Convidar pessoas", que abre o diálogo de
Convite. Duas Server Actions novas, chamadas pelo diálogo:
- **Busca:** `searchPeople(conversationId, term)` chama `GET /v1/people` e devolve as Pessoas, ou a
  falha. Sem efeito na página.
- **Convite:** `invitePeople(conversationId, personIds)` chama `POST …/participants` e, no sucesso
  (201 ou 200), revalida o caminho do Canal.

Nas duas, o 401 apaga o cookie e manda para Entrar com o `voltar` do Canal (LLD, "Sessão no
cliente").

## Verificação do contrato

| Item | Critério |
| --- | --- |
| `GET /v1/people` 200, com a comparação, o limite, a ordem e `is_participant` | CA1 |
| `GET /v1/people` 400, 401, 404 e 422 | CA1 |
| Extensão `unaccent` | CA1 (o caso dos acentos) |
| Server Action da busca | CA2 |
| Server Action do Convite e a revalidação | CA3 |
| O 401 nas duas Server Actions | Sem teste próprio: o mesmo caminho do envio de Mensagem e da criação de Canal, já provado na F02 |

## Decisões

- **Busca no módulo `people`.** Como manda a spec ("Módulos da API do chat"). Um
  `PeopleController` novo, com `GET v1/people`. O `PeopleModule` passa a importar o
  `ConversationsModule`, sem ciclo, porque o `conversations` não importa o `people`.
- **Conferência.** A forma da entrada (400) vem do DTO. Depois, o `assertCanInvite` do
  `conversations`, o mesmo do Convite: o 404 da participação vem antes do 422 do tipo. A busca é a
  do Convite, e a conferência é a mesma.
- **Comparação.** Na consulta: `unaccent(lower(name))` começa com o termo, ou tem o termo depois de
  um espaço; ou `username` começa com o termo. O termo passa pelo mesmo `unaccent(lower(…))`, e o
  `\`, o `%` e o `_` dele são escapados para o `LIKE`. O `is_participant` vem de um `EXISTS` na
  `participations`. A ordem é a da lista de Participantes: nome e, no empate, @usuário.
- **Sem índice.** A consulta varre `people`. O `unaccent` não é `IMMUTABLE` e não entra num índice
  sem uma função própria, e o Workspace é pequeno (product brief). Um índice entra quando uma
  medição pedir.
- **Sem teto no termo.** Um termo mais comprido que o `tamanho do nome` só não acha ninguém, e o
  tamanho do endereço já é limitado pelo servidor HTTP.
- **Server Actions.** A busca e o Convite são Server Actions, como manda a spec ("BFF e telas"),
  em `src/app/actions/search-people.ts` e `invite-people.ts`. O Convite revalida só o caminho do
  Canal: a contagem, a lista e o histórico vêm da página relida (F03-T03, "Revalidação da
  contagem"), e o `ChannelConversation` recebe o Aviso nas `initialMessages`.
- **Espera e resposta antiga.** O diálogo espera a `espera da busca de Pessoas` depois da última
  tecla e numera cada busca. Uma resposta que chega depois de uma busca mais nova é descartada. O
  termo vazio, depois do corte, não busca e esconde os resultados.
- **Um diálogo só.** O `ChannelParticipants` guarda qual conteúdo o diálogo mostra: a lista ou o
  Convite. "Convidar pessoas" troca a lista pelo Convite, no mesmo `Dialog` do Radix, que devolve o
  foco ao botão da contagem quando fecha, inclusive depois do Convite. É o que o PRD pede (H5): o
  foco volta ao botão que abriu, e o botão "Convidar pessoas" some com a lista.
- **Combobox.** O campo é `role="combobox"`, com `aria-controls` na lista de resultados
  (`role="listbox"`) e `aria-activedescendant` no resultado ativo. Os resultados ficam no corpo do
  diálogo, abaixo das fichas, como nos frames, e não num popup. Por isso:
  - as setas movem o resultado ativo;
  - o Enter escolhe o resultado ativo ou tira a escolha dele;
  - o Esc fecha o diálogo, pelo Radix.
  
  O resultado escolhido fica com `aria-selected`. O de quem já participa fica com
  `aria-disabled` e a marca "Participante", e as setas passam por ele.
- **Fichas.** Cada escolha vira uma ficha com o nome e o botão "Tirar <nome>", que tira a escolha.
  Escolher não apaga o termo, para a Pessoa escolher várias da mesma busca.
- **Falha da busca.** Com 5xx ou falha de rede, a lista mostra "Não foi possível buscar agora.
  Tente de novo.", no lugar dos resultados, no tom da falha ao convidar. Os frames não têm esse
  estado, e o texto segue o da falha ao convidar. A próxima tecla busca de novo.
- **Falha ao convidar.** Qualquer resposta que não é 201, 200 ou 401 mostra a falha do frame, com
  `role="alert"`, e mantém as fichas para a nova tentativa. Nisso entram o 400 de uma Pessoa
  apagada no meio do caminho e a falha de rede. Repetir o Convite não duplica nada (F03-T04).
- **Enviando.** Durante o Convite, o botão "Convidar" fica com o spinner e `aria-busy`. O campo,
  as fichas e o "Cancelar" ficam desabilitados.
- **"Convidar" sem escolhas.** Desabilitado até a primeira escolha.
- **Componentes.** O `InvitePeopleDialog`, Client Component com o conteúdo do diálogo de Convite,
  recebe:
  - o Canal;
  - o `onDone`, chamado no sucesso;
  - o texto do botão da esquerda, "Cancelar" ou "Pular";
  - se mostra o aviso de histórico.
  
  A F03-T06 o reaproveita no modo de criação, sem mudar o componente. A ficha é o `Chip` da
  Pessoa, dentro do mesmo arquivo, porque só o Convite a usa.
- **Busca nos testes.** Os testes buscam pelo @usuário das fixtures, que é único. Os nomes
  "Bruno Outro" e "Carla Extra" se repetem entre os testes que correm em paralelo, e a busca pelo
  nome traria as Pessoas de outros testes. Na API, cada teste cria as próprias Pessoas, com uma
  palavra única no nome.
- **Limite de escolhas.** O diálogo não deixa escolher mais que o `tamanho do Convite`: com 50
  escolhas, os resultados ainda não escolhidos ficam com `aria-disabled`, e abaixo das fichas
  aparece "Convide até 50 pessoas de cada vez.". Assim, a API nunca recebe um pedido acima do
  limite, e a Pessoa sabe por que não consegue escolher mais. A alternativa, dividir o pedido em
  vários Convites, deixaria vários Avisos e contrariaria o "Aviso só" do PRD. O PRD (H3) muda no
  commit de plano. Sem teste próprio: provar pela tela pede 51 Pessoas escolhidas em seis buscas,
  e a regra é conferida na revisão do diff.

## Arquivos e interfaces

**API do chat**

- `migrations/<timestamp>-AddUnaccentExtension.ts`: cria e remove a extensão, escrita à mão.
- `src/people/people.controller.ts`: `GET v1/people`.
- `src/people/people.dto.ts`:
  - `PEOPLE_SEARCH_LIMIT = 10`;
  - `SearchPeopleQuery`, com `q` cortado nas pontas e não vazio, e `conversation_id`;
  - `PersonSearchResultResponse` e `PersonSearchResponse`.
- `src/people/people.repository.ts`: `search(term, conversationId, limit)`.
- `src/people/people.service.ts`: `search(conversationId, personId, term)`, com o
  `assertCanInvite`.
- `src/people/people.module.ts`: importa o `ConversationsModule` e registra o controller.
- `openapi.json`: regravado.
- `test/people.e2e-spec.ts`.

**Web**

- `src/app/services/chat-api.ts`:
  - `PersonSearchResult` e `searchPeople(token, conversationId, term)`, com o resultado `ok`,
    `unauthenticated` ou `unavailable`;
  - `invitePeople(token, conversationId, personIds)`, com o resultado `invited`,
    `unauthenticated` ou `unavailable`.
- `src/app/actions/search-people.ts` e `src/app/actions/invite-people.ts`.
- `src/app/components/invite-people-dialog.tsx`: o conteúdo do diálogo de Convite, com o combobox,
  as fichas e os estados.
- `src/app/components/channel-participants.tsx`: o botão "Convidar pessoas" no rodapé e a troca da
  lista pelo Convite.
- `src/app/(app)/(shell)/canais/[id]/page.tsx`: passa ao `ChannelParticipants` o id do Canal.
- `e2e/fixtures.ts`: `inviteDialog(page)`, `openInvite(page)` e `routeSearch`/`routeInvite`, que
  separam as duas Server Actions pelo corpo da chamada.
- `e2e/03-canais-privados/`:
  - `convidar-pela-lista.spec.ts`;
  - `convidar-busca-espera-e-descarta.spec.ts`;
  - `convidar-ninguem-encontrado.spec.ts`;
  - `convidar-falha-ao-convidar.spec.ts`;
  - `pessoa-convidada-ve-o-canal.spec.ts`;
  - `convidar-pelo-teclado.spec.ts`;
  - `acessibilidade-dialogo-convidar.spec.ts`.
- `e2e/plans/03-canais-privados.plan.md`: a seção desta tarefa.

## Testes existentes que mudam

- `e2e/03-canais-privados/ver-participantes.spec.ts`: o diálogo "Participantes de #nome" passa a
  ter o botão "Convidar pessoas". O teste conferia que ele não existia (CA4 da F03-T03) e passa a
  conferir que ele existe.

## Mudança de dados

Nenhuma além da extensão.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, "Módulos da API do chat": o `people` ganha a "Alteração `planejada`" da busca de
  Pessoas, com a conferência pelo `conversations`.
- `docs/lld.md`, "Interfaces", "API do chat: Sessão e Pessoa": a frase de abertura aponta para a
  spec da F03; a linha nova `GET /v1/people`, `planejada`.
- `docs/lld.md`, "Cliente", tabela de telas: a linha "Convidar para Canal privado (F03)", `a
  detalhar`, vira o diálogo de Convite na página do Canal privado, `planejada`.
- `docs/lld.md`, "Valores e configuração": o `tamanho da busca de Pessoas`, 10, e a `espera da
  busca de Pessoas`, 250 ms, os dois constantes.

No PRD da F03, H3: "Não há limite de Pessoas escolhidas de uma vez nem de Participantes num Canal
privado." passa a "Não há limite de Participantes num Canal privado; um Convite leva até 50
Pessoas de cada vez."
