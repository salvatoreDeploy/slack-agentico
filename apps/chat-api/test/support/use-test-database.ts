import { testDatabaseUrl } from './test-database-url.js';
import { testRedisUrl } from './test-redis-url.js';
import { TEST_WEB_ORIGIN } from './test-web-origin.js';

// Roda antes de cada arquivo de teste: a aplicação sobe contra o chat_test e o banco 1 do Redis, e
// nunca contra os do dia a dia.
process.env.DATABASE_URL = testDatabaseUrl();
process.env.REDIS_URL = testRedisUrl();
// Nos testes, só avisos e erros chegam ao log, para a saída da suíte continuar legível.
process.env.LOG_LEVEL = 'warn';
process.env.WEB_ORIGIN = TEST_WEB_ORIGIN;
