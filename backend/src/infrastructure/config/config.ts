import type { AppConfig } from '../../interfaces/AppConfig';
import type { Env } from '../../types/env';
import { ConfigError } from '../../classes/ConfigError';
import { readBoolean, readPort, readRequired } from '../../functions/env';

/** Reads and validates all settings once at startup. Values are never logged. */
export function loadConfig(env: Env = process.env): AppConfig {
  const problems: string[] = [];
  const config: AppConfig = {
    port: readPort(env, 'PORT', 3000, problems),
    database: {
      host: readRequired(env, 'DB_HOST', problems),
      port: readPort(env, 'DB_PORT', 3306, problems),
      database: readRequired(env, 'DB_NAME', problems),
      username: readRequired(env, 'DB_USER', problems),
      password: readRequired(env, 'DB_PASSWORD', problems),
    },
    docsEnabled: readBoolean(env, 'API_DOCS_ENABLED', false, problems),
    seedDemoData: readBoolean(env, 'SEED_DEMO_DATA', false, problems),
  };
  if (problems.length > 0) {
    throw new ConfigError(problems);
  }
  return config;
}
