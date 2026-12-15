/* Checks the runtime configuration from public/environment/env.js. */
import type { RuntimeEnv } from '../interfaces/RuntimeEnv';

const REQUIRED_KEYS: readonly (keyof RuntimeEnv)[] = ['TICKETS_PATH', 'TICKETS_SEARCH_PATH', 'TICKETS_STATUS_PATH'];

/** Fails at startup with the missing keys named, instead of sending requests to a wrong URL later. */
export function parseRuntimeEnv(raw: unknown): RuntimeEnv {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Runtime configuration is missing: environment/env.js did not set window.__ENV__');
  }
  const values = raw as Partial<Record<keyof RuntimeEnv, unknown>>;
  const invalid = REQUIRED_KEYS.filter((key) => typeof values[key] !== 'string' || (values[key] as string).trim() === '');
  if (invalid.length > 0) throw new Error(`Runtime configuration is invalid: ${invalid.join(', ')}`);
  return Object.freeze({
    TICKETS_PATH: values.TICKETS_PATH as string,
    TICKETS_SEARCH_PATH: values.TICKETS_SEARCH_PATH as string,
    TICKETS_STATUS_PATH: values.TICKETS_STATUS_PATH as string,
  });
}
