import type { Env } from '../types/env';

export function readPort(env: Env, key: string, fallback: number | undefined, problems: string[]): number {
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

export function readRequired(env: Env, key: string, problems: string[]): string {
  const value = env[key];
  if (value === undefined || value.trim() === '') {
    problems.push(`${key} is required`);
    return '';
  }
  return value;
}

export function readBoolean(env: Env, key: string, fallback: boolean, problems: string[]): boolean {
  const raw = env[key];
  if (raw === undefined || raw === '') return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  problems.push(`${key} must be "true" or "false"`);
  return fallback;
}
