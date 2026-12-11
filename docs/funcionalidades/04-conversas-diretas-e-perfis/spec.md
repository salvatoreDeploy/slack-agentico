# Spec · F04 · Conversas diretas e perfis

2026-12-08 · Status: pronta · PRD: [prd.md](prd.md)

Como a F04 será construída. O que a Pessoa consegue fazer, os critérios de aceite e o que não é
objetivo estão no PRD. As convenções transversais, os valores e as regras de Conversas e
participação estão no [LLD](../../lld.md) e nas specs da [F02](../02-canais-publicos/spec.md) e da
[F03](../03-canais-privados/spec.md), e esta spec aponta para eles em vez de repeti-los.

## Problema

Só se conversa em Canais, onde tudo chega a um grupo, e não há como saber quem é quem no Workspace
além do nome e do avatar ao lado de uma Mensagem (PRD, seção 1, "Resumo executivo").

## Solução

A seção Conversas diretas da barra lateral abre o diálogo "Nova conversa", que busca Pessoas no
Workspace todo. Escolher uma Pessoa abre a Conversa direta com ela, nova ou já existente. Clicar no
nome ou no avatar do autor de uma Mensagem abre o painel de perfil, com "Enviar mensagem". O fluxo
completo está no PRD, seção 2, "Fluxo principal".

## Histórias de usuário

As histórias H1 a H5 do PRD (seção 2, "Histórias de usuário e critérios de aceite") valem como
estão, com os critérios de aceite de lá. Esta spec acrescenta as que o PRD não detalha:

6. Como Pessoa, quero que dois cliques em "Enviar mensagem", ou a outra Pessoa abrindo a Conversa
   direta comigo ao mesmo tempo, levem à mesma Conversa direta, para nunca haver duas com a mesma
   Pessoa.
7. Como Pessoa, quero que o endereço de um Canal aberto como Conversa direta, ou o contrário, me
   leve ao endereço certo, para um link copiado de outro lugar não falhar à toa.
8. Como Pessoa, quero que a Conversa direta encerrada recuse Mensagens também fora da tela, para
   ninguém escrever numa Conversa que a outra Pessoa nunca vai ler.

## Decisões de implementação

### Conversas e participação (API do chat)

- **Tipo:** o enum de `conversations.type` ganha `direct_conversation` (o `ALTER TYPE` que a F02
  previu). O `CHECK` do nome por tipo já exige o nome nulo fora dos Canais
  ([ADR 0025](../../adr/0025-conversas-numa-tabela-com-tipo.md)).
- **Par da Conversa direta:** a coluna nova `direct_key`, texto, com os dois ids de Pessoa em ordem
  e separados por `:`. Na Conversa consigo mesma, o id aparece duas vezes. Um `CHECK` a exige só na
  Conversa direta, e um índice único parcial (`direct_key IS NOT NULL`) garante uma Conversa direta
  por par (história 6). A coluna não tem chave estrangeira: ela continua de pé quando uma das
  Pessoas é apagada, e é por ela que a API sabe quem era a outra Pessoa.
- **Participação:** a mesma tabela `participations`
  ([ADR 0024](../../adr/0024-participacao-gravada-em-canal-publico.md)). Abrir uma Conversa direta
  grava a participação das duas Pessoas, ou uma só, na Conversa consigo mesma. Criar uma conta não
  toca nas Conversas diretas, e abrir uma não toma o lock consultivo da F02.
- **Abrir:** encontrar ou criar, numa transação. A inserção da Conversa ignora o conflito no
  `direct_key` e, no conflito, lê a que já existe: dois pedidos simultâneos devolvem a mesma.
  A Conversa direta é criada ao abrir, mesmo vazia. O que some ao sair é a linha da barra lateral,
  e não a Conversa (PRD, H2).
- **Conferência de acesso:** a mesma dos Canais. O service de Conversas confere a participação, sem
  olhar o tipo, e o 404 `not_found` cobre o id malformado, a Conversa inexistente e a Conversa sem
  participação (LLD, "Segurança"). Isso fecha a pendência do LLD sobre o lugar da conferência na
  Conversa direta.
- **Outra Pessoa e encerramento:** a API acha a outra Pessoa pelo `direct_key`. Quando o id dela
  não tem mais Pessoa, a outra Pessoa vem `null`, e a Conversa direta está encerrada. A Conversa
  consigo mesma nunca se encerra. Apagar uma Pessoa continua apagando as Mensagens e as
  participações dela, em cascata (spec da F02), e a Conversa fica com a participação de quem
  ficou.
- **Mensagem na Conversa encerrada:** enviar responde 422 `conversation_closed`, e nada é gravado
  (história 8). Ler o histórico continua valendo.

### Busca de Pessoas e perfil (API do chat)

- **Busca:** a mesma rota da F03, `GET /v1/people?q=`, com `conversation_id` agora opcional. Com
  ele, nada muda. Sem ele, a busca vale no Workspace todo, sem conferência de Conversa, com a mesma
  comparação, o mesmo limite (`tamanho da busca de Pessoas`) e a mesma ordem, e `is_participant`
  vem `null`. Bots não existem até a F10.
- **Perfil:** `GET /v1/people/:id` devolve `{ id, name, username }`. Qualquer Pessoa com Sessão lê
  o perfil de qualquer Pessoa. O id malformado e a Pessoa que não existe, ou que foi apagada,
  respondem 404 `not_found`. Cargo, telefone, Status e Presença entram na resposta com a F09.

### Rotas da API do chat

Mudanças e rotas novas, `planejadas`, com Sessão e com o corpo de erro do LLD ("Erros"):

| Rota | Entrada | Sucesso | Erros |
| --- | --- | --- | --- |
| `POST /v1/direct-conversations` · nova | `person_id` | 200 com `conversation`, a Conversa direta que já existia ou a criada agora | `validation_failed` (400), `not_found` (404) |
| `GET /v1/direct-conversations` · nova | — | 200 com `direct_conversations`, as da barra lateral (abaixo) | — |
| `GET /v1/conversations/:id` · alterada | — | 200 com `conversation`; na Conversa direta, `counterpart` e `is_self` | Os da F02 |
| `POST /v1/conversations/:id/messages` · alterada | Os da F02 | Os da F02 | Os da F02 e `conversation_closed` (422) |
| `GET /v1/people` · alterada | `q`; `conversation_id` opcional | 200 com `people`; sem Conversa, `is_participant: null` | `validation_failed` (400); com Conversa, os da F03 |
| `GET /v1/people/:id` · nova | — | 200 com `person` (`{ id, name, username }`) | `not_found` (404) |

- **Forma da Conversa direta:** `id`, `type: direct_conversation`, `is_self` e `counterpart`, que é
  `{ id, name, username }` da outra Pessoa, a própria Pessoa na Conversa consigo mesma, ou `null` na
  Conversa encerrada. `name` e `description` vêm `null`, como manda o tipo.
- **Lista da barra lateral:** só as Conversas diretas da Pessoa com ao menos uma Mensagem. A
  Conversa consigo mesma vem primeiro, depois as outras pela ordem de nome da outra Pessoa, com o
  @usuário como desempate, e as encerradas por último. A ordem de nome é a mesma da lista de
  Participantes da F03. A Conversa aberta e vazia não vem da API: a web a acrescenta (abaixo).
- **Conversa de outro tipo:** `GET /v1/conversations/:id` já devolve o `type`, e a web usa isso
  para levar ao endereço certo (história 7).
- **Códigos de erro novos:** `conversation_closed` (422) entra no tipo de códigos e no mapa de
  status do filter, na tarefa da Conversa encerrada.

### Módulos da API do chat

- **`conversations`:** abre, lista e lê a Conversa direta, acha a outra Pessoa pelo `direct_key` e
  diz se a Conversa está encerrada.
- **`messages`:** recusa a Mensagem na Conversa encerrada, perguntando ao `conversations`.
- **`people`:** a busca sem Conversa e o perfil. A dependência do `conversations` continua só para
  a busca com Conversa.

### BFF e telas (web)

- **Endereço:** a Conversa direta fica em `/conversas/<id>`, como o Canal fica em `/canais/<id>`.
  A página de cada tipo, ao receber uma Conversa do outro tipo, redireciona para o endereço certo
  (história 7). Quem abre o endereço sem Sessão vai para Entrar e volta a ele, como na F02.
- **Chamadas:**
  - Abrir a Conversa direta é uma Server Action, que redireciona para `/conversas/<id>`. A busca e
    o perfil usam a mesma Server Action.
  - A busca é a Server Action da F03, sem a Conversa, com a mesma espera de 250 ms e o descarte da
    resposta que ficou para trás.
  - O perfil é lido por uma Server Action chamada pelo painel, porque o painel não tem endereço
    (PRD, H4).
  - As leituras da página (Conversa, histórico e as listas da barra lateral) são feitas pelos
    Server Components, como na F02.
- **Barra lateral:**
  - A seção Conversas diretas fica abaixo de Canais, com as linhas na ordem da API. Cada linha tem
    o avatar e o nome da outra Pessoa, com "(você)" na Conversa consigo mesma e "alguém" na
    encerrada.
  - O botão da seção (`Mode=new-dm` do SidebarRow) abre "Nova conversa".
  - A página da Conversa direta aberta que não está na lista a informa à barra lateral, por um
    contexto do cliente, e a barra lateral mostra essa linha na posição da ordem enquanto a
    Conversa estiver aberta. Ao sair dela, a linha some. Depois da primeira Mensagem, a página é
    revalidada, e a linha passa a vir da API.
- **"Nova conversa":** o combobox da F03, com as setas, o Enter e o Esc, mas com uma escolha só,
  sem fichas. Antes do primeiro caractere, mostra só "Busque por nome ou @usuário". Cada resultado
  tem o avatar, o nome e o @usuário, com "(você)" na própria Pessoa. Os estados seguem os frames:
  Ninguém encontrado, Abrindo e Falha ao abrir. Escolher fecha o diálogo e leva à Conversa direta,
  com o foco no campo de Mensagem.
- **Conversa direta:**
  - O cabeçalho (o `Kind=dm` do ConversationHeader) mostra o avatar, o nome e o @usuário da outra
    Pessoa, sem a Presença (F09), e "alguém" na encerrada.
  - O estado vazio (`Conversa / Lista / Início da conversa direta`) mostra o avatar, o nome e o
    @usuário da outra Pessoa e o convite para escrever. A Conversa consigo mesma tem o texto do PRD.
  - Na encerrada, o MessageComposer dá lugar ao aviso do PRD.
- **Painel de perfil:**
  - O ProfilePanel abre à direita da Conversa, com `w-panel`. O estado dele mora na casca, e ele
    fecha quando o endereço muda.
  - O nome e o avatar do autor de cada Mensagem viram um botão que abre o painel e guarda o foco
    para devolvê-lo ao fechar. Abrir com o painel já aberto troca a Pessoa do painel.
  - Os campos cargo, telefone, Status e Presença aparecem com o rótulo e "—", sem indicador de
    Presença.
  - "Enviar mensagem" chama a Server Action de abrir, mostra "Abrindo" e, na falha, o estado de
    falha do frame.
  - O 404 do perfil mostra "Pessoa não encontrada", com o texto do PRD. Uma falha de rede mostra o
    estado de erro do frame.
- **Avatar:** o de iniciais que já existe, com a cor fixa da Pessoa.

### Design no Pencil

O `slack-ia.pen` já tem a F04:
- `Diálogos / Nova conversa / <Estado>`: Carregando, Lista, Ninguém encontrado, Abrindo e Falha ao
  abrir;
- `Painel de perfil / <Estado>`: Carregando, Pessoa não encontrada, Outra pessoa, Próprio perfil,
  Abrindo conversa direta, Falha ao abrir conversa direta, Sem cargo, telefone e hora local, e Erro
  ao carregar (difere do código);
- `Conversa / Estrutura / Conversa direta` e `Conversa / Lista / Início da conversa direta`;
- as variantes `Kind=dm` do SidebarRow e do ConversationHeader e a `Mode=new-dm`.

A primeira tarefa da F04 ajusta esses frames a esta spec e desenha os que faltam, antes de qualquer
tarefa de tela, seguindo o `docs/design-system.md`, "Fluxo com a ferramenta de design":
- **"Nova conversa" antes de digitar:** a instrução no lugar da Lista e do Carregando, que mostram
  uma lista antes do primeiro caractere (PRD, H1).
- **Campos vazios:** o painel com cargo, telefone, Status e Presença com o rótulo e "—", no lugar de
  esconder os campos, e sem a hora local.
- **Fora da F04:** o `Painel de perfil / Selo de administrador` (F10) e os frames de Status e de
  Presença (F09).
- **Frames novos:** a Conversa direta consigo mesma, vazia e na barra lateral; a Conversa direta
  encerrada, com o aviso no lugar do campo de Mensagem; e o nome e o avatar do autor com foco.

Depois da tarefa (decidido no plano da F04-T01):
- o diálogo tem `Diálogos / Nova conversa / Antes de digitar` e `Resultados`, no lugar de
  `Carregando` e `Lista`, e mantém Ninguém encontrado, Abrindo e Falha ao abrir;
- o `Painel de perfil / Sem cargo, telefone e hora local` sai, porque na F04 os campos estão sempre
  vazios;
- os frames novos são `Conversa / Lista / Início da conversa consigo mesma`, `Conversa / Estrutura /
  Conversa direta encerrada` e `Conversa / Lista / Autor da Mensagem com foco`;
- a seção da barra lateral se chama "Conversas diretas" nos frames da F04.

### Tempo real

A F04 não sobe o WebSocket. A Conversa direta aparece na barra lateral da outra Pessoa, e as
Mensagens dela, ao recarregar ou reabrir. Os eventos por Pessoa ficam com a F05, que entrega os de
uma Conversa direta só aos Participantes dela.

## Decisões de teste

**O que faz um bom teste aqui:** o teste prova o comportamento externo, que é a resposta HTTP, a
linha no banco ou o que a tela mostra, e não a forma interna dos services. A forma de cada teste
está na rule de testes da API e no `apps/web/AGENTS.md`, "Testes de ponta a ponta".

**Pontos de teste:**
- os testes de ponta a ponta da API, o ponto principal;
- o Playwright na web.

A ordem e a visibilidade da lista da barra lateral ficam na API. A web só posiciona a Conversa
direta aberta e vazia, que a API não traz, com uma função pura que tem teste de unidade.

**API do chat, testes de ponta a ponta por HTTP com banco real:**

- **Abrir:**
  - responde com a Conversa direta, e as duas Pessoas participam dela;
  - abrir de novo, por qualquer uma das duas, devolve a mesma;
  - dois pedidos simultâneos devolvem a mesma, e o banco tem uma só;
  - a Conversa consigo mesma tem `is_self` e uma participação;
  - um `person_id` malformado responde 400, e o de uma Pessoa que não existe responde 404.
- **Lista da barra lateral:**
  - a Conversa vazia não aparece, nem para quem abriu nem para a outra Pessoa;
  - depois da primeira Mensagem, aparece para as duas;
  - a ordem: consigo mesma primeiro, depois por nome, com o @usuário como desempate, e as
    encerradas por último.
- **Acesso:** a Conversa, o histórico e o envio respondem 404 com o mesmo corpo para uma terceira
  Pessoa e para um id que não existe.
- **Encerrada:** com a outra Pessoa apagada no banco, a Conversa responde com `counterpart: null`,
  o histórico só com as Mensagens de quem ficou, e o envio responde 422 `conversation_closed`, sem
  gravar.
- **Busca:** sem Conversa, acha Pessoas fora de qualquer Canal privado, inclui a própria Pessoa e
  devolve `is_participant: null`. Com Conversa, os testes da F03 continuam valendo.
- **Perfil:** responde com o nome e o @usuário; o id malformado e a Pessoa apagada respondem 404.
- **Contrato:** o documento gerado é igual ao snapshot gravado.

**Web, testes de ponta a ponta com o Playwright,** nas mesmas condições da F02:

- Buscar uma Pessoa em "Nova conversa", abrir a Conversa direta e cair nela com o foco no campo de
  Mensagem.
- Abrir e sair sem escrever: a linha some da barra lateral.
- Escrever: a outra Pessoa vê a Conversa direta na barra lateral ao entrar, com a Mensagem.
- Abrir de novo a mesma Pessoa, pela busca e pelo perfil, leva à mesma Conversa.
- O perfil pelo autor de uma Mensagem num Canal, com os campos em "—", e "Enviar mensagem".
- A Conversa consigo mesma: "(você)", o estado vazio próprio e a primeira posição na barra lateral.
- Uma terceira Pessoa abre o endereço e vê a Conversa não encontrada. O endereço de um Canal em
  `/conversas/<id>` leva a `/canais/<id>`.
- A Conversa encerrada: com a outra Pessoa apagada pela fixture, "alguém" e o aviso no lugar do
  campo de Mensagem.
- Ninguém encontrado e a falha ao abrir, com a Server Action bloqueada pelo `page.route`.
- O fluxo só pelo teclado: o botão da seção, o combobox, o autor da Mensagem e o painel, com o foco
  voltando ao que abriu.
- A checagem de acessibilidade com `@axe-core/playwright` na Conversa direta, no diálogo "Nova
  conversa" com resultados e no painel de perfil, sem violações.

**Base dos testes da web, que a F04 estende:**

- Uma fixture de Conversa direta, entre as Pessoas escolhidas pelo teste, apagada ao fim.
- Uma fixture de Pessoa descartável, que o teste da Conversa encerrada apaga no banco.
- O plano de testes e2e ganha o arquivo da F04, que aponta para esta spec.

**Verificações do agente com o `playwright-cli`**, registradas na pasta da tarefa da tela:
validação visual em 1440 × 900, nos temas claro e escuro, comparada com os frames do Pencil
(`docs/design-system.md`, "Validação visual").

**Exemplos anteriores:**
- `test/conversations.e2e-spec.ts`, `test/people.e2e-spec.ts` e `test/messages.e2e-spec.ts` da API,
  com o `createTestApp()`, os atalhos de `authRoutes` e as rows de teste;
- os cenários de `e2e/03-canais-privados/` e as fixtures da F02 e da F03.

## Fora de escopo

- Tudo o que o PRD lista em "O que não é objetivo".
- O WebSocket e os eventos de Conversa direta (F05).
- Os campos do perfil no banco e na API, a edição e a Presença (F09).
- Bots na busca, no perfil e em Conversa direta (F10).

## Observações

- **LLD:** as tarefas atualizam o LLD pela skill `lld`, no modo atualizar:
  - a pendência "Lugar da conferência de participação na Conversa direta" sai, com a regra desta
    spec;
  - a linha de Conversas em "Dados" passa a ter o tipo `direct_conversation` e a coluna
    `direct_key`;
  - as rotas novas e alteradas entram em "Interfaces", e o `conversation_closed` em "Erros";
  - a tabela de telas troca "Busca de pessoas" e "Perfil próprio e de outras pessoas" pela
    `/conversas/<id>`, o diálogo "Nova conversa" e o painel de perfil desta spec.
- **HLD:** não muda. A seção 1 e o banco do chat já têm as Conversas diretas e o perfil.
- **ADR:** nenhuma. O `direct_key` segue a ADR 0025 e é uma decisão de schema que se reverte com
  uma migração.
- **Os frames são citados pelo nome:** os ids mudam quando um frame é recriado.
- **Recorte em tarefas:** fica nos `tarefa.md` da pasta da funcionalidade, a partir desta spec.
