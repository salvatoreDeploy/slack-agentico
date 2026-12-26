import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { parseCookie } from 'cookie';
import { v7 as uuidv7 } from 'uuid';
import { EventsService } from '../events/events.service.js';
import { normalizeEmail } from '../people/people-rules.js';
import { PasswordHasher } from '../people/password-hasher.js';
import { PeopleService } from '../people/people.service.js';
import { Person } from '../people/person.entity.js';
import {
  hashSessionToken,
  newSessionToken,
  SESSION_COOKIE,
  SESSION_DURATION_MS,
  SESSION_RENEWAL_INTERVAL_MS,
} from './session-rules.js';
import { Session } from './session.entity.js';
import {
  InvalidCredentialsError,
  PasswordUnchangedError,
  UnauthenticatedError,
  WrongCurrentPasswordError,
} from './sessions.errors.js';
import { LoginAttemptsService } from './login-attempts.service.js';
import { SessionsRepository } from './sessions.repository.js';

export interface LoginResult {
  token: string;
  person: Person;
}

/** A Sessão que o guard aceitou: o id dela e a Pessoa. */
export interface AuthenticatedSession {
  sessionId: string;
  person: Person;
}

/** Login e validação da Sessão (LLD, "Estados e regras", seção "Sessão e login"). */
@Injectable()
export class SessionsService {
  constructor(
    private readonly sessions: SessionsRepository,
    private readonly people: PeopleService,
    private readonly passwords: PasswordHasher,
    private readonly attempts: LoginAttemptsService,
    private readonly events: EventsService,
  ) {}

  /**
   * Confere o limite de tentativas e a senha e cria a Sessão (LLD, "Sessão e login", "Login").
   * Para e-mail inexistente, confere contra o hash fixo, para o tempo de resposta não revelar se a
   * conta existe, e conta a falha do mesmo jeito.
   */
  async login(rawEmail: string, password: string): Promise<LoginResult> {
    const email = normalizeEmail(rawEmail);
    await this.attempts.assertNotBlocked(email);

    const person = await this.people.findByEmail(email);
    const valid = person
      ? await this.passwords.verify(person.passwordHash, password)
      : await this.passwords.verifyAgainstDummy(password);
    if (!person || !valid) {
      await this.attempts.registerFailure(email);
      throw new InvalidCredentialsError();
    }

    await this.attempts.clear(email);
    const token = newSessionToken();
    const now = new Date();
    const session = new Session();
    session.id = uuidv7();
    session.personId = person.id;
    session.tokenHash = hashSessionToken(token);
    session.lastUsedAt = now;
    session.expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);
    await this.sessions.insert(session);
    return { token, person };
  }

  /**
   * A Sessão do cookie de sessão do cabeçalho `Cookie`, o mesmo nas rotas e no handshake do
   * WebSocket (LLD, "Interfaces"). Sem o cookie, responde como o token desconhecido.
   */
  async authenticateCookie(cookieHeader: string | undefined): Promise<AuthenticatedSession> {
    const token = parseCookie(cookieHeader ?? '')[SESSION_COOKIE];
    if (!token) {
      throw new UnauthenticatedError();
    }
    return this.authenticate(token);
  }

  /**
   * A Sessão do token, com a Pessoa dela (LLD, "Sessão e login", "Validação de cada requisição").
   * Token desconhecido ou Sessão vencida respondem igual, e a vencida é apagada nessa hora. Com o
   * último uso a um intervalo de renovação ou mais, a validade é renovada.
   */
  async authenticate(token: string): Promise<AuthenticatedSession> {
    const session = await this.sessions.findByTokenHashWithPerson(hashSessionToken(token));
    if (!session?.person) {
      throw new UnauthenticatedError();
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      await this.sessions.deleteById(session.id);
      throw new UnauthenticatedError();
    }
    if (session.lastUsedAt.getTime() <= Date.now() - SESSION_RENEWAL_INTERVAL_MS) {
      await this.sessions.renew(session.id);
    }
    return { sessionId: session.id, person: session.person };
  }

  /**
   * Sair: apaga a Sessão da requisição e encerra as conexões dela no tempo real; as outras Sessões
   * da Pessoa continuam.
   */
  async logout(sessionId: string): Promise<void> {
    await this.sessions.deleteById(sessionId);
    this.events.endSessions([sessionId]);
  }

  /**
   * Revoga as Sessões da Pessoa: todas, ou todas menos `except` (a atual, na troca de senha), e
   * devolve os ids apagados. A Sessão revogada é recusada na próxima requisição; as conexões dela
   * no tempo real, quem chama encerra depois do commit, ou a conferência das Sessões conectadas.
   */
  revokeAll(personId: string, options: { except?: string } = {}): Promise<string[]> {
    return this.sessions.deleteByPerson(personId, options.except);
  }

  /**
   * Dos ids, os das Sessões que ainda valem, sem renovar, para a conferência das Sessões conectadas
   * (LLD, "Processos de segundo plano").
   */
  findValidSessionIds(ids: readonly string[]): Promise<string[]> {
    return this.sessions.findValidIds(ids);
  }

  /** Apaga as Sessões vencidas e diz quantas eram (LLD, "Processos de segundo plano"). */
  purgeExpired(): Promise<number> {
    return this.sessions.deleteExpired();
  }

  /**
   * Troca a senha da Pessoa da Sessão (LLD, "Sessão e login", "Sair, trocar a senha e revogar").
   * A senha atual entra no mesmo limite de tentativas do login: errada, conta como falha; certa,
   * apaga as falhas. O hash novo e a revogação das outras Sessões vão numa transação só; a Sessão
   * da requisição continua.
   */
  async changePassword(
    session: AuthenticatedSession,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const { person } = session;
    await this.attempts.assertNotBlocked(person.email);
    if (!(await this.passwords.verify(person.passwordHash, currentPassword))) {
      await this.attempts.registerFailure(person.email);
      throw new WrongCurrentPasswordError();
    }
    await this.attempts.clear(person.email);
    if (newPassword === currentPassword) {
      throw new PasswordUnchangedError();
    }
    const revoked = await this.replacePassword(session, newPassword);
    this.events.endSessions(revoked);
  }

  @Transactional()
  private async replacePassword(session: AuthenticatedSession, newPassword: string): Promise<string[]> {
    await this.people.setPassword(session.person.id, newPassword);
    return this.revokeAll(session.person.id, { except: session.sessionId });
  }
}
