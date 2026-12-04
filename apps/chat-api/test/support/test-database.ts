import pg from 'pg';
import { PUBLIC_CHANNEL_PARTICIPATIONS_LOCK } from '../../src/conversations/conversations.repository.js';

let pool: pg.Pool | undefined;

/**
 * Consulta direta ao chat_test, para o teste conferir a linha que a ação gravou ou preparar um
 * caso no Arrange. O `DATABASE_URL` já aponta para o chat_test (use-test-database).
 */
export async function queryTestDatabase<Row extends pg.QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<Row[]> {
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const result = await pool.query<Row>(sql, params);
  return result.rows;
}

/**
 * Roda a consulta sob o lock das participações, como a criação de conta e a de Canal público. É
 * para apagar um Canal ou uma Pessoa: sem o lock, a criação de conta ou de Canal de outro teste,
 * em paralelo, pode ler a linha antes de ela sumir e gravar uma participação que a chave
 * estrangeira recusa.
 */
export async function queryUnderParticipationsLock(sql: string, params: unknown[] = []): Promise<void> {
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [PUBLIC_CHANNEL_PARTICIPATIONS_LOCK]);
    await client.query(sql, params);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Fecha a conexão do arquivo de teste; chamado no `afterAll`. */
export async function closeTestDatabase(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
