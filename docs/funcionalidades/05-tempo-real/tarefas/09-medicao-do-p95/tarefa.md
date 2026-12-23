# 09: Medição do p95

**Status:** a fazer

**O que construir:** a prova de que a Mensagem chega às outras Pessoas em até 1 segundo, no p95,
com a gravação no Redis no caminho. Um script da API do chat conecta 50 clientes Socket.IO, de
Pessoas de um Canal público, envia uma Mensagem por segundo pelo HTTP durante 2 minutos e mede o
tempo entre a resposta do envio e a chegada em cada cliente.

Fonte: PRD da F05, H1; spec da F05, "Decisões de teste" (Medição do p95); HLD, "Requisitos de
qualidade" (Tempo real).

**Decisões consumidas de outras tarefas:**
- O caminho de publicação com a gravação no Redis: tarefa 06.
- O atalho do cliente Socket.IO: tarefa 03.

**Bloqueada por:** 06 (Recuperação depois de uma queda e faixa de conexão)

- [ ] **CA1** · O script roda no contêiner da `chat-api` por um comando do projeto, cria as
  Pessoas que usa e as apaga ao fim.
- [ ] **CA2** · O `medicao-p95.md`, na pasta desta tarefa, registra a carga, o ambiente, o p50, o
  p95 e o máximo, comparados à meta de 1 segundo.
- [ ] **CA3** · Se o p95 passar de 1 segundo, o registro diz onde o tempo foi gasto, e a correção
  entra nesta tarefa ou numa tarefa nova, com o motivo no registro.
- [ ] **CA4** · O comando entra no `apps/chat-api/AGENTS.md`, fora da Verificação completa, porque
  é uma medição, e não um teste.
