# PRD: Tempo real (F05)

## 1. Resumo executivo

- **Problema**: Hoje a Pessoa só vê a Mensagem de outra Pessoa, o Canal novo, o Convite e a
  Conversa direta que alguém abriu com ela quando reabre a Conversa ou recarrega a página. Ela
  responde tarde, acha que ninguém escreveu ou que o chat não funciona, e não alcança as
  Mensagens mais antigas que as 50 mais recentes.
- **Solução proposta**: Tudo o que muda nas Conversas e na barra lateral aparece na hora, para as
  outras Pessoas e nas outras abas da mesma Pessoa, com o Aviso de digitando. O Histórico
  carrega as Mensagens mais antigas ao rolar para cima, e quem perde a conexão recebe o que perdeu
  ao voltar, sem recarregar a página.
- **Critérios de sucesso**: Esta funcionalidade não move sozinha nenhuma métrica do product brief
  ("Objetivos e métricas de sucesso"). Ela cumpre o item 4 do escopo do MVP ("ver as mensagens
  chegarem em tempo real, com aviso de 'digitando', histórico paginado"), menos as Não lidas, que
  ficam com a funcionalidade 06, e o requisito não funcional "Desempenho" do brief ("Mensagens em
  tempo real, sem atraso perceptível, e recuperação do que se perdeu numa queda de conexão"). É
  também a base em que as funcionalidades 06, 07 e 10 entregam Menções, edições e respostas do
  Agente na hora. Cumpre ainda os requisitos não funcionais "Acessibilidade", "Idioma e fuso" e
  "Sessão" do brief.

## 2. Experiência do usuário e funcionamento

### Personas

- **Pessoa**: alguém do time com conta no Workspace, que conversa com os colegas no navegador do
  desktop, muitas vezes com mais de uma aba aberta e numa rede que cai de vez em quando.
- **Operador**: quem revoga as Sessões de uma Pessoa fora do produto (PRD da F01, H7) e espera
  que o acesso dela pare na hora, inclusive o que chega sem ela agir.

### Fluxo principal

1. A Pessoa está no `#geral`. Outra Pessoa começa a escrever, e ela vê "Ana está digitando…"
   abaixo do Histórico.
2. A Mensagem da Ana aparece no fim do Canal em até 1 segundo, sem recarregar.
3. A Pessoa rola para cima para ler o que foi conversado antes. As Mensagens mais antigas vão
   carregando, sem a tela pular. Enquanto ela lê, chegam Mensagens novas, e aparece o botão
   "Novas mensagens", que a leva de volta ao fim.
4. Alguém a convida para um Canal privado, e o Canal aparece na barra lateral dela na hora.
5. O Wi-Fi cai. Uma faixa avisa que ela está sem conexão e que o produto está tentando
   reconectar. A conexão volta em dois minutos, a faixa some e as Mensagens que chegaram nesse
   intervalo aparecem no lugar certo, sem recarregar a página.

### Histórias de usuário e critérios de aceite

**H1.** Como Pessoa, quero ver as Mensagens das outras Pessoas chegarem na hora para responder
enquanto a conversa está acontecendo.

- A Mensagem de outra Pessoa aparece para quem está com a Conversa aberta em até 1 segundo, no
  p95, contado da confirmação do envio, sem recarregar nem reabrir a Conversa. A meta é medida no
  ambiente de desenvolvimento com 50 Pessoas conectadas no mesmo Canal público e uma Mensagem por
  segundo, até o HLD definir as hipóteses de dimensionamento, que passam a dar a carga da medição.
- A Mensagem chega numa Conversa que a Pessoa não está vendo e aparece quando ela abre essa
  Conversa, sem recarregar a página.
- Todas as Pessoas veem o Histórico de uma Conversa na mesma ordem, a de recebimento pelo
  servidor. Se a Mensagem de outra Pessoa chegou ao servidor antes da sua, a sua passa para o
  lugar certo assim que o envio é confirmado, sem precisar reabrir a Conversa (o que muda a
  regra do PRD da F02, H5).
- Enquanto não é enviada, a Mensagem da Pessoa fica no fim do Histórico dela, abaixo das que
  chegam. Uma nova tentativa que dá certo minutos depois põe a Mensagem no fim, como a mais
  recente, no momento em que o servidor a recebe, e não no lugar da primeira tentativa.
- Nenhuma Mensagem aparece duas vezes, nem a própria, nem quando a nova tentativa de um envio
  que falhou dá certo (PRD da F02, H5).
- Os separadores de dia ("Hoje", "Ontem", "20 de novembro") continuam certos com as Mensagens que
  chegam, inclusive quando a Pessoa deixa a Conversa aberta de um dia para o outro.
- Uma Mensagem de um Canal privado chega só aos Participantes dele, e uma de Conversa direta, só
  às duas Pessoas dela. Nada do que chega a quem não participa diz que a Mensagem ou a Conversa
  existe.

**H2.** Como Pessoa, quero que a barra lateral se atualize sozinha para saber das Conversas novas
sem recarregar a página.

- Um Canal público criado por outra Pessoa aparece na hora na barra lateral de todas as Pessoas,
  no lugar certo da ordem alfabética (PRD da F02, H2).
- Um Canal privado aparece na hora na barra lateral da Pessoa convidada, no lugar certo da ordem
  alfabética, com todo o Histórico anterior (PRD da F03).
- A Conversa direta aparece na hora na barra lateral da outra Pessoa quando recebe a primeira
  Mensagem (PRD da F04, H2). A Conversa direta aberta e vazia continua sem aparecer para a outra
  Pessoa.
- As Conversas diretas continuam em ordem alfabética do nome da outra Pessoa, com a Conversa
  direta consigo mesma em primeiro (PRD da F04, H3): uma Mensagem nova não muda a posição dela
  na lista.
- A Conversa que a Pessoa está lendo não muda nem perde o destaque quando a barra lateral se
  atualiza.
- Quem está na tela de Conversa não encontrada de um Canal privado e é convidada para ele
  continua nessa tela: o Canal aparece na barra lateral, e ela o abre de lá.

**H3.** Como Participante de um Canal privado, quero ver os Convites na hora para saber quem
passou a ler o Canal.

- O Aviso no histórico de um Convite aparece na hora para os Participantes que estão com o Canal
  aberto, no ponto em que aconteceu, junto com as Mensagens (PRD da F03).
- A contagem de Participantes do Canal se atualiza na hora para todos os Participantes.

**H4.** Como Pessoa, quero ver quem está escrevendo para esperar a resposta em vez de mudar de
assunto.

- Quando uma ou mais Pessoas escrevem no campo de Mensagem de uma Conversa, quem está com essa
  Conversa aberta vê o Aviso de digitando abaixo do Histórico, acima do campo de Mensagem:
  - uma Pessoa: "Ana está digitando…";
  - duas: "Ana e Bruno estão digitando…";
  - três ou mais: "Várias Pessoas estão digitando…".
- O aviso mostra o nome atual da Pessoa e vale para Canais públicos, Canais privados e Conversas
  diretas. Só os Participantes da Conversa o recebem.
- O aviso de uma Pessoa some quando ela envia a Mensagem, quando apaga todo o texto do campo,
  quando sai da Conversa, quando a conexão dela cai, ou depois de 5 segundos sem digitar.
- A Pessoa nunca vê o aviso de si mesma, nem quando escreve noutra aba. A Conversa direta consigo
  mesma não mostra o aviso.
- O aviso não empurra o Histórico nem o campo de Mensagem quando aparece ou some.

**H5.** Como Pessoa, quero rolar até as Mensagens mais antigas para ler o que foi conversado antes
de eu chegar.

- Ao abrir, a Conversa continua mostrando os 50 itens mais recentes do Histórico, Mensagens e
  Avisos no histórico juntos, rolada até o mais recente (PRD da F02, H4, e PRD da F03).
- Quando a Pessoa rola perto do topo, os 50 itens anteriores carregam sozinhos, e a Mensagem que
  ela estava lendo fica no mesmo lugar da tela.
- Enquanto carrega, o topo do Histórico mostra que está carregando. Se o carregamento falhar, o
  topo avisa e oferece tentar de novo, sem perder as Mensagens já mostradas.
- Ao chegar à primeira Mensagem, o topo mostra o começo da Conversa, com o mesmo conteúdo do
  estado vazio dela (PRD da F02, H4, e PRD da F04, H2), e para de carregar.
- Os Avisos no histórico aparecem entre as Mensagens, no ponto em que aconteceram, também nos
  itens mais antigos.

**H6.** Como Pessoa, quero continuar lendo o que está mais acima sem a tela pular quando chega
uma Mensagem nova.

- Se a Pessoa está no fim do Histórico, a Mensagem nova entra e a tela acompanha até ela.
- Se a Pessoa está lendo mais acima, a tela não se mexe e aparece o botão "Novas mensagens",
  que leva ao fim do Histórico. O botão não diz quantas Mensagens chegaram, porque contar as
  Mensagens não vistas é das Não lidas, da funcionalidade 06. O botão some quando ela chega ao
  fim, pelo botão ou rolando.
- A Mensagem que a própria Pessoa envia leva até o fim a tela da aba de onde ela enviou. Nas
  outras abas dela, essa Mensagem entra como a de qualquer outra Pessoa.

**H7.** Como Pessoa, quero que as minhas abas fiquem iguais para não ver uma coisa numa aba e
outra na aba ao lado.

- Tudo o que chega na hora para as outras Pessoas (H1 a H3) chega também às outras abas da mesma
  Pessoa, no mesmo navegador ou em outro: a Mensagem que ela enviou, o Canal que ela criou, o
  Canal privado para o qual a convidaram, a Conversa direta em que ela escreveu a primeira
  Mensagem.
- A Mensagem enviada numa aba aparece uma vez só nas outras, sem a marca de "enviando".
- A Conversa direta que ela abriu numa aba, ainda sem Mensagens, não aparece nas outras abas
  (PRD da F04, H2).

**H8.** Como Pessoa, quero saber quando estou sem conexão e receber o que perdi ao voltar para não
achar que a conversa parou.

- Quando a conexão de tempo real cai por mais de 2 segundos, uma faixa avisa "Sem conexão.
  Tentando reconectar…". O produto tenta reconectar sozinho, sem a Pessoa recarregar a página, e
  a faixa some quando a conexão volta.
- Durante a queda, a Pessoa continua lendo o que já está na tela e pode enviar Mensagens: o envio
  segue as regras do PRD da F02, H5, e uma Mensagem que não sai fica marcada como não enviada, com
  o texto preservado e a opção de tentar de novo.
- Quando a conexão volta em até 5 minutos, tudo o que aconteceu durante a queda (Mensagens, Avisos
  no histórico, Canais, Convites, Conversas diretas novas) aparece sem recarregar a página, uma vez
  só cada coisa e no lugar certo.
- Quando a queda dura mais de 5 minutos, a Conversa aberta e a barra lateral recarregam sozinhas
  ao voltar, sem recarregar a página. A Conversa volta aos 50 itens mais recentes do Histórico,
  e o texto que estava no campo de Mensagem é preservado.
- A faixa avisa sem tirar o foco do que a Pessoa estava fazendo.

**H9.** Como Pessoa, quero que sair encerre o tempo real em todas as abas para que ninguém leia
minhas Conversas num navegador que deixei aberto.

- A conexão de tempo real só abre com uma Sessão válida.
- Ao sair numa aba, todas as abas daquele navegador vão para Entrar na hora, sem esperar uma ação
  da Pessoa (o que muda a regra do PRD da F01, H5, para as abas abertas).
- Quando a Sessão é encerrada pela troca de senha noutro navegador (PRD da F01, H6), a conexão de
  tempo real daquele navegador é encerrada na hora e a tela vai para Entrar, sem esperar uma ação
  da Pessoa. Depois de sair ou da troca de senha, nada do que acontece nas Conversas chega àquele
  navegador.
- Quando a Sessão é revogada pelo Operador (PRD da F01, H7) ou vence, a conexão de tempo real
  daquele navegador é encerrada em até 1 minuto e a tela vai para Entrar, sem esperar uma ação da
  Pessoa. Nesse intervalo, só o que já chega pela conexão aberta pode aparecer: qualquer ação nova
  é recusada na hora, como na F01.
- Receber o que acontece nas Conversas não renova a Sessão: só uma ação da Pessoa, como abrir uma
  Conversa ou enviar uma Mensagem, conta como uso (PRD da F01, H3). Uma aba esquecida aberta e sem
  uso perde a Sessão em 30 dias, como hoje.

**H10.** Como Pessoa, quero usar o Histórico e os avisos só com o teclado para não depender do
mouse.

- Rolar o Histórico pelo teclado (setas, Page Up, Home) carrega as Mensagens mais antigas como a
  rolagem do mouse.
- O botão "Novas mensagens" é alcançável por Tab e leva ao fim com Enter, com o foco visível.
- A faixa de conexão e o Aviso de digitando são lidos por leitores de tela sem mover o foco.
- Os textos e os avisos da tela estão em português do Brasil.

### O que não é objetivo

- Não lidas, Menções e reordenar as Conversas pela Mensagem mais recente: ficam com a
  funcionalidade 06.
- Editar, apagar e citar Mensagens, e essas mudanças aparecendo na hora: ficam com a
  funcionalidade 07.
- Notificações na tela e do navegador: ficam com a funcionalidade 08.
- Presença (online ou ausente): fica com a funcionalidade 09.
- Mensagens de Bot e respostas do Agente na hora: ficam com a funcionalidade 10, sobre esta base.
- Fila de Mensagens escritas sem conexão, enviadas sozinhas quando a conexão volta: o envio sem
  conexão falha e oferece tentar de novo, como hoje.
- A Pessoa apagada sumir na hora (o que só acontece fora do produto): as Mensagens dela continuam
  na tela de quem está com a Conversa aberta, e a Conversa direta com ela aparece encerrada, só ao
  recarregar ou reabrir (spec da F02 e PRD da F04, H2).
- Pular para uma data ou para uma Mensagem antiga específica, e a busca de Mensagens: a busca fica
  para a Fase 2 (product brief, "Fora de escopo").
- Guardar o ponto de leitura depois de uma queda de mais de 5 minutos: a Conversa volta aos itens
  mais recentes, e onde a Pessoa parou de ler fica com as Não lidas, da funcionalidade 06.
- O Aviso de digitando na barra lateral, para uma Conversa que a Pessoa não está vendo: ele só
  aparece dentro da Conversa aberta.
- Mostrar quem leu uma Mensagem (confirmação de leitura).
- Tempo real no celular ou em app nativo (product brief, "Fora de escopo").

## 3. Requisitos do sistema de IA

Não se aplica. Esta funcionalidade não envolve Agentes.

## 4. Riscos de produto

| Risco | Mitigação |
| --- | --- |
| Uma Mensagem se perde na reconexão e a Pessoa não sabe que faltou algo | Dentro de 5 minutos, tudo o que aconteceu chega uma vez só; depois disso, a Conversa e a barra lateral recarregam sozinhas, em vez de mostrar um histórico com buracos |
| Uma Mensagem, um Aviso de digitando ou um Convite de Canal privado ou de Conversa direta chega a quem não participa | Só os Participantes recebem o que acontece numa Conversa, e nada do que chega a quem não participa revela a Conversa. É critério de aceite, conferido em teste |
| Um navegador esquecido aberto continua recebendo Mensagens depois de sair ou da revogação | Sair e trocar a senha encerram a conexão na hora; a revogação e o vencimento, em até 1 minuto, e qualquer ação nova é recusada na hora. Receber eventos não renova a Sessão, então a aba esquecida vence em 30 dias |
| A tela pula enquanto a Pessoa lê o Histórico, e ela perde o ponto | A tela só acompanha quem está no fim; quem lê acima vê o botão "Novas mensagens", e a página antiga carrega mantendo a Mensagem lida no lugar |
| O Aviso de digitando fica preso e a Pessoa espera uma resposta que não vem | O aviso some com o envio, com o campo vazio, ao sair da Conversa, na queda da conexão e depois de 5 segundos sem digitar |
| A faixa de conexão pisca numa rede instável e incomoda | A faixa só aparece depois de 2 segundos de queda e não tira o foco |
| O servidor único de 2 GB não aguenta as conexões abertas no pico | As hipóteses de dimensionamento estão A definir no HLD; a meta de 1 segundo no p95 é medida antes de concluir a funcionalidade |
