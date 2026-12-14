import type { DataSource } from 'typeorm';
import { loadConfig } from '../../src/infrastructure/config/config';
import { createDataSource, initializeDataSource } from '../../src/infrastructure/database/data-source';

const DEMO_DATABASE_NAME = 'service_tickets';

/** Refuses to touch anything except a database whose name ends in "_test". */
export function assertDisposableDatabase(name: string): void {
  if (!name.endsWith('_test') || name === DEMO_DATABASE_NAME) {
    throw new Error(`Refusing to run destructive test cleanup on database "${name}". Use a *_test database.`);
  }
}

/** Connects to the disposable test database and rebuilds its schema with the real migrations. */
export async function openTestDatabase(): Promise<DataSource> {
  const config = loadConfig({ ...process.env, PORT: '3000' });
  assertDisposableDatabase(config.database.database);
  const dataSource = createDataSource(config.database);
  await initializeDataSource(dataSource, { attempts: 20, delayMs: 1500 });
  await dataSource.query('DROP TABLE IF EXISTS `tickets`, `seed_markers`, `typeorm_migrations`');
  await dataSource.runMigrations({ transaction: 'each' });
  return dataSource;
}

export async function resetTables(dataSource: DataSource): Promise<void> {
  assertDisposableDatabase(dataSource.options.database as string);
  await dataSource.query('TRUNCATE TABLE `tickets`');
  await dataSource.query('TRUNCATE TABLE `seed_markers`');
}

export async function countTickets(dataSource: DataSource): Promise<number> {
  const rows = (await dataSource.query('SELECT COUNT(*) AS total FROM `tickets`')) as Array<{ total: string | number }>;
  return Number(rows[0]?.total ?? 0);
}
