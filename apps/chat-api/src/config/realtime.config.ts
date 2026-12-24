import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

export const realtimeConfig = registerAs('realtime', () => ({
  webOrigin: loadEnv().WEB_ORIGIN,
}));
