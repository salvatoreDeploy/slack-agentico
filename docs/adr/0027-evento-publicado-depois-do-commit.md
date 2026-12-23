---
status: aceita
---

# 0027 · Evento do tempo real publicado direto depois do commit, sem tabela de saída

A API do chat publica o evento do tempo real logo depois do commit da transação que o causou:
grava o evento nos eventos de reconexão de cada destinatário, no Redis, e o emite pelo WebSocket,
no mesmo processo, sem passar por uma tabela de saída no Banco do chat. A API roda com uma
instância só (HLD 6.2), então não há outro processo para avisar, e o caminho fica com uma escrita
a menos por Mensagem e sem um leitor da tabela rodando em segundo plano.

Descartada: a tabela de saída, gravada na mesma transação e lida por um publicador, que garante o
evento mesmo se o processo cair entre o commit e a publicação.
Custo aceito: se a API cair nesse intervalo, ou se o Redis falhar na gravação, o evento se perde.
O que foi gravado continua no banco e aparece ao recarregar ou ao reabrir a Conversa. Uma falha do
Redis faz a próxima reconexão responder "perdido", e o cliente recarrega pelo histórico, em vez de
receber uma recuperação com buracos. Se a API passar a ter mais de uma instância, a decisão volta à
mesa junto com a publicação entre instâncias (HLD, seção 11).
