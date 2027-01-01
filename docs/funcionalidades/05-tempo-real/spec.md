# Spec · F05 · Tempo real

2026-12-22 · Status: pronta · PRD: [prd.md](prd.md)

Como a F05 será construída. O que a Pessoa consegue fazer, os critérios de aceite e o que não é
objetivo estão no PRD. As convenções transversais, os valores e as regras de Conversas, de
participação e de Sessão estão no [LLD](../../lld.md), no [HLD](../../hld.md), seção 6.2, e nas
specs da [F01](../01-entrar-e-sair/spec.md) à [F04](../04-conversas-diretas-e-perfis/spec.md), e
esta spec aponta para eles em vez de repeti-los.

## Problema

A Pessoa só vê o que as outras fizeram (Mensagens, Canais, Convites e Conversas diretas) ao
reabrir a Conversa ou recarregar a página. Por isso, ela responde tarde e não alcança o Histórico
além dos 50 itens mais recentes (PRD, seção 1, "Resumo executivo").

## Solução

A API do chat abre um WebSocket pelo Socket.IO ([ADR 0019](../../adr/0019-socket-io-tempo-real.md)),
com a mesma Sessão do REST. Cada mudança gravada sai como evento para as Pessoas que devem vê-la, e
o evento também é guardado, por Pessoa, nos eventos de reconexão do Redis. Na web, um provedor da
casca mantém a conexão e aplica os eventos ao cache do SWR. O Histórico carrega os itens mais
antigos pela rota de paginação que já existe. Quem reconecta informa o último evento que aplicou e
recebe o que perdeu. O fluxo completo está no PRD, seção 2, "Fluxo principal".

## Histórias de usuário

As histórias H1 a H10 do PRD (seção 2, "Histórias de usuário e critérios de aceite") valem como
estão, com os critérios de aceite de lá. Esta spec acrescenta as que o PRD não detalha:

11. Como Pessoa, quero que a aba que acabou de abrir não perca o que aconteceu entre a página
    carregar e a conexão abrir, para não começar com um buraco no Histórico.
12. Como Pessoa, quero que uma reimplantação da API do chat, que derruba a conexão por alguns
    segundos, me devolva o que aconteceu nesse intervalo, como em qualquer queda.
13. Como Pessoa, quero continuar enviando e recebendo Mensagens com o Redis fora do ar, para uma
    falha do Redis tirar só a recuperação depois de uma queda, e não o chat.
14. Como Operador, quero que revogar as Sessões pelo comando de contas corte a conexão aberta sem
    reiniciar a API do chat.
15. Como Pessoa, quero que a Mensagem cuja resposta se perdeu, mas que o servidor gravou, fique no
    lugar em que o servidor a recebeu na primeira vez quando a nova tentativa a devolve.

## Decisões de implementação

### Conexão (API do chat)

- **Servidor:** um gateway do Socket.IO no NestJS (`@nestjs/websockets` e
  `@nestjs/platform-socket.io`), no mesmo servidor HTTP e na mesma porta da API, no caminho padrão
  do Socket.IO. A web usa o `socket.io-client`.
- **Handshake:**
  - A origem tem de ser igual à `WEB_ORIGIN`, uma variável nova da API do chat (LLD, "Segurança":
    a conferência de origem do WebSocket fica na API).
  - O gateway lê o cookie `session` dos cabeçalhos do handshake e o confere pelo
    `SessionsService.authenticate`, o mesmo do guard do REST. Por isso, o handshake renova a Sessão
    quando ela está no prazo de renovação, como qualquer requisição.
  - Sem cookie, ou com a Sessão desconhecida ou vencida, a conexão é recusada com o erro
    `unauthenticated`, sem distinguir os casos. A origem errada e um erro inesperado, como o banco
    fora do ar, recebem `connection_refused`, que a web não trata como fim da Sessão: levar a Entrar
    faria a página voltar com a Sessão válida e ser recusada de novo, sem fim. A origem é conferida
    antes da Sessão, então quem vem de outra origem não sabe nada da Sessão.
- **Salas:** cada conexão entra em duas salas, `person:<id>` e `session:<id>`. Não há sala por
  Conversa: um evento de Conversa vai para as salas das Pessoas que participam dela. Assim, um
  Convite não precisa colocar as conexões abertas de quem foi convidado numa sala nova.
- **Sentido:** o navegador só emite o Aviso de digitando pelo WebSocket. Enviar, convidar e criar
  continuam passando pelo BFF, por REST ([ADR 0002](../../adr/0002-next-bff-websocket-direto.md)).
- **Renovação da Sessão:** só o REST e o handshake renovam a Sessão. Receber eventos, emitir o
  Aviso de digitando e a conferência periódica (abaixo) não a renovam (PRD, H9).

### Eventos

- **Pacote:** a F05 cria o `packages/chat-events/`, com os tipos dos eventos, do envelope e da
  comparação de identificadores. Ele entra na web e na API do chat como dependência `file:`
  ([ADR 0017](../../adr/0017-projetos-pnpm-independentes.md)) e é o dono do contrato do WebSocket
  (LLD, "Onde mora cada fato").
- **Envelope:** todo evento chega no nome `event`, com `{ id, type, data }`.
  - Nos eventos duráveis, o `id` é o identificador nos eventos de reconexão (abaixo).
  - Nos efêmeros, o `id` vem `null`: eles não são guardados nem reenviados.
- **Forma dos dados:** o item do Histórico, o Canal e a Conversa direta têm a mesma forma das
  respostas REST (`GET /v1/conversations/:id/messages`, `GET /v1/channels` e
  `GET /v1/direct-conversations`). Os dois caminhos usam a mesma função de resposta, para não se
  afastarem. A forma que muda por destinatário, a dos dados de negócio, chega com a F13
  ([ADR 0020](../../adr/0020-dados-de-negocio-pessoa-a-pessoa.md)).

| Tipo | Durável | Para quem | `data` | Quando |
| --- | --- | --- | --- | --- |
| `history.item_added` | sim | Participantes da Conversa | `conversation_id` e `item`, a Mensagem ou o Aviso no histórico | Mensagem gravada agora (`created: true`; a repetição não emite) e Convite com Pessoa nova |
| `conversation.added` | sim | Quem passa a ver a Conversa na barra lateral | `conversation`, o Canal ou a Conversa direta | Canal público criado: todas as Pessoas. Canal privado criado: quem criou. Convite: quem foi convidado. Primeira Mensagem de uma Conversa direta: as duas Pessoas, ou a única na Conversa consigo mesma |
| `conversation.participant_count_changed` | sim | Participantes do Canal privado | `conversation_id` e `participant_count` | Convite com Pessoa nova |
| `typing.started` | não | Participantes da Conversa, menos quem escreve | `conversation_id` e `person`, `{ id, name }` | O navegador avisa que a Pessoa está escrevendo |
| `typing.stopped` | não | Os mesmos | `conversation_id` e `person_id` | O navegador avisa que a Pessoa parou, ou a conexão que escrevia cai |
| `session.ended` | não | A sala da Sessão | — | Sair, trocar a senha e a conferência periódica |

- **Primeira Mensagem da Conversa direta:** na mesma transação do envio, a API confere se a
  Mensagem gravada é a única do tipo `text` da Conversa direta. Duas primeiras Mensagens
  simultâneas, uma de cada lado, podem emitir o evento duas vezes, e a web ignora a Conversa que já
  está na lista. Nenhuma das duas fica sem evento, porque cada transação enxerga ao menos a própria
  Mensagem.

### Publicação e eventos de reconexão

- **Depois do commit:** o service publica depois que o método transacional retorna, direto e sem
  tabela de saída ([ADR 0027](../../adr/0027-evento-publicado-depois-do-commit.md)). Isso fecha a
  pendência do LLD sobre a publicação do evento depois do commit.
- **Identificador:** `<ms>-<seq>`, gerado no processo da API: o tempo em milissegundos e um contador
  dentro do mesmo milissegundo. Ele nunca é menor que o último gerado, e o mesmo evento tem o mesmo
  identificador para todos os destinatários. Com isso, a API emite cada evento uma vez para as salas
  de todos eles, como a ADR 0020 prevê para a Mensagem sem dados de negócio. A API roda com uma
  instância só (HLD 6.2), então o contador do processo basta. O `chat-events` tem a função que
  compara dois identificadores.
- **Redis:** um stream por Pessoa. Cada evento durável é gravado no stream de cada destinatário com
  o identificador acima (`XADD` com id explícito), numa pipeline. Na mesma gravação, o `MINID` corta
  o que passou da `retenção dos eventos de reconexão`, e a chave vence depois da retenção sem
  gravação nova. A retenção é de 5 minutos (PRD, H8), uma constante nova do LLD.
- **Falha do Redis:**
  - O evento é emitido pelo WebSocket assim mesmo, e a falha vai para o log como `warn`, sem o
    conteúdo.
  - A API guarda na memória a hora da última falha de gravação, e a reconexão de quem estava fora
    nesse momento responde "perdido" (história 13).
  - Se o Redis está fora no começo, a API sobe assim mesmo, e o cliente do Redis reconecta sozinho
    (HLD, seção 11, "Redis como ponto único").
- **Cliente:** o pacote `redis` (node-redis), o cliente oficial. A nova variável `REDIS_URL` da API
  do chat aponta para o serviço `redis` do Compose (`AGENTS.md` da raiz, "Rede entre serviços").

### Reconexão

- **O que o cliente informa:** no `auth` do handshake, o `last_event_id`, o identificador do último
  evento durável que aplicou. A primeira conexão de uma aba não tem identificador.
- **O que o servidor responde:** o servidor põe a conexão nas salas antes de ler o Redis e, em
  seguida, emite `sync`, que traz uma de duas respostas:
  - `{ status: "replay", events }`, com os eventos posteriores ao identificador, em ordem;
  - `{ status: "lost" }`, quando:
    - não há identificador;
    - o identificador é mais antigo que a retenção;
    - houve uma falha de gravação no Redis depois dele;
    - o Redis não responde na leitura.
- **Sem buraco nem duplicata:** o cliente segura os eventos que chegam antes do `sync`. Aplica o
  `replay` e depois os que segurou, e descarta todo evento com identificador igual ou anterior ao
  último aplicado. Isso vale também para a reimplantação da API (história 12), porque os eventos
  ficam no Redis, e não na memória do processo. Por isso, a recuperação de estado do próprio
  Socket.IO, que fica na memória e é por conexão, não é usada.
- **"Perdido":** a web revalida a primeira página da Conversa aberta e as duas listas da barra
  lateral. Ela descarta as páginas mais antigas já carregadas e preserva o texto do campo de
  Mensagem (PRD, H8). Na primeira conexão de uma aba, a mesma revalidação cobre o intervalo entre a
  página carregar e a conexão abrir (história 11), sem nada visível na tela.

### Aviso de digitando

- **No navegador:**
  - Enquanto o campo de Mensagem tem texto e muda, o navegador emite `typing`, com o
    `conversation_id`, no máximo uma vez a cada 3 segundos (`intervalo do Aviso de digitando`).
  - Ele emite `typing_stopped` quando:
    - a Mensagem é enviada;
    - o campo fica vazio;
    - a Pessoa sai da Conversa.
- **No servidor:**
  - O gateway confere a participação pelo `conversations` e repassa o aviso às salas dos outros
    Participantes, sem a sala de quem escreve. Por isso, a Pessoa não vê o próprio aviso em
    nenhuma aba (PRD, H4).
  - Na Conversa consigo mesma, não há para quem repassar.
  - A participação conferida fica guardada na conexão enquanto ela durar, porque no MVP ninguém
    deixa de participar de uma Conversa.
  - O gateway guarda em quais Conversas cada conexão está escrevendo e, quando a conexão cai, emite
    `typing.stopped` para elas.
- **Na tela de quem recebe:**
  - O aviso de cada Pessoa vence 5 segundos depois do último `typing.started`
    (`duração do Aviso de digitando`).
  - Ele sai antes disso com o `typing.stopped`, ou com um `history.item_added` de uma Mensagem
    dessa Pessoa na Conversa.
  - O texto vem de uma função pura, para uma, duas, ou três ou mais Pessoas (PRD, H4).

### Fim da Sessão

- **Sair:** a rota de sair apaga a Sessão e, logo em seguida, a API emite `session.ended` para a
  sala da Sessão e desconecta as conexões dela. Todas as abas daquele navegador usam a mesma
  Sessão, então todas recebem o evento (PRD, H9).
- **Trocar a senha:** a revogação das outras Sessões passa a devolver os ids apagados, e a API
  encerra a sala de cada uma, do mesmo jeito.
- **Revogação pelo comando de contas, vencimento e Pessoa apagada:**
  - A cada 30 segundos (`intervalo da conferência das Sessões conectadas`), o gateway junta os ids
    das Sessões conectadas e pergunta ao `sessions` quais ainda valem, numa leitura só e sem
    renovar.
  - As que não valem mais recebem `session.ended` e são desconectadas.
  - O pior caso fica abaixo de 1 minuto (PRD, H9, e história 14). Apagar uma Pessoa apaga as
    Sessões dela, em cascata, e a mesma conferência fecha a conexão.
- **Na web:** o `session.ended` e a conexão recusada com `unauthenticated` levam a
  `/api/sessao/expirada?voltar=<página atual>`. Esse Route Handler já confere a Sessão de novo,
  apaga o cookie e manda para Entrar (LLD, "Sessão no cliente"). Na aba onde a Pessoa saiu, a
  Server Action de sair já redireciona.

### Módulos da API do chat

- **`events`, novo, sem dependências de domínio:**
  - publica os eventos duráveis: gera o identificador, grava no Redis e emite;
  - emite os efêmeros;
  - encerra uma Sessão;
  - lê os eventos de reconexão.

  O servidor do Socket.IO é entregue a ele pelo gateway na inicialização.
- **`realtime`, novo:** o gateway, com o handshake, as salas, o `sync`, o Aviso de digitando e a
  conferência periódica. Depende de `sessions`, `conversations` e `events`.
- **`messages`, `invites`, `conversations` e `sessions`** dependem só de `events`, e não do
  `realtime`, para não haver ciclo com o `sessions`. Cada um publica o que grava:
  - o envio publica a Mensagem;
  - o Convite publica o Aviso no histórico, a contagem e a Conversa para quem foi convidado;
  - criar um Canal publica a Conversa nova;
  - sair e trocar a senha encerram a Sessão.
- **`conversations`, além disso:** ganha a leitura dos ids dos Participantes de uma Conversa, para
  os destinatários.
- **`sessions`, além disso:** ganha a conferência dos ids que ainda valem, sem renovar.
- **REST:** nenhuma rota nova nem alterada na API do chat. O snapshot OpenAPI não muda.

### BFF e telas (web)

- **Conexão:**
  - Um `RealtimeProvider`, componente de cliente na casca, abre uma conexão por aba, com
    `withCredentials`.
  - O endereço vem da variável nova da web `CHAT_API_PUBLIC_URL` (`http://localhost:3001` no
    ambiente local; LLD, "Diferenças do ambiente local"). O layout a passa ao provedor, sem variável
    `NEXT_PUBLIC_`.
  - A reconexão é a automática do Socket.IO, com o `last_event_id` atualizado a cada tentativa.
- **SWR:**
  - Entra a biblioteca que o LLD já previa ("Leituras e tempo real"), com as chaves da lista de
    Canais, da lista de Conversas diretas e do Histórico de cada Conversa. O Histórico usa a
    paginação infinita do SWR, pelo `before`.
  - A primeira página e as listas continuam vindo dos Server Components, como dados iniciais.
  - As leituras do cliente são Server Actions novas: a página do Histórico, que chama
    `GET /v1/conversations/:id/messages` com o `before`, e as listas da barra lateral.
  - Os eventos mudam o cache direto, sem nova requisição.
- **Juntar o Histórico:**
  - Uma função pura junta as páginas do servidor, os eventos e as Mensagens desta aba ainda não
    confirmadas. Ela tira as duplicatas pela identidade do item: o autor com o
    `client_message_id` na Mensagem, o id no Aviso.
  - Os itens confirmados ficam em ordem de id (UUID v7, a ordem de recebimento pelo servidor),
    e os `sending` e `failed` ficam no fim, na ordem de envio (PRD, H1).
  - A Mensagem que a nova tentativa devolve vai para o lugar do id dela. Se o servidor já a tinha
    gravado, é o lugar da primeira vez (história 15). Senão, é o fim.
  - A função substitui o estado local da lista de hoje (spec da F02, "Estado do cliente").
- **Paginação:**
  - Um sentinela no topo do Histórico pede a página anterior quando aparece, pela rolagem do mouse
    ou do teclado (PRD, H10).
  - A página anterior é lida pela Server Action da página do Histórico e acrescentada às páginas do
    cache, sem o `setSize` da paginação infinita: ele montaria as páginas de novo pelo cache de cada
    uma, e a mais recente, que veio do Server Component, seria lida de novo e perderia os itens do
    tempo real (decidido na implementação da F05-T08).
  - A lista mantém na tela a Mensagem que estava visível quando itens entram acima.
  - O topo mostra o carregamento e, na falha, o aviso com "Tentar de novo".
  - O começo da Conversa (o `ConversationIntro` ou o começo da Conversa direta) só aparece quando
    a página traz `has_more: false`.
- **"Novas mensagens":**
  - A pílula `NewMessagesPill` do design system aparece quando chega um item e a lista não está no
    fim, com uma tolerância de alguns pixels.
  - A Mensagem enviada nesta aba leva a lista ao fim e não mostra a pílula. A enviada em outra aba
    chega como evento, igual à de outra Pessoa (PRD, H6).
  - A pílula some quando a lista chega ao fim.
- **Faixa de conexão:**
  - O `ConnectionBanner` do design system aparece quando a conexão fica caída por 2 segundos
    (`espera da faixa de conexão`). Fica em `role="status"`, lida sem mover o foco, e some ao
    reconectar.
  - O envio continua pela Server Action, independente do WebSocket (PRD, H8).
- **Aviso de digitando:** uma linha de altura fixa entre o Histórico e o campo de Mensagem, que não
  empurra nada e é lida por leitores de tela (`aria-live="polite"`).
- **Barra lateral:**
  - O `conversation.added` acrescenta o Canal na posição de ordem de nome, igual à da API, e a
    Conversa direta pela função de ordem que já existe. A Conversa que já está na lista é ignorada.
  - A primeira Mensagem de uma Conversa direta deixa de revalidar o layout, porque o evento chega
    também à aba que enviou. A linha da Conversa aberta e vazia continua pelo contexto da F04.
- **Convite:**
  - A contagem de Participantes do cabeçalho passa a ler de um estado do cliente, atualizado pelo
    `conversation.participant_count_changed`.
  - A revalidação depois do Convite continua, e os itens repetidos saem pela identidade (acima).
- **Conversa não encontrada:** continua como está, mesmo quando chega um `conversation.added` dela
  (PRD, H2).

### Ambiente

- **Compose:** entra o serviço `redis`, com healthcheck, de que a `chat-api` depende. Ele vai para
  o LLD, "Ambiente de desenvolvimento", que hoje diz que o Redis entra com o primeiro uso. O
  `AGENTS.md` da raiz já o lista na tabela de serviços.
- **Variáveis novas:** `REDIS_URL` e `WEB_ORIGIN` na API do chat, `CHAT_API_PUBLIC_URL` na web,
  cada uma no schema `zod` e no `.env.example` do projeto (LLD, "Configuração").
- **Testes:** as suítes da API usam o banco 1 do mesmo Redis, que o `globalSetup` esvazia a cada
  execução, como faz com o `chat_test`.

### Design no Pencil

O design system já tem o `ConnectionBanner` e o `NewMessagesPill`, com sombra `elevation-2`. A
primeira tarefa ajusta no `slack-ia.pen` os frames que existem e desenha os que faltam, seguindo o
`docs/design-system.md`, "Fluxo com a ferramenta de design" (decidido no plano da F05-T01):
- a faixa de conexão: `Casca / Banner de reconexão`;
- a pílula: `Conversa / Lista / Novas mensagens abaixo` e
  `Conversa / Lista / Novas mensagens abaixo com foco`;
- o Aviso de digitando: `Conversa / Lista / Digitando`,
  `Conversa / Lista / Digitando duas Pessoas` e `Conversa / Lista / Digitando várias Pessoas`;
- o topo do Histórico: `Conversa / Lista / Carregando anteriores` e
  `Conversa / Lista / Falha ao carregar anteriores`, que substitui o
  `Conversa / Lista / Carregar mensagens anteriores`, porque a carga é automática;
- o começo da Conversa: `Conversa / Lista / Começo depois da última página`.

## Decisões de teste

**O que faz um bom teste aqui:** o teste prova o comportamento externo, e não a forma interna dos
services, das salas ou do Redis. O comportamento externo é o evento que chega, ou deixa de chegar,
ao cliente de cada Pessoa, a resposta HTTP e o que a tela mostra. A forma de cada teste está na
rule de testes da API e no `apps/web/AGENTS.md`, "Testes de ponta a ponta".

**Pontos de teste:**
- os testes de ponta a ponta da API, com um cliente Socket.IO de verdade, que são o ponto
  principal;
- o Playwright na web, com dois contextos de navegador;
- o Vitest, só para as funções puras do cliente e do `chat-events`.

**API do chat, testes de ponta a ponta com banco e Redis reais:**

- **Base:**
  - o `createTestApp()` passa a escutar numa porta temporária em `127.0.0.1` (`AGENTS.md` da
    raiz, a exceção de "Rede entre serviços");
  - um atalho conecta um cliente Socket.IO com o cookie de uma Sessão e espera o `sync`;
  - o Act é a requisição HTTP, ou a emissão do cliente no Aviso de digitando, e a asserção confere
    o que cada cliente recebeu;
  - a rule de testes da API passa a aceitar o cliente Socket.IO na ponta a ponta.
- **Handshake:**
  - sem cookie e com a Sessão revogada ou vencida (envelhecida no banco), a conexão é recusada
    com `unauthenticated`; com a origem errada, mesmo com a Sessão válida, com
    `connection_refused`;
  - com a Sessão válida, chega o `sync`.
- **Mensagem:**
  - o envio entrega `history.item_added` aos Participantes, inclusive a outra conexão de quem
    enviou;
  - a repetição do `client_message_id` não entrega de novo;
  - no Canal privado e na Conversa direta, quem não participa não recebe nada.
- **Barra lateral:**
  - o Canal público criado chega a todas as Pessoas, e o privado só a quem criou;
  - o Convite entrega a Conversa a quem foi convidado e o Aviso e a contagem aos Participantes;
  - a primeira Mensagem de uma Conversa direta entrega a Conversa às duas Pessoas, e a segunda não
    entrega.
- **Reconexão:**
  - com o último identificador, o `sync` traz os eventos seguintes, em ordem;
  - sem identificador, ou com um mais antigo que a retenção (montado no Arrange), o `sync` responde
    `lost`.
- **Aviso de digitando:**
  - `typing` chega como `typing.started` aos outros Participantes e não chega a nenhuma conexão
    de quem escreve;
  - quem não participa da Conversa não consegue emitir para ela;
  - a conexão que cai emite `typing.stopped`.
- **Fim da Sessão:**
  - sair entrega `session.ended` e fecha as conexões daquela Sessão, e as de outra Sessão da mesma
    Pessoa continuam;
  - trocar a senha fecha as outras Sessões;
  - a conferência periódica fecha a Sessão apagada no banco. O teste chama a conferência pelo
    gateway, sem esperar os 30 segundos.

**Web, testes de ponta a ponta com o Playwright,** nas mesmas condições da F02, com dois contextos
de navegador para duas Pessoas, ou duas páginas no mesmo contexto para duas abas:

- A Mensagem de outra Pessoa aparece sem recarregar, e a própria aparece uma vez só na outra aba.
- O Canal público criado, o Canal privado para quem foi convidado e a Conversa direta depois da
  primeira Mensagem aparecem na barra lateral, na ordem.
- O Aviso no histórico e a contagem de Participantes depois de um Convite.
- O Aviso de digitando: aparece com o nome e some ao enviar. Duas Pessoas aparecem pelo nome, e a
  própria Pessoa não vê o aviso de si mesma.
- A paginação: com uma Conversa de mais de 50 itens gravada pela fixture, a rolagem até o topo
  carrega a página anterior e, no fim, mostra o começo da Conversa.
- "Novas mensagens": lendo acima, a pílula aparece e leva ao fim.
- A queda: com a rede cortada pelo Playwright (`context.setOffline`), a faixa aparece depois de
  2 segundos. A Mensagem enviada por outra Pessoa durante a queda aparece quando a rede volta.
- Sair numa aba leva a outra aba a Entrar.
- A checagem de acessibilidade com `@axe-core/playwright` na Conversa com a faixa, a pílula e o
  Aviso de digitando, sem violações.

**Vitest:** a função que junta o Histórico (duplicatas, ordem por id, pendentes no fim e a nova
tentativa já gravada no lugar original), o texto do Aviso de digitando e, no `chat-events`, a
comparação de identificadores.

**Medição do p95:** não é teste, é um registro. Um script da API do chat conecta 50 clientes
Socket.IO, de Pessoas de um Canal público, e envia uma Mensagem por segundo pelo HTTP durante
2 minutos. Ele mede o tempo entre a resposta do envio e a chegada em cada cliente e grava o p95 em
`medicao-p95.md`, na pasta da tarefa (PRD, H1).

**Verificações do agente com o `playwright-cli`**, registradas na pasta da tarefa da tela:
validação visual em 1440 × 900, nos temas claro e escuro, comparada com os frames do Pencil
(`docs/design-system.md`, "Validação visual").

**Exemplos anteriores:**
- `test/messages.e2e-spec.ts`, `test/invites.e2e-spec.ts`, `test/channels.e2e-spec.ts`,
  `test/direct-conversations.e2e-spec.ts` e `test/sessions-current.e2e-spec.ts` da API, com o
  `createTestApp()`, os atalhos de `authRoutes` e as rows de teste, inclusive as que envelhecem a
  Sessão;
- os cenários de `e2e/02-canais-publicos/` a `e2e/04-conversas-diretas-e-perfis/` e as fixtures
  da web;
- os testes de unidade de `sidebar-order` (antes `direct-conversation-order`) e `message-time` da web.

## Fora de escopo

- Tudo o que o PRD lista em "O que não é objetivo".
- Publicar os eventos entre várias instâncias da API do chat (HLD, seção 11).
- Os eventos de edição, exclusão e Citação (F07), de Não lidas e Menções (F06), de Notificação
  (F08), de Presença (F09) e de Bot (F10). Eles entram no mesmo envelope e no mesmo caminho de
  publicação.

## Observações

- **HLD:** a questão em aberto "Critério do tempo real" sai, e o requisito de qualidade 6 passa a
  ser o p95 ≤ 1 s, com a carga da medição, atualizado pela skill `hld` neste PR.
- **LLD**, atualizado pela skill `lld` neste PR:
  - os valores novos: a `retenção dos eventos de reconexão` (5 min), o `intervalo da conferência
    das Sessões conectadas` (30 s), o `intervalo do Aviso de digitando` (3 s), a `duração do Aviso
    de digitando` (5 s) e a `espera da faixa de conexão` (2 s);
  - as variáveis novas;
  - a regra de renovação da Sessão pelo WebSocket;
  - a pendência da publicação depois do commit, resolvida pela ADR 0027;
  - os módulos `events` e `realtime`.

  As tarefas atualizam a situação ("existe") quando entregam cada peça.
- **ADR:** a [0027](../../adr/0027-evento-publicado-depois-do-commit.md), sobre o evento publicado
  direto depois do commit.
- **Os frames são citados pelo nome:** os ids mudam quando um frame é recriado.
- **Recorte em tarefas:** fica nos `tarefa.md` da pasta da funcionalidade, a partir desta spec. A
  ordem natural é:
  1. o design;
  2. a conexão, com o `chat-events`, o Redis, o handshake e o fim da Sessão;
  3. as Mensagens na hora, com o SWR e a junção do Histórico;
  4. a barra lateral e o Convite;
  5. a reconexão e a faixa;
  6. o Aviso de digitando;
  7. a paginação e a pílula;
  8. a medição.
