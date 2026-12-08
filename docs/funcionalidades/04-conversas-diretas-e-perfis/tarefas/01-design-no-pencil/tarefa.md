# 01: Design da F04 no Pencil

**Status:** em andamento

**O que construir:** os frames da Conversa direta, do diálogo "Nova conversa" e do painel de perfil
no `slack-ia.pen` ajustados à spec, para as tarefas de tela terem o desenho e o microtexto de cada
estado antes do código. A tarefa ajusta os frames que já existem e desenha os que faltam, seguindo
o `docs/design-system.md`, "Fluxo com a ferramenta de design". O Pencil precisa estar aberto no
aplicativo para o MCP responder.

Fonte: spec da F04, "Design no Pencil" e "BFF e telas"; PRD da F04, H1 a H5.

**Bloqueada por:** Nenhuma (pode começar imediatamente)

- [x] **CA1** · "Nova conversa" mostra, antes do primeiro caractere, só a instrução "Busque por nome
  ou @usuário", no lugar da lista dos frames Lista e Carregando. Os resultados têm o avatar, o nome
  e o @usuário, com "(você)" na própria Pessoa, sem cargo nem Presença. Os estados Ninguém
  encontrado, Abrindo e Falha ao abrir seguem a spec.
- [x] **CA2** · O painel de perfil mostra cargo, telefone, Status e Presença com o rótulo e "—", sem
  indicador de Presença e sem a hora local, no lugar de esconder os campos. O "Próprio perfil" e o
  de outra Pessoa têm "Enviar mensagem". O estado "Pessoa não encontrada" usa o texto do PRD (H4).
- [x] **CA3** · Existem os frames da Conversa direta consigo mesma, vazia, com o texto do PRD (H2),
  e da barra lateral com ela em primeiro e "(você)" depois do nome.
- [x] **CA4** · Existe o frame da Conversa direta encerrada, com "alguém" no cabeçalho e na barra
  lateral e o aviso do PRD no lugar do campo de Mensagem.
- [x] **CA5** · Existe o frame do nome e do avatar do autor de uma Mensagem com o foco visível.
- [x] **CA6** · Um registro na pasta desta tarefa lista os frames pelo nome, diz quais foram
  ajustados e quais foram desenhados, e o que ficou fora: o `Painel de perfil / Selo de
  administrador` (F10) e os frames de Status e de Presença (F09).
- [x] **CA7** · Nos frames da F04, a seção da barra lateral se chama "Conversas diretas", e o
  cabeçalho da Conversa direta mostra o avatar, o nome e o @usuário, sem Status nem Presença.
