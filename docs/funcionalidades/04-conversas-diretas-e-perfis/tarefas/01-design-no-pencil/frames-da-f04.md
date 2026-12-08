# Frames da F04

Registro do CA6 da F04-T01, feito em 2026-12-08 no `slack-ia.pen`, pelo MCP do Pencil.

## Frames

| Seção | Frame | Situação | O que mudou |
| --- | --- | --- | --- |
| Diálogos da casca | `Diálogos / Nova conversa / Antes de digitar` | Renomeado (era `Carregando`) | O campo vazio e a instrução "Busque por nome ou @usuário" no lugar dos esqueletos, sem lista |
| Diálogos da casca | `Diálogos / Nova conversa / Resultados` | Renomeado (era `Lista`) | O termo "lu" no campo; os resultados Alfredo Luiz, "Leonan Luppi (você)" e Luiz Carlos, cada um com o @usuário e sem cargo nem Presença |
| Diálogos da casca | `Diálogos / Nova conversa / Ninguém encontrado` | Ajustado | O texto virou "Ninguém encontrado com esse nome ou @usuário.", sem a descrição |
| Diálogos da casca | `Diálogos / Nova conversa / Abrindo` | Ajustado | Os resultados novos, esmaecidos enquanto a conversa abre |
| Diálogos da casca | `Diálogos / Nova conversa / Falha ao abrir` | Ajustado | Os resultados novos e "Não foi possível abrir a conversa. Tente de novo." |
| Painel de perfil | `Painel de perfil / Outra pessoa` | Ajustado | Regina Fonseca, @regina; Cargo, Telefone, Status e Presença com "—"; sem bolinha de Presença, hora local, selo e e-mail; botão "Enviar mensagem" |
| Painel de perfil | `Painel de perfil / Próprio perfil` | Ajustado | Os mesmos campos, com Leonan Luppi, @leonan; "Enviar mensagem", sem "Editar perfil" |
| Painel de perfil | `Painel de perfil / Abrindo conversa direta` | Ajustado | Os mesmos ajustes, com "Enviar mensagem" esmaecido |
| Painel de perfil | `Painel de perfil / Falha ao abrir conversa direta` | Ajustado | Os mesmos ajustes e "Não foi possível abrir a conversa. Tente de novo." abaixo do botão |
| Painel de perfil | `Painel de perfil / Pessoa não encontrada` | Ajustado | Só o texto "Este perfil não está mais disponível.", sem a descrição |
| Painel de perfil | `Painel de perfil / Carregando` e `Erro ao carregar (difere do código)` | Ajustados | Só a barra lateral |
| Painel de perfil | `Painel de perfil / Sem cargo, telefone e hora local` | Apagado | Ficaria igual a `Outra pessoa` |
| Conversa | `Conversa / Estrutura / Conversa consigo` e `Conversa / Lista / Início da conversa consigo` | Apagados, a pedido de quem revisou | Repetiam a Conversa consigo mesma de uma rodada anterior, com a seção "Mensagens diretas" e o Status no cabeçalho |
| Conversa | `Conversa / Estrutura / Conversa direta` | Ajustado | O cabeçalho com o avatar, o nome e "@regina", sem Status nem bolinha de Presença |
| Conversa | `Conversa / Lista / Início da conversa direta` | Ajustado | O mesmo cabeçalho e "Este é o começo da sua conversa direta com Regina Fonseca (@regina). Escreva a primeira mensagem." |
| Conversa | `Conversa / Lista / Início da conversa consigo mesma` | Ajustado e movido para 7680 × 4200 da seção | Ver "Divergência do plano". O cabeçalho "Leonan Luppi (você)" e "@leonan", sem Status; o texto "Este é o seu espaço. Escreva notas e rascunhos que só você vê."; a linha dela ativa e em primeiro na barra lateral |
| Conversa | `Conversa / Estrutura / Conversa direta encerrada` | Novo, em 7680 × 120 da seção | Cópia de `Conversa direta`: "alguém" no cabeçalho, sem @usuário, e na última linha da seção, ativa, com o avatar cinza "?"; só a Mensagem de Leonan Luppi; no lugar do campo de Mensagem, "Esta Pessoa não está mais no Workspace. A conversa fica só para leitura." |
| Conversa | `Conversa / Lista / Autor da Mensagem com foco` | Novo, em 7680 × 6240 da seção | Cópia de `Conversa direta`: a última Mensagem de Regina Fonseca com o contorno de foco de 2 px em `focus` (`#1d9bd1`), afastado 2 px, em volta do avatar e do nome do autor |

Em todos os frames da tabela, a seção da barra lateral se chama "Conversas diretas". A linha da
Conversa consigo mesma vem em primeiro, com "(você)", e as linhas não têm Status nem bolinha de
Presença.

## Divergência do plano

O plano marcava `Conversa / Lista / Início da conversa consigo mesma` como novo, mas um frame com
esse nome já existia em 9200 × 1140 da seção Conversa, fora da área dela e por isso invisível. O
inventário do plano não o viu. Em vez de criar um segundo frame com o mesmo nome, a tarefa ajustou
esse e o moveu para 7680 × 4200.

## Microtexto

- "Busque por nome ou @usuário";
- "Ninguém encontrado com esse nome ou @usuário.";
- "Não foi possível abrir a conversa. Tente de novo.";
- "Enviar mensagem";
- "Este perfil não está mais disponível.";
- "Este é o começo da sua conversa direta com Regina Fonseca (@regina). Escreva a primeira
  mensagem.";
- "Este é o seu espaço. Escreva notas e rascunhos que só você vê.";
- "Esta Pessoa não está mais no Workspace. A conversa fica só para leitura.";
- "alguém", o nome da outra Pessoa na Conversa encerrada.

## Fora da F04

- `Painel de perfil / Selo de administrador` ficou como estava (F10), ainda com a seção "Mensagens
  diretas".
- Os frames das páginas de Status e de Presença ficaram como estavam (F09).
- `Atividade / Vazio em Mensagens diretas` ficou como estava (F08).
- Os frames dos outros diálogos e das outras telas mantêm "Mensagens diretas" e são ajustados pelas
  tarefas das funcionalidades deles.

## Problemas que já existiam no arquivo

- O arquivo não tem variables, como a F02-T01 registrou. Os trechos ajustados herdam os valores
  das cópias, e o tema escuro fica para a validação visual das tarefas de tela.
- Os nomes e títulos nos diálogos e no painel usam tons do tema escuro (`#d1d2d3`) sobre fundo
  claro, com contraste baixo, como nos frames da F02 e da F03. O código segue os tokens.
- As cópias da Conversa direta herdaram os avisos de `fill_container` fora de layout das variantes
  de Mensagem desabilitadas que o frame de origem já tinha.

## Conferência

As 17 capturas dos frames da tabela foram exportadas pelo MCP do Pencil para a pasta da tarefa e
conferidas pelo usuário em 2026-12-08, que deu o de acordo. Elas foram apagadas antes do commit
(`AGENTS.md` da raiz, "Planejamento").
