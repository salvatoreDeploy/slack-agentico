/**
 * Os códigos estáveis do contrato (LLD, "Erros"). Um código novo entra aqui e no mapa de
 * status do filter, na mesma tarefa.
 */
export type ErrorCode =
  | 'validation_failed'
  | 'malformed_body'
  | 'payload_too_large'
  | 'not_found'
  | 'unauthenticated'
  | 'invalid_credentials'
  | 'too_many_attempts'
  | 'wrong_current_password'
  | 'password_unchanged'
  | 'email_taken'
  | 'username_taken'
  | 'client_message_id_conflict'
  | 'channel_name_taken'
  | 'conversation_not_private'
  | 'conversation_closed'
  | 'request_rejected'
  | 'internal_error';
