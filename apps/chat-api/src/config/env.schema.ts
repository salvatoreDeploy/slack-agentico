import { z } from 'zod';

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Comparada como texto com o cabeçalho Origin do handshake, que nunca tem caminho nem barra no fim.
  WEB_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .refine((value) => URL.canParse(value) && new URL(value).origin === value, 'A origem não tem caminho nem barra no fim.'),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Valida as variáveis de ambiente. Uma variável ausente ou inválida derruba o processo com o
 * nome dela na mensagem (LLD, "Configuração").
 */
export function validateEnv(env: Record<string, unknown>): Env {
  return validate(envSchema, env);
}

function validate<TSchema extends z.ZodType>(schema: TSchema, env: Record<string, unknown>): z.infer<TSchema> {
  const result = schema.safeParse(env);
  if (result.success) {
    return result.data;
  }
  const problems = result.error.issues.map(
    (issue) => `${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Configuração inválida. ${problems.join('; ')}`);
}

let loaded: Env | undefined;

/** As variáveis do processo, validadas uma vez só, no primeiro uso. */
export function loadEnv(): Env {
  loaded ??= validateEnv(process.env);
  return loaded;
}

/**
 * Só o `DATABASE_URL`, validado, para o CLI das migrações: ele não sobe a aplicação, e não precisa
 * das variáveis dela.
 */
export function loadDatabaseUrl(): string {
  return validate(envSchema.pick({ DATABASE_URL: true }), process.env).DATABASE_URL;
}
