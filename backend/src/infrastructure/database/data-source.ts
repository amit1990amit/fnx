import 'reflect-metadata';
import { DataSource } from 'typeorm';
import type { DatabaseConfig } from '../config/config';
import { TicketEntity } from '../../entities/TicketEntity';
import { CreateTickets1765584000000 } from './migrations/1765584000000-CreateTickets';

/** Builds the single MySQL DataSource for this process. Schema changes happen only through migrations. */
export function createDataSource(config: DatabaseConfig): DataSource {
  return new DataSource({
    type: 'mysql',
    host: config.host,
    port: config.port,
    username: config.username,
    password: config.password,
    database: config.database,
    charset: 'utf8mb4_0900_ai_ci',
    timezone: 'Z',
    entities: [TicketEntity],
    migrations: [CreateTickets1765584000000],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    dropSchema: false,
    migrationsRun: false,
    // TypeORM's error logger prints query parameters (user input). Failures are logged once, sanitized, by the HTTP error handler.
    logging: false,
    connectTimeout: 10_000,
    // TLS with MySQL's auto-generated self-signed certificate. It encrypts traffic on the Compose network and lets
    // caching_sha2_password authenticate a user whose credentials are not yet cached, without RSA key retrieval.
    // The certificate is not verified (local demo, private network); a remote database would need a trusted CA.
    ssl: { rejectUnauthorized: false },
    extra: { connectionLimit: 10 },
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Bounded wait for the database: fails clearly after the last attempt instead of hanging. */
export async function initializeDataSource(
  dataSource: DataSource,
  options: { attempts: number; delayMs: number; log?: (message: string) => void },
): Promise<void> {
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    try {
      await dataSource.initialize();
      return;
    } catch (error) {
      if (attempt === options.attempts) {
        throw error;
      }
      const code = (error as { code?: string }).code ?? 'unknown';
      options.log?.(`Database not ready (attempt ${attempt}/${options.attempts}, ${code}); retrying`);
      await sleep(options.delayMs);
    }
  }
}
