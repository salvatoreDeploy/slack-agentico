import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import { Person } from './person.entity.js';

/** Uma Pessoa achada pela busca, com a marca de quem já participa da Conversa. */
export interface PersonSearchResult {
  id: string;
  name: string;
  username: string;
  /** Se já participa da Conversa da busca; `null` na busca sem Conversa. */
  isParticipant: boolean | null;
}

/** Qual única o banco recusou ao gravar a Pessoa, ou `null` se gravou. */
export type PersonConflict = 'email' | 'username' | null;

@Injectable()
export class PeopleRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get people() {
    return this.txHost.tx.getRepository(Person);
  }

  findByEmail(email: string): Promise<Person | null> {
    return this.people.findOneBy({ email });
  }

  /** A Pessoa do id, ou `null` se ela não existe, inclusive a que foi apagada. */
  findById(id: string): Promise<Person | null> {
    return this.people.findOneBy({ id });
  }

  /** As Pessoas que existem entre os ids, em qualquer ordem; as que não existem ficam de fora. */
  findByIds(ids: string[]): Promise<Person[]> {
    return ids.length === 0 ? Promise.resolve([]) : this.people.findBy({ id: In(ids) });
  }

  /**
   * As Pessoas cujo nome tem uma palavra que começa com o termo, ou cujo @usuário começa com ele,
   * sem diferenciar maiúsculas e acentos, em ordem de nome e, no empate, de @usuário (spec da F03,
   * "Busca de Pessoas"). O `\`, o `%` e o `_` do termo valem como texto no `LIKE`. Sem índice: a
   * consulta varre `people`, porque o `unaccent` não é `IMMUTABLE` e o Workspace é pequeno. Sem a
   * Conversa, a marca de quem participa vem nula (spec da F04, "Busca").
   */
  async search(term: string, conversationId: string | null, limit: number): Promise<PersonSearchResult[]> {
    const rows: { id: string; name: string; username: string; is_participant: boolean | null }[] = await this.txHost.tx.query(
      `SELECT person.id, person.name, person.username,
              CASE WHEN $2::uuid IS NULL THEN NULL ELSE EXISTS (
                SELECT 1 FROM participations
                WHERE participations.conversation_id = $2 AND participations.person_id = person.id
              ) END AS is_participant
       FROM people person, LATERAL (SELECT unaccent(lower($1)) AS prefix) term
       WHERE unaccent(lower(person.name)) LIKE term.prefix || '%'
          OR unaccent(lower(person.name)) LIKE '% ' || term.prefix || '%'
          OR person.username LIKE term.prefix || '%'
       ORDER BY person.name, person.username
       LIMIT $3`,
      [escapeLike(term), conversationId, limit],
    );
    return rows.map((row) => ({ id: row.id, name: row.name, username: row.username, isParticipant: row.is_participant }));
  }

  async existsByUsername(username: string): Promise<boolean> {
    return this.people.existsBy({ username });
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.people.update({ id }, { passwordHash });
  }

  /**
   * Grava a Pessoa; as únicas do banco decidem os conflitos, inclusive sob concorrência. O
   * conflito não levanta erro (`ON CONFLICT DO NOTHING`), para não abortar a transação de quem
   * chama e permitir uma nova tentativa dentro dela, como a da criação de conta.
   */
  async insert(person: Person): Promise<PersonConflict> {
    const result = await this.people
      .createQueryBuilder()
      .insert()
      .values(person)
      .orIgnore()
      .returning('id')
      .execute();
    if ((result.raw as unknown[]).length > 0) {
      return null;
    }
    return (await this.people.existsBy({ email: person.email })) ? 'email' : 'username';
  }
}

/** O termo com o `\`, o `%` e o `_` escapados, para o `LIKE` os comparar como texto. */
function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (character) => `\\${character}`);
}
