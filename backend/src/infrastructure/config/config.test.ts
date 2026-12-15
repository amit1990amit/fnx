import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';
import { ConfigError } from '../../classes/ConfigError';
import { describeStartupError } from '../../functions/startupError';

const VALID_ENV = {
  DB_HOST: 'mysql',
  DB_NAME: 'service_tickets',
  DB_USER: 'tickets_runtime',
  DB_PASSWORD: 'secret-password',
};

function configError(env: Record<string, string | undefined>): ConfigError {
  try {
    loadConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error('Expected loadConfig to throw a ConfigError');
}

describe('loadConfig', () => {
  it('applies defaults for optional settings', () => {
    expect(loadConfig(VALID_ENV)).toEqual({
      port: 3000,
      database: { host: 'mysql', port: 3306, database: 'service_tickets', username: 'tickets_runtime', password: 'secret-password' },
      docsEnabled: false,
      seedDemoData: false,
    });
  });

  it('reads explicit ports and booleans', () => {
    const config = loadConfig({ ...VALID_ENV, PORT: '8081', DB_PORT: '3307', API_DOCS_ENABLED: 'true', SEED_DEMO_DATA: 'false' });
    expect(config.port).toBe(8081);
    expect(config.database.port).toBe(3307);
    expect(config.docsEnabled).toBe(true);
    expect(config.seedDemoData).toBe(false);
  });

  it('treats empty optional values as unset', () => {
    const config = loadConfig({ ...VALID_ENV, PORT: '', API_DOCS_ENABLED: '' });
    expect(config.port).toBe(3000);
    expect(config.docsEnabled).toBe(false);
  });

  it('reports every missing or blank required variable at once', () => {
    const error = configError({ DB_HOST: '   ' });
    for (const key of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
      expect(error.message).toContain(`${key} is required`);
    }
  });

  it.each(['0', '65536', '-1', '80.5', '1e3', 'abc', ' 80'])('rejects port %j', (port) => {
    expect(configError({ ...VALID_ENV, PORT: port }).message).toContain('PORT must be a port number between 1 and 65535');
  });

  it.each(['1', '65535'])('accepts boundary port %s', (port) => {
    expect(loadConfig({ ...VALID_ENV, DB_PORT: port }).database.port).toBe(Number(port));
  });

  it.each(['yes', '1', 'TRUE', 'False'])('rejects boolean %j', (value) => {
    expect(configError({ ...VALID_ENV, API_DOCS_ENABLED: value }).message).toContain('API_DOCS_ENABLED must be "true" or "false"');
  });

  it('never puts the password in the error message', () => {
    const error = configError({ ...VALID_ENV, DB_NAME: '', PORT: 'bad' });
    expect(error.message).not.toContain(VALID_ENV.DB_PASSWORD);
  });
});

describe('describeStartupError', () => {
  it('logs only the name and code of a driver error', () => {
    const error = Object.assign(new Error('Access denied for user tickets_runtime using password secret-password'), {
      code: 'ER_ACCESS_DENIED_ERROR',
    });
    const fields = describeStartupError(error);
    expect(fields).toEqual({ errorName: 'Error', errorCode: 'ER_ACCESS_DENIED_ERROR', detail: undefined });
    expect(JSON.stringify(fields)).not.toContain('secret-password');
  });

  it('includes the problem list for configuration errors', () => {
    const fields = describeStartupError(configError({}));
    expect(fields['errorName']).toBe('ConfigError');
    expect(fields['detail']).toContain('DB_HOST is required');
  });
});
