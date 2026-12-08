# Plano da F04-T01: Design da F04 no Pencil

Tarefa: [tarefa.md](tarefa.md) · Spec: [spec.md](../../spec.md) · PRD: [prd.md](../../prd.md)

## Critérios

### CA1

**Marca:** revisão humana

**Cenário:** Quem revisa abre os frames `Diálogos / Nova conversa / <Estado>` da decisão "Frames"
e encontra:
- em `Antes de digitar`, o campo vazio e só a instrução "Busque por nome ou @usuário", sem lista;
- em `Resultados`, um termo digitado e os resultados com o avatar, o nome e o @usuário, sem cargo,
  com "(você)" na própria Pessoa;
- os estados Ninguém encontrado, Abrindo e Falha ao abrir com os mesmos resultados e o microtexto
  da decisão "Microtexto".

### CA2

**Marca:** revisão humana

**Cenário:** Quem revisa abre os frames `Painel de perfil / <Estado>` da decisão "Frames" e
encontra:
- o avatar, o nome e o @usuário;
- cargo, telefone, Status e Presença, cada um com o rótulo e "—", sem bolinha de Presença, sem a
  hora local, sem o e-mail e sem o selo de administrador;
- o botão "Enviar mensagem" no perfil de outra Pessoa e no próprio perfil;
- em `Pessoa não encontrada`, o texto "Este perfil não está mais disponível.".

### CA3

**Marca:** revisão humana

**Cenário:** Quem revisa abre `Conversa / Lista / Início da conversa consigo mesma` e encontra a
Conversa direta consigo mesma vazia, com o texto "Este é o seu espaço. Escreva notas e rascunhos
que só você vê.", e, na barra lateral, a linha dela em primeiro na seção Conversas diretas, com
"(você)" depois do nome.

### CA4

**Marca:** revisão humana

**Cenário:** Quem revisa abre `Conversa / Estrutura / Conversa direta encerrada` e encontra
"alguém" no cabeçalho e na última linha da seção Conversas diretas, só as Mensagens de quem ficou e,
no lugar do campo de Mensagem, "Esta Pessoa não está mais no Workspace. A conversa fica só para
leitura.".

### CA5

**Marca:** revisão humana

**Cenário:** Quem revisa abre `Conversa / Lista / Autor da Mensagem com foco` e encontra o nome e o
avatar do autor de uma Mensagem com o anel de foco do design system em volta dos dois.

### CA6

**Marca:** documento

**Cenário:** Quem revisa abre o `frames-da-f04.md` na pasta desta tarefa e encontra a tabela com
cada frame da decisão "Frames", se foi ajustado, renomeado, apagado ou é novo e o que mudou, o microtexto
novo e o que ficou fora: o `Painel de perfil / Selo de administrador` (F10), os frames de Status e
de Presença (F09) e o `Atividade / Vazio em Mensagens diretas` (F08). As capturas da conferência
ficam na pasta só até o de acordo de quem revisa e são apagadas antes do commit (`AGENTS.md` da
raiz, "Planejamento").

### CA7

**Marca:** revisão humana

**Cenário:** Quem revisa percorre os frames da decisão "Frames" e encontra, em todos, a seção da
barra lateral com o título "Conversas diretas", e não "Mensagens diretas". Nos frames da Conversa
direta, o cabeçalho mostra o avatar, o nome e o @usuário da outra Pessoa, sem Status nem bolinha de
Presença.

## Contrato

O contrato não muda.

## Verificação do contrato

Nenhuma: a tarefa não cria rota, evento nem tabela.

## Decisões

- **Inventário feito no plano.** Com o `slack-ia.pen` aberto, o MCP leu os frames da F04:
  - a barra lateral tem a seção "Mensagens diretas", e a linha da Conversa consigo mesma tem "você",
    sem parênteses, como sufixo;
  - "Nova conversa" tem a descrição "Escolha alguém para conversar em particular." e o placeholder
    "Buscar por nome ou @usuário", e a Lista mostra Pessoas antes de digitar, cada uma com "@usuário
    · cargo";
  - o perfil de outra Pessoa tem o cargo, o selo "Administrador", a Presença "Disponível", o Status,
    a hora local, o botão "Mensagem" e "Informações de contato", com o e-mail e o telefone;
  - o início da Conversa direta diz "Este é o começo da sua conversa direta com Regina Fonseca.", e
    o cabeçalho mostra o Status da outra Pessoa.
- **Frames:**

  | Frame hoje | Frame depois | O que a tarefa faz |
  | --- | --- | --- |
  | `Diálogos / Nova conversa / Carregando` | `Diálogos / Nova conversa / Antes de digitar` | O campo vazio e a instrução, sem lista nem spinner |
  | `Diálogos / Nova conversa / Lista` | `Diálogos / Nova conversa / Resultados` | O termo "lu" no campo e os resultados com o @usuário no lugar de "@usuário · cargo"; "(você)" na própria Pessoa |
  | `Diálogos / Nova conversa / Ninguém encontrado` | O mesmo | O texto da decisão "Microtexto" |
  | `Diálogos / Nova conversa / Abrindo` | O mesmo | Os resultados sem cargo |
  | `Diálogos / Nova conversa / Falha ao abrir` | O mesmo | Os resultados sem cargo; o texto da decisão "Microtexto" |
  | `Painel de perfil / Outra pessoa` | O mesmo | Os campos com "—", sem selo, sem hora local e sem e-mail; "Enviar mensagem" |
  | `Painel de perfil / Próprio perfil` | O mesmo | Os mesmos ajustes |
  | `Painel de perfil / Abrindo conversa direta` | O mesmo | Os mesmos ajustes, com o spinner em "Enviar mensagem" |
  | `Painel de perfil / Falha ao abrir conversa direta` | O mesmo | Os mesmos ajustes |
  | `Painel de perfil / Pessoa não encontrada` | O mesmo | O texto da decisão "Microtexto" |
  | `Painel de perfil / Carregando` e `Erro ao carregar (difere do código)` | Os mesmos | Nada além da barra lateral |
  | `Painel de perfil / Sem cargo, telefone e hora local` | — | Apagado (decisão "O frame sem campos sai") |
  | `Conversa / Estrutura / Conversa direta` | O mesmo | O cabeçalho sem o Status; a seção "Conversas diretas" |
  | `Conversa / Lista / Início da conversa direta` | O mesmo | O cabeçalho sem o Status; a seção "Conversas diretas" |
  | — | `Conversa / Lista / Início da conversa consigo mesma` | Novo, a partir do início da Conversa direta |
  | — | `Conversa / Estrutura / Conversa direta encerrada` | Novo, a partir da Conversa direta |
  | — | `Conversa / Lista / Autor da Mensagem com foco` | Novo, a partir da Conversa direta |

- **Barra lateral em todos os frames da F04.** Nos frames da tabela, a seção passa a se chamar
  "Conversas diretas" (decisão do grilling do PRD), e a linha da Conversa consigo mesma vai para o
  primeiro lugar, com "(você)". Os frames de outras funcionalidades ficam como estão e são ajustados
  pelas tarefas delas.
- **Microtexto novo:**
  - "Busque por nome ou @usuário", a instrução antes de digitar;
  - "Ninguém encontrado com esse nome ou @usuário.", o mesmo da F03;
  - "Não foi possível abrir a conversa. Tente de novo.", a falha ao abrir no diálogo e no painel;
  - "Enviar mensagem", no lugar de "Mensagem";
  - "Este perfil não está mais disponível.";
  - "Este é o seu espaço. Escreva notas e rascunhos que só você vê.";
  - "Esta Pessoa não está mais no Workspace. A conversa fica só para leitura.";
  - "alguém", o nome da outra Pessoa na Conversa encerrada.
- **O e-mail sai do perfil.** O PRD (H4) lista o avatar, o nome, o @usuário, cargo, telefone,
  Status e Presença, e não o e-mail. "Informações de contato" fica com o telefone.
- **Fora da F04:** o `Painel de perfil / Selo de administrador` (F10), os frames das páginas de
  Status e de Presença (F09) e o `Atividade / Vazio em Mensagens diretas` (F08) ficam como estão.
- **Sem variables no arquivo.** Como na F03-T01, os frames ajustados herdam os valores das cópias, e
  o tema escuro é conferido na validação visual das tarefas de tela, contra os tokens do
  `globals.css`.
- **Sem MCP, a tarefa para.** Com o `slack-ia.pen` fechado ou o MCP desconectado, a implementação
  para e avisa.
- **O frame sem campos sai.** O `Painel de perfil / Sem cargo, telefone e hora local` ficaria igual
  ao `Outra pessoa` depois do ajuste, porque na F04 os campos estão sempre vazios. A tarefa o apaga,
  e a F09, que desenha os campos preenchidos, decide se precisa de um estado sem valores.
- **CA7 novo.** A tarefa não tinha critério para o título da seção "Conversas diretas" e para o
  cabeçalho da Conversa direta sem o Status, que a decisão "Barra lateral em todos os frames da
  F04" e a tabela "Frames" pedem. O commit de plano acrescenta o CA7 à tarefa.

## Arquivos e interfaces

- `slack-ia.pen`: os ajustes, as renomeações e os frames novos da decisão "Frames", editados só
  pelo MCP `pencil`.
- `docs/funcionalidades/04-conversas-diretas-e-perfis/tarefas/01-design-no-pencil/frames-da-f04.md`:
  o registro do CA6.

## Testes existentes que mudam

Nenhum.

## Mudança de dados

Nenhuma.

## Documentos atualizados

- `docs/funcionalidades/04-conversas-diretas-e-perfis/spec.md`, seção "Design no Pencil": os nomes
  dos frames passam aos nomes da decisão "Frames" (`Antes de digitar` e `Resultados` no lugar de
  `Carregando` e `Lista`), entram os três frames novos e sai o `Sem cargo, telefone e hora local`.
- `tarefa.md` desta tarefa: entra o CA7.
