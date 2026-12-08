# PRD: Conversas diretas e perfis (F04)

## 1. Resumo executivo

- **Problema**: Hoje só se conversa em Canais, onde tudo chega a um grupo. Para falar com uma
  Pessoa só, a Pessoa precisaria criar um Canal privado com ela, e não tem como saber quem é quem
  no Workspace além do nome e do avatar ao lado de uma Mensagem.
- **Solução proposta**: A Pessoa busca alguém por nome ou @usuário e abre uma Conversa direta com
  ele, que só as duas veem. Clicando no nome ou no avatar de quem escreveu uma Mensagem, ela vê o
  perfil dessa Pessoa e abre a Conversa direta de lá.
- **Critérios de sucesso**: Esta funcionalidade não move sozinha nenhuma métrica do product brief
  ("Objetivos e métricas de sucesso"). Ela completa os itens 2 e 3 do escopo do MVP ("conversas
  diretas (1:1)" e "buscar pessoas por nome ou @usuário para abrir uma conversa direta e ver o
  perfil de qualquer pessoa") e é a base da Mensagem em Conversa direta que a funcionalidade 08
  notifica. Também cumpre os requisitos não funcionais "Acessibilidade" e "Idioma e fuso" do brief.

## 2. Experiência do usuário e funcionamento

### Personas

- **Pessoa**: alguém do time com conta no Workspace, que conversa com os colegas no navegador do
  desktop. Aqui, ela tanto abre a Conversa direta quanto a recebe.

### Fluxo principal

1. Na barra lateral, a Pessoa usa o botão da seção Conversas diretas, busca alguém por nome ou
   @usuário e o escolhe.
2. Ela cai na Conversa direta com essa Pessoa, nova ou já existente, que aparece na barra lateral
   dela.
3. Ela escreve a primeira Mensagem. A outra Pessoa vê a Conversa direta na barra lateral dela
   quando recarrega a página.
4. Num Canal ou numa Conversa direta, a Pessoa clica no nome ou no avatar de quem escreveu uma
   Mensagem, vê o perfil dessa Pessoa num painel ao lado da Conversa e abre a Conversa direta com
   ela por ali.

### Histórias de usuário e critérios de aceite

**H1.** Como Pessoa, quero buscar alguém por nome ou @usuário para encontrar com quem quero falar
sem saber onde ele escreveu por último.

- A seção Conversas diretas da barra lateral tem um botão que abre o diálogo de busca de Pessoas.
- A busca segue as regras da busca do Convite (PRD da F03, H3): começa no primeiro caractere,
  procura pelo começo de qualquer palavra do nome ou do @usuário, sem diferenciar maiúsculas e
  acentos, e mostra até 10 resultados, em ordem de nome, cada um com o avatar, o nome e o @usuário.
- Antes do primeiro caractere, o diálogo não lista ninguém e mostra só a instrução "Busque por
  nome ou @usuário".
- Como no Convite, os Bots não aparecem na busca.
- A própria Pessoa aparece na busca, marcada como "você".
- Escolher uma Pessoa abre a Conversa direta com ela (H2).
- Sem resultado, o diálogo avisa que nenhuma Pessoa foi encontrada.

**H2.** Como Pessoa, quero abrir uma Conversa direta com alguém para falar só com ele.

- Cada par de Pessoas tem uma Conversa direta só. Abrir de novo, pela busca ou pelo perfil, leva à
  Conversa direta que já existe, com o histórico dela.
- Ao abrir, a Pessoa cai na Conversa direta, que aparece na barra lateral dela enquanto estiver
  aberta, mesmo sem Mensagens.
- Uma Conversa direta aparece na barra lateral de cada uma das duas Pessoas quando tem ao menos uma
  Mensagem ou quando é a Conversa aberta naquele momento. A Conversa direta vazia some da barra
  lateral quando a Pessoa sai dela ou recarrega a página: abrir e não escrever não deixa rastro,
  nem para quem abriu nem para a outra Pessoa.
- A outra Pessoa vê a Conversa direta na barra lateral depois da primeira Mensagem, quando
  recarrega a página. Se ela abrir o endereço da Conversa direta antes disso, vê a Conversa vazia,
  porque também participa dela.
- O cabeçalho mostra o nome e o @usuário da outra Pessoa. A Presença no cabeçalho chega com a
  funcionalidade 09.
- A Conversa direta sem Mensagens mostra o estado vazio, com o avatar, o nome e o @usuário da
  outra Pessoa e um convite para escrever a primeira Mensagem.
- Dentro da Conversa direta, as Mensagens funcionam como no Canal público (PRD da F02, H4 e H5).
- A Pessoa pode abrir uma Conversa direta consigo mesma, que serve de rascunho e mostra o nome
  dela seguido de "(você)". O estado vazio dela diz "Este é o seu espaço. Escreva notas e
  rascunhos que só você vê.".
- Se a outra Pessoa for apagada (o que só acontece fora do produto), as Mensagens dela somem com
  ela, como nos Canais (spec da F02), e a Conversa direta fica encerrada para quem ficou: continua
  na barra lateral e no endereço com as Mensagens de quem ficou, o nome dela aparece como
  "alguém", sem perfil, e no lugar do campo de Mensagem aparece "Esta Pessoa não está mais no
  Workspace. A conversa fica só para leitura.".

**H3.** Como Pessoa, quero que uma Conversa direta fique invisível para os outros para que o que
escrevo ali chegue só a quem escrevi.

- Só as duas Pessoas da Conversa direta a veem e participam dela. Ninguém mais entra nela, e não
  há Convite em Conversa direta.
- A barra lateral tem a seção Conversas diretas, abaixo de Canais, com as Conversas diretas da
  Pessoa em ordem alfabética do nome da outra Pessoa, com o @usuário como desempate entre nomes
  iguais. Cada uma mostra o avatar e o nome. A Conversa direta consigo mesma fica sempre em
  primeiro.
- O endereço de uma Conversa direta aberto por quem não participa dela mostra o mesmo aviso de
  Conversa não encontrada de um endereço que não existe. Nada na resposta diz que a Conversa
  existe.
- O nome que aparece na barra lateral, no cabeçalho e no perfil é sempre o nome atual da Pessoa.

**H4.** Como Pessoa, quero ver o perfil de quem escreveu uma Mensagem para saber quem ele é antes
de responder.

- Clicar no nome ou no avatar do autor de uma Mensagem, num Canal ou numa Conversa direta, abre o
  perfil dele num painel ao lado da Conversa, sem sair dela.
- O perfil de uma Pessoa mostra o avatar, o nome e o @usuário, e os campos cargo, telefone, Status
  e Presença, cada um com o rótulo e um "—" no lugar do valor até a funcionalidade 09 permitir
  preenchê-los. A Presença fica sem indicador até lá.
- O perfil de uma Pessoa tem a ação "Enviar mensagem", que abre a Conversa direta com ela (H2) e
  fecha o painel. No próprio perfil, a mesma ação abre a Conversa direta consigo mesma.
- Abrir o perfil de outra Pessoa com o painel aberto troca o conteúdo do painel.
- O painel fecha quando a Pessoa vai para outra Conversa ou recarrega a página. O perfil não tem
  endereço próprio.
- Se a Pessoa do perfil for apagada enquanto o painel está aberto (o que só acontece fora do
  produto), o painel avisa que o perfil não está mais disponível.

**H5.** Como Pessoa, quero buscar, abrir Conversas diretas e ver perfis só com o teclado para não
depender do mouse.

- O botão da seção Conversas diretas, o diálogo de busca e o painel de perfil abrem e fecham pelo
  teclado (Esc fecha), e o foco volta ao que os abriu. Ao abrir uma Conversa direta, o foco vai ao
  campo de Mensagem.
- Na busca, as setas percorrem os resultados e Enter escolhe.
- O nome e o avatar do autor de uma Mensagem são alcançáveis por Tab e abrem o perfil com Enter.
- Os textos e os avisos da tela estão em português do Brasil.

### O que não é objetivo

- Editar o próprio perfil, a Presença e o Status, e a Presença no avatar e no cabeçalho: ficam com
  a funcionalidade 09.
- Bots na busca, perfil de Bot, Conversa direta com um Bot e Pedidos a Agentes: ficam com a
  funcionalidade 10, que cria as contas dos Bots.
- Conversa em grupo, com três Pessoas ou mais, fora de um Canal privado.
- Esconder, fechar, arquivar ou apagar uma Conversa direta.
- A Conversa direta aparecer na hora na barra lateral da outra Pessoa, e as Mensagens chegando na
  hora: ficam com a funcionalidade 05.
- Ordenar as Conversas diretas pela Mensagem mais recente e mostrar as Não lidas: ficam com as
  funcionalidades 05 e 06.
- Notificação de Mensagem em Conversa direta: fica com a funcionalidade 08.
- Bloquear ou silenciar uma Pessoa.
- Abrir o perfil pela lista de Participantes, pelo cabeçalho da Conversa direta, por uma Menção ou
  pelo próprio avatar: nesta funcionalidade, o perfil abre só pelo autor de uma Mensagem.
- Busca de Mensagens e lista de todas as Pessoas do Workspace: a busca de Mensagens fica para a
  Fase 2 (product brief, "Fora de escopo").
- Foto de perfil enviada pela Pessoa: o avatar é o que já existe.

## 3. Requisitos do sistema de IA

Não se aplica. Esta funcionalidade não envolve Agentes.

## 4. Riscos de produto

| Risco | Mitigação |
| --- | --- |
| A existência ou o conteúdo de uma Conversa direta vaza para uma terceira Pessoa | O endereço responde como Conversa inexistente para quem não participa, e a barra lateral só mostra as Conversas diretas da Pessoa |
| A Pessoa escreve e a outra não percebe, porque a Conversa direta só aparece ao recarregar | A barra lateral mostra a Conversa direta depois de recarregar até a funcionalidade 05 trazê-la na hora e a 08, a notificação |
| O perfil com os campos vazios parece quebrado | Cada campo mostra o rótulo e um "—", e a funcionalidade 09 vem logo depois para preenchê-los |
| A Pessoa perde as Mensagens de uma Conversa direta quando a outra Pessoa é apagada | Aceito: apagar uma Pessoa só acontece fora do produto e leva as Mensagens dela (spec da F02). As Mensagens de quem ficou continuam, só para leitura |
| A Pessoa escreve para a Pessoa errada, com nome parecido | A busca e o perfil mostram o nome e o @usuário, que é único, e o cabeçalho da Conversa direta mostra os dois |
| Sem a busca de todas as Pessoas, a Pessoa não acha alguém cujo nome não lembra | Aceito: a busca começa no primeiro caractere e procura em qualquer palavra do nome ou do @usuário |
