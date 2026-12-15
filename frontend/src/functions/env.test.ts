import { describe, expect, it } from 'vitest';
import { parseRuntimeEnv } from './env';

const valid = { TICKETS_PATH: '/api/tickets', TICKETS_SEARCH_PATH: '/api/tickets/search', TICKETS_STATUS_PATH: '/api/tickets/status' };

describe('parseRuntimeEnv', () => {
  it('returns the configured values', () => {
    expect(parseRuntimeEnv(valid)).toEqual(valid);
  });

  it('fails clearly when env.js was not loaded', () => {
    expect(() => parseRuntimeEnv(undefined)).toThrow('window.__ENV__');
  });

  it('names every missing or blank key', () => {
    expect(() => parseRuntimeEnv({ ...valid, TICKETS_PATH: ' ', TICKETS_STATUS_PATH: 5 })).toThrow('TICKETS_PATH, TICKETS_STATUS_PATH');
  });
});
