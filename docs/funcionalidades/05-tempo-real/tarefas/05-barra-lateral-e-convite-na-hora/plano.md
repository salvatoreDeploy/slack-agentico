# Plano da F05-T05: Barra lateral e Convite na hora

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado duas Pessoas conectadas, quando uma cria um Canal público pela rota, então as duas recebem
  `conversation.added` com o Canal na forma de `GET /v1/channels`.
- Dado duas Pessoas conectadas, quando uma cria um Canal privado, então quem criou recebe
  `conversation.added`, e a outra não recebe nada. A ausência é provada pelo evento seguinte, uma
  Mensagem num Canal das duas, que chega antes.

**Teste previsto:** e2e da API, `test/realtime-sidebar.e2e-spec.ts`, "criar um Canal público entrega
a Conversa a todas as Pessoas" e "criar um Canal privado entrega a Conversa só a quem criou".

### CA2

**Marca:** teste HTTP

**Cenário:**
- Dado um Canal privado com duas Participantes conectadas e uma terceira Pessoa conectada, quando
  uma Participante convida a terceira, então:
  - a terceira recebe `conversation.added` com o Canal;
  - as três, Participantes agora, recebem o `history.item_added` do Aviso no histórico e o
    `conversation.participant_count_changed` com `participant_count` 3.
- Dado o mesmo Canal, quando o Convite traz só quem já participa, então a rota responde como hoje
  e ninguém recebe nada, provado pelo evento seguinte.

**Teste previsto:** e2e da API, mesmo arquivo, "o Convite entrega a Conversa a quem foi convidado e
o Aviso e a contagem aos Participantes" e "o Convite sem Pessoa nova não entrega nada".

### CA3

**Marca:** teste HTTP

**Cenário:**
- Dado uma Conversa direta aberta entre duas Pessoas conectadas e sem Mensagem, quando uma envia a
  primeira Mensagem, então cada uma recebe `conversation.added` com a Conversa direta como ela a
  vê em `GET /v1/direct-conversations` (a outra Pessoa no `counterpart`), além do
  `history.item_added`.
- Quando a segunda Mensagem é enviada, então chega só o `history.item_added`.
- Na Conversa consigo mesma, a primeira Mensagem entrega `conversation.added` à única Pessoa, com
  `is_self: true`.

**Teste previsto:** e2e da API, mesmo arquivo, "a primeira Mensagem da Conversa direta entrega a
Conversa às duas Pessoas, e a segunda não", e "a primeira Mensagem da Conversa consigo mesma
entrega a Conversa à Pessoa".

### CA4

**Marca:** teste no Playwright

**Cenário:** provado pelos cenários do CA6: o Canal e a Conversa direta aparecem na barra lateral
da outra Pessoa, na posição da ordem, sem recarregar. Quem revisa encontra, no `RealtimeProvider`,
o `conversation.added` indo para a lista de Canais ou de Conversas diretas do cache, com a Conversa
já listada ignorada, e o envio da Mensagem sem o parâmetro que revalidava o layout.

**Teste previsto:** Playwright, os do CA6. A inserção na ordem tem testes de unidade (Vitest) em
`src/app/utils/sidebar-order.test.ts`: "acrescenta o Canal na posição da ordem de nome, byte a
byte", "ignora a Conversa que já está na lista" e "acrescenta a Conversa direta pela ordem da
lista". A mesma ordem na API, com nomes que só diferem pelo hífen e pelos dígitos, tem um caso em
`test/channels.e2e-spec.ts`: "ordena os nomes byte a byte, o hífen antes dos dígitos e estes antes
das letras". Os dois usam os mesmos nomes, para provar que as ordens coincidem.

### CA5

**Marca:** teste no Playwright

**Cenário:** Dado um Canal privado aberto pela Pessoa que convida e pela outra Participante, quando
a primeira convida uma terceira Pessoa, então, na página da outra Participante, a contagem do
cabeçalho passa a 3 e o Aviso no histórico aparece, sem recarregar; na de quem convidou, o Aviso
aparece uma vez só, depois da revalidação da página.

**Teste previsto:** Playwright, `e2e/05-tempo-real/convite-na-hora.spec.ts`, "o Convite mostra a
contagem e o Aviso na hora aos Participantes, sem repetir o Aviso".

### CA6

**Marca:** teste no Playwright

**Cenário:**
- Dado duas Pessoas com a casca aberta, quando uma cria um Canal público, então ele aparece na
  barra lateral da outra, na posição da ordem de nome, sem recarregar.
- Dado uma Pessoa com a casca aberta, quando outra cria um Canal privado e a convida, então o Canal
  aparece na barra lateral dela, e ao abri-lo o Histórico anterior, com o Aviso, está lá.
- Dado duas Pessoas com a casca aberta, quando uma abre a Conversa direta com a outra e envia a
  primeira Mensagem, então a Conversa direta aparece na barra lateral da outra, na posição da
  ordem, e a de quem enviou continua com a linha destacada, sem revalidar o layout.

**Teste previsto:** Playwright, `e2e/05-tempo-real/barra-lateral-na-hora.spec.ts`, "o Canal público
criado aparece na barra lateral da outra Pessoa", "o Canal privado aparece para quem foi convidado,
com o Histórico" e "a Conversa direta aparece para a outra Pessoa depois da primeira Mensagem". Os
cenários entram no `e2e/plans/05-tempo-real.plan.md`.

### CA7

**Marca:** documento

**Cenário:** Quem revisa encontra no `docs/lld.md`, atualizado pela skill `lld` no commit de plano:
- na tela "Barra lateral (casca)", o `conversation.added` no lugar da revalidação do layout, sem a
  "Alteração `planejada`";
- no diálogo de Convite, o Aviso e a contagem chegando aos Participantes pelo tempo real;
- em "Leituras e tempo real", a chave da contagem de Participantes e os dois eventos novos como
  regra atual.

## Contrato

Os três eventos já têm tipo no `chat-events` desde a F05-T03; esta tarefa passa a emiti-los. O
snapshot OpenAPI não muda, e nenhuma tabela muda.

### GET /v1/channels · alterada

Só a ordem muda. Antes: em ordem de nome, pela collation do banco. Depois: em ordem de nome, byte
a byte (`COLLATE "C"`).

### conversation.added · servidor → cliente · nova emissão

| Item | O que descreve |
| --- | --- |
| Quem recebe | Canal público criado: os Participantes dele depois da criação, que são todas as Pessoas. Canal privado criado: quem criou. Convite: quem entrou agora. Primeira Mensagem de uma Conversa direta: cada Participante, num evento próprio (Decisões) |
| Autenticação | A da conexão |
| Carga | No nome `event`: `{ id, type: "conversation.added", data: { conversation } }`. No Canal, `conversation` é o item de `GET /v1/channels` (`id`, `name`, `description`, `type`); na Conversa direta, o item de `GET /v1/direct-conversations` como quem recebe a vê (`id`, `is_self`, `counterpart`) |
| Confirmação | Nenhuma |
| Erros | Nenhum. Uma falha ao publicar fica no log e não muda a resposta da rota |

### history.item_added · servidor → cliente · nova emissão no Convite

| Item | O que descreve |
| --- | --- |
| Quem recebe | Os Participantes do Canal privado depois do Convite, inclusive quem entrou agora |
| Autenticação | A da conexão |
| Carga | `{ id, type: "history.item_added", data: { conversation_id, item } }`, com o Aviso no histórico (`kind: "invite"`) na forma de `GET /v1/conversations/:id/messages` |
| Confirmação | Nenhuma |
| Erros | Nenhum, como acima |

### conversation.participant_count_changed · servidor → cliente · nova emissão

| Item | O que descreve |
| --- | --- |
| Quem recebe | Os mesmos do `history.item_added` do Convite |
| Autenticação | A da conexão |
| Carga | `{ id, type: "conversation.participant_count_changed", data: { conversation_id, participant_count } }`, a contagem depois do Convite |
| Confirmação | Nenhuma |
| Erros | Nenhum, como acima |

O Convite sem Pessoa nova não emite nenhum dos três.

## Verificação do contrato

- A ordem byte a byte do `GET /v1/channels`: CA4, pelo caso de `test/channels.e2e-spec.ts`.
- `conversation.added` do Canal público a todas as Pessoas, e do privado só a quem criou: CA1.
- `conversation.added` a quem foi convidado, `history.item_added` do Aviso e
  `conversation.participant_count_changed` aos Participantes: CA2.
- Nenhum evento no Convite sem Pessoa nova: CA2.
- `conversation.added` da Conversa direta na primeira Mensagem, como cada Pessoa a vê, e nenhum na
  segunda: CA3.
- A reação da web aos três eventos: CA4, CA5 e CA6.

## Decisões

- **Quem publica.** Cada módulo publica o que grava, depois do commit (ADR 0027), e uma falha ao
  publicar fica no log sem mudar a resposta, como o envio da Mensagem já faz:
  - o `conversations` publica o Canal criado, depois que o `insertChannel` transacional retorna.
    Os destinatários do Canal público são os Participantes lidos depois da criação, que são todas
    as Pessoas pela participação automática (spec da F02), sem leitura nova de Pessoas. O
    `ConversationsModule` passa a importar o `EventsModule`;
  - o `invites` publica os três eventos depois da transação do Convite, com uma leitura só dos ids
    dos Participantes, que dá os destinatários e a contagem. O `InvitesModule` passa a importar o
    `EventsModule`;
  - o `messages` publica a Conversa direta na primeira Mensagem.
- **Forma dos dados.** O Canal usa o `ChannelResponse.of` da rota, o Aviso, o `historyItemResponse`
  das Mensagens, e a Conversa direta, o `DirectConversationListItemResponse.of` da lista, para os
  dois caminhos não se afastarem (spec da F05, "Eventos").
- **Conversa direta por destinatário.** O `counterpart` e o `is_self` mudam conforme quem recebe,
  então a primeira Mensagem publica um `conversation.added` por Participante, cada um com o próprio
  identificador. O identificador único para todos os destinatários vale para um mesmo evento; aqui
  os dados são diferentes. A leitura por Pessoa reaproveita a consulta da lista de Conversas
  diretas, filtrada pelo id da Conversa.
- **Primeira Mensagem.** O envio passa a gravar a Mensagem e conferir, na mesma transação, se ela é
  a única do tipo `text` da Conversa direta (spec da F05, "Eventos"). Duas primeiras Mensagens
  simultâneas podem publicar duas vezes, e nenhuma fica sem. O `assertCanSend` passa a devolver se
  a Conversa é direta, para o Canal não pagar a conferência. O `history.item_added` continua saindo
  depois do insert, agora depois da transação.
- **Web: barra lateral.**
  - O `RealtimeProvider` aplica o `conversation.added` pelo `mutate` da chave da lista de Canais
    ou da de Conversas diretas, conforme o item tem `type` ou `is_self`, sem revalidar.
  - Uma função pura insere o item na posição da ordem e devolve a lista igual quando o id já está
    nela. A Conversa direta usa o `compareDirectConversations`, que já existe. O Canal usa a
    comparação da ordem de nome, abaixo.
  - A Conversa aberta continua destacada, porque a linha é a mesma da lista, pelo endereço.
  - O envio deixa de revalidar o layout: saem o parâmetro `revalidateSidebar` da ação, o
    `useIsUnlistedDirectConversation` e os `listedIds` do contexto da Conversa direta aberta, que
    só serviam a ele. A linha da Conversa aberta e vazia continua pelo contexto da F04.
  - Criar um Canal continua revalidando a casca: quem criou recebe também o evento, e o item
    repetido sai pelo id.
- **Web: contagem e Aviso.**
  - A contagem de Participantes do cabeçalho lê de uma chave nova do SWR por Conversa, com a
    `participant_count` da página como dado inicial, pelo `useServerSeededSWR`, que passa a aceitar
    a leitura sem fetcher. O `conversation.participant_count_changed` grava nela.
  - O Aviso no histórico entra pelo caminho do `history.item_added` da F05-T03, que ignora o item
    já presente. Na página de quem convidou, a revalidação substitui a página mais recente, e o
    Aviso que chegou pelo evento não se repete (LLD, "Leituras e tempo real").
  - A lista de Participantes do diálogo continua vindo da página: ela não tem evento na F05.
- **Conversa não encontrada:** nada muda. O `conversation.added` só toca a barra lateral, e a tela
  continua até a Pessoa abrir a Conversa de novo (PRD, H2).
- **Ordem de nome dos Canais, byte a byte** (aprovada na revisão do plano). A API passa a ordenar
  o `GET /v1/channels` por `name COLLATE "C"`, e a web compara os nomes pelo código do caractere: o
  hífen antes dos dígitos, e estes antes das letras. Na collation do banco, a do locale do Postgres
  (`en_US.utf8` no Compose, e a definir na PaaS), o hífen é ignorado no primeiro nível, e nenhuma
  comparação do navegador garantiria a mesma ordem. Com nomes só de `a-z`, `0-9` e `-` (spec da
  F02, "Nome do Canal"), a ordem byte a byte é igual nos dois lados e em qualquer ambiente. Muda a
  posição relativa de nomes como `vendas-sul` e `vendas2`. Descartado: um `Intl.Collator` que
  ignora a pontuação, que só se aproxima da collation do Compose e depende do locale de cada
  ambiente.
- **A Conversa direta** segue a função da F04, como a spec diz. Ela compara os nomes no `pt-BR`,
  que pode divergir da collation do banco em nomes com espaço. O erro é só de posição e some na
  próxima leitura da lista.

## Arquivos e interfaces

- `apps/chat-api/src/conversations/conversations.module.ts`: importa o `EventsModule`.
- `apps/chat-api/src/conversations/conversations.service.ts`:
  - `createChannel` publica o `conversation.added` depois do `insertChannel`;
  - `assertCanSend` devolve `{ isDirect: boolean }`;
  - `findDirectConversationItem(id, personId)`, a linha da lista de Conversas diretas como a
    Pessoa a vê.
- `apps/chat-api/src/conversations/conversations.repository.ts`:
  - `findSendState` devolve também se a Conversa é direta;
  - a consulta de `listDirectConversationsOf` passa a aceitar o filtro pelo id, para
    `findDirectConversationItem`;
  - `listChannelsOf` ordena por `name COLLATE "C"`.
- `apps/chat-api/src/messages/messages.service.ts`: o envio grava e confere a primeira Mensagem da
  Conversa direta numa transação, e publica o `conversation.added` por Participante depois dela.
- `apps/chat-api/src/messages/messages.repository.ts`: `isOnlyTextMessage(conversationId, id)`.
- `apps/chat-api/src/invites/invites.service.ts` e `invites.module.ts`: a publicação dos três
  eventos depois da transação e o import do `EventsModule`.
- `apps/chat-api/test/realtime-sidebar.e2e-spec.ts` (novo).
- `apps/web/src/app/utils/sidebar-order.ts` (novo): `withChannel(list, channel)`,
  `withDirectConversation(list, item)` e a comparação dos nomes de Canal; e o `.test.ts` dele.
- `apps/web/src/app/utils/swr-keys.ts`: `participantCountKey(conversationId)`.
- `apps/web/src/app/components/realtime-provider.tsx`: o `conversation.added` e o
  `conversation.participant_count_changed`.
- `apps/web/src/app/hooks/use-server-seeded-swr.ts`: o fetcher opcional.
- `apps/web/src/app/components/channel-participants.tsx`: a contagem pelo SWR.
- `apps/web/src/app/actions/send-message.ts`, `components/channel-conversation.tsx`,
  `components/open-direct-conversation-context.tsx` e `(app)/(shell)/layout.tsx`: sai a
  revalidação do layout no envio.
- `apps/web/e2e/05-tempo-real/barra-lateral-na-hora.spec.ts` e `convite-na-hora.spec.ts` (novos),
  e `e2e/plans/05-tempo-real.plan.md`.

## Testes existentes que mudam

- `e2e/04-conversas-diretas-e-perfis/escrever-e-a-outra-pessoa-ve.spec.ts` continua passando sem
  mudança: a linha que fica depois da primeira Mensagem passa a vir do evento, e não da revalidação.
- Nenhum teste da API depende da ordem de nomes com hífen: o `channels.e2e-spec.ts` ordena
  prefixos de letras, iguais nas duas collations. Ele ganha o caso novo da ordem byte a byte.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/lld.md`, tela "Barra lateral (casca)": o `conversation.added` acrescenta a linha na
  posição da ordem, sem revalidar o layout, e a Conversa já listada é ignorada, no lugar da
  revalidação e da "Alteração `planejada`".
- `docs/lld.md`, diálogo de Convite na página do Canal privado: o Aviso e a contagem chegam aos
  Participantes pelo tempo real, e a página de quem convidou continua revalidada.
- `docs/lld.md`, "Leituras e tempo real": a chave da contagem de Participantes, e o
  `conversation.added` e o `conversation.participant_count_changed` como regra atual, fora da lista
  planejada.
- `docs/lld.md`, "Índice das rotas", `GET /v1/channels`: a ordem de nome byte a byte
  (`COLLATE "C"`) e o motivo.
