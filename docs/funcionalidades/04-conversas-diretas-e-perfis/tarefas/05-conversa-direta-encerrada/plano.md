# Plano da F04-T05: Conversa direta encerrada

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** teste HTTP

**Cenário:**
- Dado uma Conversa direta entre a Ana e o Bruno, com Mensagens dos dois, quando o Bruno é apagado
  no banco e a Ana pede a Conversa, então recebe 200 com `type: direct_conversation`,
  `is_self: false` e `counterpart: null`; quando pede o histórico, recebe só as Mensagens dela.
- Dado a Conversa da Ana consigo mesma, quando ela a pede e envia uma Mensagem nela, então recebe
  `counterpart` com ela mesma e 201: a conferência do encerramento não confunde a Conversa consigo
  mesma com uma encerrada.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`,
`describe('Conversa direta encerrada (e2e)')`: "com a outra Pessoa apagada, a Conversa vem sem
counterpart e o histórico só com as Mensagens de quem ficou" e "a Conversa consigo mesma não se
encerra".

### CA2

**Marca:** teste HTTP

**Cenário:** Dado a Ana com Conversas diretas com Mensagem com ela mesma, com o Zeca e com o
Bruno, quando o Bruno é apagado no banco e a Ana pede a lista, então ela vem com a Conversa
consigo mesma, a do Zeca e, por último, a do Bruno com `is_self: false` e `counterpart: null`.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`, no mesmo `describe`: "a
encerrada vem por último na lista, sem counterpart".

### CA3

**Marca:** teste HTTP

**Cenário:**
- Dado a Conversa direta encerrada do CA1, quando a Ana envia uma Mensagem nela, então recebe 422
  `conversation_closed`, e o banco continua com as mesmas Mensagens da Conversa.
- Uma terceira Pessoa que envia na mesma Conversa continua recebendo 404 `not_found`: o
  encerramento só é revelado a quem participa.
- O documento gerado do contrato é igual ao snapshot gravado, com o 422 na rota de envio.

**Teste previsto:** e2e da API, `test/direct-conversations.e2e-spec.ts`, no mesmo `describe`:
"enviar na encerrada responde 422 e não grava" e "uma terceira Pessoa recebe 404 na encerrada";
`test/openapi.e2e-spec.ts`, o snapshot.

### CA4

**Marca:** teste no Playwright

**Cenário:** Dado uma Conversa direta da `person` com a `otherPerson` e outra com a `extraPerson`,
com Mensagens das duas Pessoas em cada uma, quando a `extraPerson` é apagada no banco e a `person`
abre a Conversa com ela pelo endereço, então:
- o cabeçalho mostra "alguém", sem @usuário, e o nome dele não é botão;
- a linha "alguém" está na seção Conversas diretas, depois da linha da `otherPerson`, sem perfil;
- o histórico tem só as Mensagens da `person`;
- no lugar do campo de Mensagem, aparece "Esta Pessoa não está mais no Workspace. A conversa fica
  só para leitura.", e não há campo de Mensagem;
- o título da página é "alguém".

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/conversa-encerrada.spec.ts`. A
forma é conferida no CA7.

### CA5

**Marca:** teste no Playwright

**Cenário:** a suíte tem o cenário do CA4, com a outra Pessoa apagada no meio do cenário pela
`extraPerson` e o `removePerson` do `e2e/fixtures.ts`, e o plano de testes e2e da F04 o descreve, na seção 4 de
`e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

**Teste previsto:** Playwright, `e2e/04-conversas-diretas-e-perfis/conversa-encerrada.spec.ts`.

### CA6

**Marca:** documento

**Cenário:** Quem revisa abre o `docs/lld.md` e encontra:
- em "Dados", nas regras de Conversas e participação, a regra do encerramento;
- em "Interfaces", tabela "API do chat: Conversas", na linha de `POST /v1/conversations/:id/messages`,
  a recusa com 422 `conversation_closed`, como "Alteração `planejada`";
- em "Módulos da API do chat", na linha do `messages`, a recusa da Mensagem na encerrada;
- em "Cliente", tabela "Telas", nas linhas de `/conversas/<id>` e da barra lateral, a Conversa
  encerrada.

As alterações entram `planejadas` no commit de plano e passam a `existe` no PR da tarefa.

### CA7

**Marca:** documento

**Cenário:** Quem revisa abre `validacao-visual.md` na pasta desta tarefa e encontra a comparação
com o frame `Conversa / Estrutura / Conversa direta encerrada`, em 1440 × 900 e nos temas claro e
escuro, com o estado produzido (a outra Pessoa apagada no banco) e o resultado. As capturas ficam
na pasta só até o de acordo do usuário.

## Contrato

### POST /v1/conversations/:id/messages · alterada

| Item | Antes | Depois |
| --- | --- | --- |
| Erros | 400 `validation_failed`, `malformed_body`; 401 `unauthenticated`; 404 `not_found`; 409 `client_message_id_conflict`; 413 `payload_too_large` | Os mesmos e 422 `conversation_closed`, na Conversa direta encerrada de que quem pede participa |

`GET /v1/conversations/:id` e `GET /v1/direct-conversations` não mudam: o `counterpart` já é
anulável no snapshot desde as tarefas 02 e 03, e a lista já põe as encerradas por último. As
tabelas e os eventos não mudam.

## Verificação do contrato

- `POST /v1/conversations/:id/messages`:
  - 422 `conversation_closed` na encerrada, sem gravar · CA3;
  - 404 `not_found` para quem não participa da encerrada · CA3;
  - 201 na Conversa consigo mesma, que nunca se encerra · CA1;
  - os outros status já são provados pelos testes da F02 e da F03.
- `GET /v1/conversations/:id` com `counterpart: null` · CA1.
- `GET /v1/direct-conversations` com a encerrada por último · CA2.

## Decisões

- **O encerramento é conferido pelo `conversations`, numa consulta só.** O `ConversationsService`
  ganha `assertCanSend(id, personId)`, que lê a participação e o encerramento juntos: sem
  participação (ou id malformado), `ConversationNotFoundError`; com o `direct_key` cuja outra Pessoa
  não existe, `ConversationClosedError`. O `MessagesService.sendMessage` troca o
  `assertParticipant` por ele (spec, "Módulos da API do chat"). A ordem fica 400 da entrada, depois
  404, depois 422, para o encerramento nunca ser revelado a quem não participa.
- **O erro mora em `conversations.errors.ts`,** como os outros erros de Conversa, com o `detail` "A
  conversa está encerrada: a outra pessoa não está mais no Workspace." O código entra no
  `ErrorCode` e no `ERROR_STATUS` do filter com 422, na mesma tarefa (rule de erros da API).
- **A repetição de um `client_message_id` na encerrada também responde 422.** A conferência vem
  antes da gravação, e a Mensagem que já estava gravada continua no histórico. Só uma nova
  tentativa que atravessasse a exclusão da outra Pessoa cairia aqui, e ela é rara: a exclusão só
  acontece fora do produto.
- **Sem lock contra a exclusão simultânea.** Uma Mensagem que passa pela conferência enquanto a
  outra Pessoa é apagada fica gravada, porque a Mensagem não referencia a outra Pessoa. É o mesmo
  efeito de ela ter sido enviada um instante antes, e a exclusão só acontece fora do produto.
- **A Conversa consigo mesma não precisa de caso próprio.** A outra Pessoa dela é a própria Pessoa,
  que existe enquanto tiver Sessão; a consulta trata as duas iguais.
- **Na web, a página da Conversa direta deixa de tratar `counterpart: null` como não encontrada.**
  Ela mostra o cabeçalho com "alguém", o histórico e o aviso no lugar do composer, e registra a
  Conversa aberta na barra lateral como as outras (o contexto já aceita `counterpart: null`). O
  título da página passa a "alguém".
- **Sem o começo da Conversa na encerrada.** O frame mostra só as Mensagens de quem ficou, e o texto
  do começo cita a outra Pessoa pelo nome. A página passa `intro={null}`.
- **O composer dá lugar ao aviso dentro do `ChannelConversation`,** por uma prop `closedNotice`:
  com ela, o componente mostra o texto no lugar do `MessageComposer`, num `<p>` com o tom do frame,
  e o resto (histórico, Tentar de novo das Mensagens desta visita) não muda. Uma Mensagem enviada
  antes de recarregar, numa página aberta antes da exclusão, recebe o 422 como qualquer falha e
  mostra "Não enviada", sem estado novo.
- **"alguém" sai de um componente só.** O cabeçalho e a linha da barra lateral usam o mesmo texto e
  o avatar "?" do frame; nenhum dos dois é botão de perfil (PRD, H2, "sem perfil").
- **A outra Pessoa da encerrada não é clicável no histórico** porque as Mensagens dela somem em
  cascata; as de quem ficou abrem o perfil de quem ficou, como em qualquer Conversa.
- **A Pessoa descartável é a `extraPerson`** (CA5), que o teste apaga no meio do cenário com o
  `removePerson`, criados para o Aviso no histórico da F03 e usados no perfil da tarefa 04: a
  fixture nova repetiria as duas. O texto do CA5 mudou para dizer isso.
- **O `conversation_closed` não entra em "Erros" do LLD** (CA6): o catálogo de códigos mora nos
  snapshots OpenAPI, e "Erros" só lista os códigos que valem para qualquer rota. O 422 entra na
  linha da rota de envio em "Interfaces", e o texto do CA6 mudou para dizer isso.
- **O avatar "?" é uma variante do `Avatar` para a Pessoa desconhecida,** com "?" sobre
  `bg-fg-subtle` e `text-fg-inverse`, tokens semânticos que já existem nos dois temas: o design
  system não tem token de avatar neutro. A cor é conferida contra o frame na validação visual; se
  não bater com nenhum token, a tarefa para e propõe o token ao design system.

## Arquivos e interfaces

**API do chat**
- `src/common/errors/error-code.ts`: `conversation_closed`.
- `src/common/errors/problem-details.filter.ts`: `conversation_closed: 422` no `ERROR_STATUS`.
- `src/conversations/conversations.errors.ts`: `ConversationClosedError`.
- `src/conversations/conversations.repository.ts`: `findSendState(id, personId)`, que devolve
  `null` sem participação ou `{ closed: boolean }`.
- `src/conversations/conversations.service.ts`: `assertCanSend(id, personId)`.
- `src/messages/messages.service.ts`: `sendMessage` usa o `assertCanSend`.
- `src/messages/messages.controller.ts`: `@ApiProblemResponse(422, ['conversation_closed'])` no
  envio.
- `openapi.json`: regravado pelo `pnpm openapi`.
- Testes: o `describe` novo em `test/direct-conversations.e2e-spec.ts`; um atalho para apagar a
  Pessoa no banco, se o `deletePerson` de `test/support/message-rows.ts` não servir como está.

**Web**
- `src/app/components/avatar.tsx`: a variante da Pessoa desconhecida.
- `src/app/components/unknown-person.ts` (ou junto do avatar): o texto "alguém".
- `src/app/components/direct-conversation-header.tsx`: `counterpart` anulável, com "alguém", o
  avatar "?" e sem @usuário.
- `src/app/components/direct-conversations-section.tsx`: a linha da encerrada, com "alguém" e o
  avatar "?".
- `src/app/components/channel-conversation.tsx`: a prop `closedNotice`.
- `src/app/(app)/(shell)/conversas/[id]/page.tsx`: a encerrada, com o título "alguém".
- `e2e/fixtures.ts`: o que o cenário precisar para achar o aviso e a linha "alguém".
- `e2e/04-conversas-diretas-e-perfis/conversa-encerrada.spec.ts` e a seção 4 de
  `e2e/plans/04-conversas-diretas-e-perfis.plan.md`.

## Testes existentes que mudam

- `test/openapi.e2e-spec.ts`: o snapshot muda pelo 422 na rota de envio.
- Nenhum teste do Playwright depende da página da encerrada mostrar "Conversa não encontrada".

## Mudança de dados

Nenhuma.

## Documentos atualizados

Pela skill `lld`, no modo atualizar:

- `docs/lld.md`, seção "Dados", regras de Conversas e participação: a Conversa direta está
  encerrada quando a outra Pessoa do `direct_key` não existe mais; a Conversa consigo mesma nunca
  se encerra; a encerrada continua com a participação de quem ficou, recusa Mensagens e mantém o
  histórico (spec da F04, "Conversas e participação").
- `docs/lld.md`, seção "Interfaces", tabela "API do chat: Conversas", linha de
  `POST /v1/conversations/:id/messages`: "Alteração `planejada`: na Conversa direta encerrada,
  responde 422 `conversation_closed` sem gravar, depois da conferência de participação".
- `docs/lld.md`, seção "Módulos da API do chat", linha do `messages`: "Alteração `planejada`: recusa
  a Mensagem na Conversa direta encerrada, perguntando ao `conversations`".
- `docs/lld.md`, seção "Cliente", tabela "Telas": nas linhas de `/conversas/<id>` e da barra
  lateral, "Alteração `planejada`" com a encerrada ("alguém", sem perfil, e o aviso no lugar do
  campo de Mensagem; a linha por último).
- `tarefa.md` desta tarefa: o Status passa a "em andamento", e o texto do CA5 e do CA6 muda pelas
  decisões acima.
