# Plano da F04-T04: Perfil pelo autor da Mensagem

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado uma Pessoa com Sessão, quando ela pede o perfil de outra Pessoa, então recebe 200 com
  `person`, só com `id`, `name` e `username`, sem o e-mail; quando pede o próprio, recebe o dela.
- Quando pede o perfil por um id que não é UUID, por um UUID sem Pessoa ou pelo id de uma Pessoa
  apagada no banco, então recebe 404 `not_found`, com o mesmo corpo nos três.
- O documento gerado do contrato é igual ao snapshot gravado.

**Teste previsto:** e2e da API, `test/people.e2e-spec.ts`, `describe('GET /v1/people/:id (e2e)')`:
"responde com o perfil de outra Pessoa", "responde com o próprio perfil", "o id malformado, o
inexistente e o da Pessoa apagada respondem 404"; `test/openapi.e2e-spec.ts`, o snapshot.

### CA2

**Marca:** teste no Playwright

**Cenário:** Dado Mensagens da `otherPerson` e da `extraPerson` no `testChannel`, quando a `person`
clica no nome da `otherPerson`, então o painel "Perfil" abre à direita da Conversa, com o nome e o
@usuário dela. Quando, com o painel aberto, ela clica no avatar da `extraPerson`, então o painel
passa a mostrar a `extraPerson`. O alcance por Tab é provado no CA5.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/perfil-pelo-autor-num-canal.spec.ts`.

### CA3

**Marca:** teste no Playwright

**Cenário:**
- Perfil: no cenário do CA2, o painel mostra Cargo, Telefone, Status e Presença, cada um com "—", e
  nenhum indicador de Presença.
- Pessoa não encontrada: dado uma Mensagem da `extraPerson` já na tela, quando a `extraPerson` é
  apagada no banco e a `person` clica no nome dela, então o painel mostra "Este perfil não está mais
  disponível." e nenhum campo.
- Carregando e erro: com a Server Action do perfil presa pelo `page.route`, o painel mostra o
  Carregando (`aria-busy`); quando ela falha, mostra "Não foi possível carregar o perfil" e "Tentar
  de novo"; liberada, "Tentar de novo" mostra o perfil.

**Teste previsto:** Playwright, em `e2e/04-conversas-diretas-e-perfis/`:
`perfil-pelo-autor-num-canal.spec.ts` (o perfil), `perfil-pessoa-nao-encontrada.spec.ts` e
`perfil-erro-ao-carregar.spec.ts`. A forma de cada estado é conferida no CA8.

### CA4

**Marca:** teste no Playwright

**Cenário:**
- Dado uma Conversa direta com Mensagem entre a `person` e a `otherPerson` (fixture
  `directConversation`), quando a `person` abre o perfil da `otherPerson` num Canal e clica em
  "Enviar mensagem", então o botão fica em "Abrindo", ela cai na mesma Conversa direta, o painel
  fecha e o foco vai ao campo de Mensagem.
- Quando a `person` abre o próprio perfil por uma Mensagem dela e clica em "Enviar mensagem", então
  cai na Conversa consigo mesma, com "(você)".
- Com a Server Action de abrir falhando pelo `page.route` (instalada depois de o perfil carregar),
  então o painel continua aberto, com "Não foi possível abrir a conversa. Tente de novo.", e o
  endereço não muda.

**Teste previsto:** Playwright, em `e2e/04-conversas-diretas-e-perfis/`:
`perfil-enviar-mensagem.spec.ts`, `perfil-proprio.spec.ts` e
`perfil-enviar-mensagem-falha.spec.ts`.

### CA5

**Marca:** teste no Playwright

**Cenário:**
- Só pelo teclado: a `person` chega ao nome da `otherPerson` por Tab, abre o painel com Enter, e o
  foco vai ao título "Perfil" do painel; Tab chega a "Fechar perfil" e a "Enviar mensagem"; Esc
  fecha o painel, e o foco volta ao nome que o abriu. Reaberto, "Fechar perfil" com Enter faz o
  mesmo.
- Endereço: com o painel aberto, quando a `person` vai a outro Canal pela barra lateral, então o
  painel some; ao voltar ao `testChannel`, ele continua fechado.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/perfil-pelo-teclado.spec.ts`
(teclado) e `perfil-pelo-autor-num-canal.spec.ts` (endereço).

### CA6

**Marca:** teste no Playwright

**Cenário:** a suíte tem os cenários da tarefa, cada um com o arquivo dele, e o plano de testes e2e
da F04 os descreve, na seção 3 de `e2e/plans/04-conversas-diretas-e-perfis.plan.md`:
- o perfil pelo autor de uma Mensagem num Canal, com os campos em "—" (CA2, CA3, CA5);
- "Enviar mensagem" levando à Conversa direta que já existe (CA4);
- o próprio perfil (CA4);
- o fluxo só pelo teclado (CA5);
- o axe no painel aberto com o perfil de outra Pessoa, sem violações.

**Teste previsto:** Playwright, os arquivos do CA2 ao CA5 e
`e2e/04-conversas-diretas-e-perfis/acessibilidade-painel-de-perfil.spec.ts`.

### CA7

**Marca:** documento

**Cenário:** Quem revisa abre o `docs/lld.md` e encontra:
- em "Interfaces", tabela "API do chat: Sessão e Pessoa", `GET /v1/people/:id`;
- em "Módulos da API do chat", o perfil na linha do `people`;
- em "Cliente", tabela "Telas", a linha do painel de perfil no lugar de "Perfil próprio e de outras
  pessoas".

As três entram `planejadas` neste commit de plano e passam a `existe` no PR da tarefa, quando a
forma da rota sai para o snapshot.

### CA8

**Marca:** documento

**Cenário:** Quem revisa abre `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com os frames, em 1440 × 900 e nos temas claro e escuro, de `Painel de perfil / Outra pessoa`,
`Painel de perfil / Próprio perfil`, `Painel de perfil / Pessoa não encontrada` e
`Conversa / Lista / Autor da Mensagem com foco`, cada um com o estado produzido e o resultado. As
capturas ficam na pasta só até o de acordo do usuário.

## Contrato

### GET /v1/people/:id · nova

| Item | O que descreve |
| --- | --- |
| Autenticação | Sessão (cookie) |
| Parâmetros de caminho | `id`, string, obrigatório. Não é validado como UUID na entrada: o valor que não é UUID responde 404, como as rotas de Conversa (LLD, "Segurança") |
| Resposta de sucesso | 200 com `person`: `{ id, name, username }`. `id` é string (UUID); `name`, string; `username`, string, sem o @. Sem o `email` do `PersonResponse` |
| Erros | 401 `unauthenticated`; 404 `not_found` para o id malformado, o UUID sem Pessoa e a Pessoa apagada |

As tabelas e os eventos não mudam.

## Verificação do contrato

- `GET /v1/people/:id`:
  - 200 com o perfil de outra Pessoa e com o próprio · CA1;
  - 404 `not_found` no id malformado, no inexistente e no apagado · CA1;
  - 401 vem do guard global, já provado nos 401 das outras rotas; não precisa de teste próprio.

## Decisões

- **A rota fica no `people`, sem o `conversations`.** O perfil não confere Conversa, e o
  `PeopleService` ganha `findProfile(id)`, que recusa o id que não é UUID com o `isUUID` do
  `class-validator`, como o `ConversationsService`, e lê a Pessoa pelo repository.
- **O 404 reusa o `PersonNotFoundError`** de `conversations.errors.ts`, o mesmo de
  `POST /v1/direct-conversations`, para os dois devolverem o mesmo código e a mesma mensagem.
- **A resposta é `PersonProfileResponse`,** com `person` do tipo `PersonSummaryResponse`
  (`PickType(PersonResponse, ['id', 'name', 'username'])`), sem o e-mail: o e-mail não é parte do
  perfil (PRD, H4).
- **O painel não é modal.** É um `<aside aria-labelledby>` ao lado do `<main>`, na casca, com
  `w-panel` e o `slide-in` do design system (sem animação com `prefers-reduced-motion`). A Conversa
  continua usável com ele aberto, como no frame.
- **O estado do painel mora num provider de cliente na casca** (`ProfilePanelProvider`), com a
  Pessoa aberta, o endereço em que abriu e o botão que o abriu. Como no `NewConversationDialog`, o
  painel fica aberto só enquanto o endereço é o mesmo em que abriu; a troca de endereço zera o
  estado durante a renderização, então voltar ao endereço não o reabre.
- **Foco.** Abrir leva o foco ao título "Perfil" do painel (`tabIndex={-1}`), também ao trocar de
  Pessoa, para o teclado não atravessar o histórico até o painel. Esc dentro do painel e "Fechar
  perfil" devolvem o foco ao botão que o abriu, se ele ainda está no documento. Quando o painel
  fecha porque o endereço mudou, o botão que o abriu saiu com a página, e o foco segue a página
  nova: em "Enviar mensagem", o campo de Mensagem (PRD, H5), como em "Nova conversa".
- **Uma parada de Tab por Mensagem.** O nome do autor é o botão alcançável por Tab, com o nome como
  rótulo. O avatar é outro botão, com o mesmo efeito, fora da ordem do Tab (`tabIndex={-1}`,
  `aria-hidden`), para o leitor de tela não ouvir o nome duas vezes. O contorno de foco do nome
  aparece em volta do avatar e do nome juntos, como no frame `Autor da Mensagem com foco`.
- **A leitura do perfil é a Server Action `getProfile(personId, returnPath)`,** com o mesmo
  tratamento do 401 das outras (apaga o cookie e leva a Entrar com o `voltar`). Ela devolve `ok`
  com a Pessoa, `not_found` ou `failed`. O painel descarta a resposta de uma Pessoa que não é mais
  a do painel, como a busca descarta a que ficou para trás.
- **"Tentar de novo" no erro ao carregar** lê o perfil de novo; o frame `Erro ao carregar` o traz.
- **"Enviar mensagem" usa a Server Action `openDirectConversation` da tarefa 02** dentro de um
  `useTransition`: "Abrindo" enquanto a transição está pendente; na falha, o aviso do frame abaixo
  do botão. O painel fecha quando a transição termina sem falha, e não só quando o endereço muda,
  porque "Enviar mensagem" no perfil da outra Pessoa da Conversa direta aberta leva ao mesmo
  endereço.
- **Os campos vazios são texto fixo** ("—"), sem vir da API, até a F09.
- **O avatar do painel** é o `Avatar` de iniciais, no tamanho do frame (96 px) pelo `className`.

## Arquivos e interfaces

**API do chat**
- `src/people/people.service.ts`: `findProfile(id): Promise<Person>`.
- `src/people/people.repository.ts`: `findById(id)`.
- `src/people/people.dto.ts`: `PersonSummaryResponse` e `PersonProfileResponse`.
- `src/people/people.controller.ts`: `GET v1/people/:id`.
- `openapi.json`: regravado pelo `pnpm openapi`.
- Testes: o `describe` novo em `test/people.e2e-spec.ts`.

**Web**
- `src/app/services/chat-api.ts`: `getPerson(token, id)`, com os resultados `ok`, `not_found`,
  `unauthenticated` e `unavailable`.
- `src/app/actions/get-profile.ts`: a Server Action `getProfile`.
- `src/app/components/profile-panel-context.tsx`: `ProfilePanelProvider` e `useProfilePanel()`, com
  `open(personId, trigger)` e `close()`.
- `src/app/components/profile-panel.tsx`: o `ProfilePanel`, com Carregando, perfil, Pessoa não
  encontrada, erro ao carregar, Abrindo e falha ao abrir.
- `src/app/components/message-author.tsx`: os botões do avatar e do nome do autor.
- `src/app/components/message-item.tsx`: usa o `MessageAuthor`.
- `src/app/(app)/(shell)/layout.tsx`: envolve a casca no `ProfilePanelProvider` e põe o
  `ProfilePanel` depois do `<main>`.
- `e2e/fixtures.ts`: `profilePanel(page)` e `messageAuthor(history, person)`.
- `e2e/04-conversas-diretas-e-perfis/*.spec.ts` dos cenários e a seção 3 de
  `e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

## Testes existentes que mudam

- `test/openapi.e2e-spec.ts`: o snapshot muda pela rota nova.
- Os testes do Playwright que acham o nome do autor de uma Mensagem por texto continuam valendo: o
  nome segue visível, agora dentro de um botão.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, seção "Interfaces", tabela "API do chat: Sessão e Pessoa": `GET /v1/people/:id`,
  `planejada`, com a forma apontando para a spec da F04 até o snapshot.
- `docs/lld.md`, seção "Módulos da API do chat": a linha do `people` ganha "Alteração `planejada`:
  o perfil de uma Pessoa".
- `docs/lld.md`, seção "Cliente", tabela "Telas": a linha "Perfil próprio e de outras pessoas" dá
  lugar à do painel de perfil, `planejada`; editar o próprio perfil e a Presença fica nela como da
  F09.
- `tarefa.md` desta tarefa: o Status passa a "em andamento".
