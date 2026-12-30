import { fileURLToPath } from 'node:url';

export interface Config {
  port: number;
  dataFile: string;
  sessionDays: number;
}

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => ({
  port: Number(env.PORT ?? 4000),
  dataFile: env.DATA_FILE ?? fileURLToPath(new URL('../../data/finora.json', import.meta.url)),
  sessionDays: Number(env.SESSION_DAYS ?? 30),
});
