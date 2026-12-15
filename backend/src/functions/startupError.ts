import { ConfigError } from '../classes/ConfigError';

/** Log fields for a startup failure: names and codes only, never credentials or connection strings. */
export function describeStartupError(error: unknown): Record<string, unknown> {
  return {
    errorName: error instanceof Error ? error.name : typeof error,
    errorCode: (error as { code?: unknown } | null)?.code ?? null,
    detail: error instanceof ConfigError ? error.message : undefined,
  };
}
