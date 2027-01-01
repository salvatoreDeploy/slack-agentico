import { validateEnv } from './env.schema.js';

const REQUIRED = {
  DATABASE_URL: 'postgres://chat:chat@postgres:5432/chat',
  WEB_ORIGIN: 'http://localhost:3000',
  REDIS_URL: 'redis://redis:6379/0',
};

describe('validateEnv', () => {
  it('falha com o nome da variável quando falta uma obrigatória', () => {
    const env = { PORT: '3000' };

    expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
  });

  it('falha com o nome da variável quando falta o WEB_ORIGIN', () => {
    const env = { DATABASE_URL: REQUIRED.DATABASE_URL };

    expect(() => validateEnv(env)).toThrow(/WEB_ORIGIN/);
  });

  it('aplica os padrões de PORT e LOG_LEVEL', () => {
    const config = validateEnv({ ...REQUIRED });

    expect(config).toEqual({
      DATABASE_URL: 'postgres://chat:chat@postgres:5432/chat',
      WEB_ORIGIN: 'http://localhost:3000',
      REDIS_URL: 'redis://redis:6379/0',
      PORT: 3000,
      LOG_LEVEL: 'info',
    });
  });

  it('falha com o nome da variável quando falta a REDIS_URL', () => {
    const env = { DATABASE_URL: REQUIRED.DATABASE_URL, WEB_ORIGIN: REQUIRED.WEB_ORIGIN };

    expect(() => validateEnv(env)).toThrow(/REDIS_URL/);
  });

  it('falha com o nome da variável quando o valor é inválido', () => {
    const env = { ...REQUIRED, LOG_LEVEL: 'alto' };

    expect(() => validateEnv(env)).toThrow(/LOG_LEVEL/);
  });

  it('falha com o nome da variável quando o WEB_ORIGIN não é uma URL', () => {
    const env = { ...REQUIRED, WEB_ORIGIN: 'localhost' };

    expect(() => validateEnv(env)).toThrow(/WEB_ORIGIN/);
  });

  it('falha com o nome da variável quando o WEB_ORIGIN tem caminho ou barra no fim', () => {
    const env = { ...REQUIRED, WEB_ORIGIN: 'http://localhost:3000/' };

    expect(() => validateEnv(env)).toThrow(/WEB_ORIGIN/);
  });
});
