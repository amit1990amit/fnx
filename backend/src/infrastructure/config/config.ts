export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface AppConfig {
  port: number;
  database: DatabaseConfig;
  docsEnabled: boolean;
  seedDemoData: boolean;
}

export class ConfigError extends Error {
  constructor(problems: string[]) {
    super(`Invalid configuration:\n- ${problems.join('\n- ')}`);
    this.name = 'ConfigError';
  }
}

type Env = Record<string, string | undefined>;

function readPort(env: Env, key: string, fallback: number | undefined, problems: string[]): number {
  const raw = env[key];
  if (raw === undefined || raw === '') {
    if (fallback === undefined) {
      problems.push(`${key} is required`);
      return 0;
    }
    return fallback;
  }
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || value < 1 || value > 65535) {
    problems.push(`${key} must be a port number between 1 and 65535`);
  }
  return value;
}

function readRequired(env: Env, key: string, problems: string[]): string {
  const value = env[key];
  if (value === undefined || value.trim() === '') {
    problems.push(`${key} is required`);
    return '';
  }
  return value;
}

function readBoolean(env: Env, key: string, fallback: boolean, problems: string[]): boolean {
  const raw = env[key];
  if (raw === undefined || raw === '') return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  problems.push(`${key} must be "true" or "false"`);
  return fallback;
}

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

/** Log fields for a startup failure: names and codes only, never credentials or connection strings. */
export function describeStartupError(error: unknown): Record<string, unknown> {
  return {
    errorName: error instanceof Error ? error.name : typeof error,
    errorCode: (error as { code?: unknown } | null)?.code ?? null,
    detail: error instanceof ConfigError ? error.message : undefined,
  };
}
