/**
 * `intervalo da conferência das Sessões conectadas`: 30 s; com ele, o fim da Sessão fora de uma
 * requisição chega à conexão em menos de 1 min (LLD, "Valores e configuração").
 */
export const SESSION_CHECK_INTERVAL_MS = 30_000;
