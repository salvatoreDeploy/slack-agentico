import { DomainError } from '../common/errors/domain.error.js';

/**
 * Id malformado, Conversa inexistente ou Conversa sem participação de quem pede, com a mesma
 * resposta nos três casos, para não revelar que a Conversa existe (LLD, "Segurança").
 */
export class ConversationNotFoundError extends DomainError {
  readonly code = 'not_found';

  constructor() {
    super('A conversa não existe ou você não participa dela.');
  }
}

/**
 * Já existe um Canal com o nome normalizado. O `detail` é genérico, e a tela diz o nome (spec da
 * F02, "Rotas da API do chat").
 */
export class ChannelNameTakenError extends DomainError {
  readonly code = 'channel_name_taken';

  constructor() {
    super('Já existe um Canal com esse nome.');
  }
}

/** O Convite só vale para um Canal privado (spec da F03, "Rotas da API do chat"). */
export class ConversationNotPrivateError extends DomainError {
  readonly code = 'conversation_not_private';

  constructor() {
    super('Só é possível convidar para um canal privado.');
  }
}

/** A Pessoa escolhida para a Conversa direta não existe, ou foi apagada (spec da F04). */
export class PersonNotFoundError extends DomainError {
  readonly code = 'not_found';

  constructor() {
    super('A pessoa não existe.');
  }
}

/**
 * A Conversa direta está encerrada: a outra Pessoa foi apagada. Ela fica só para leitura (spec da
 * F04, "Mensagem na Conversa encerrada").
 */
export class ConversationClosedError extends DomainError {
  readonly code = 'conversation_closed';

  constructor() {
    super('A conversa está encerrada: a outra pessoa não está mais no Workspace.');
  }
}
