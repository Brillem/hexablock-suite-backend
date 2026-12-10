import 'dotenv/config';
import { z } from 'zod';
import { parseCorsOrigin } from './corsOrigin.js';

export { parseCorsOrigin, type CorsOriginConfig } from './corsOrigin.js';

const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  NODE_ENV: z.enum(['development', 'test', 'production']),
  CORS_ORIGIN: z.string().default('*').transform(parseCorsOrigin),
});

export type EnvConfig = z.infer<typeof environmentSchema>;

export const environment: EnvConfig = environmentSchema.parse(process.env);
