import 'reflect-metadata';
import { describeStartupError, loadConfig } from './infrastructure/config/config';
import { createDataSource, initializeDataSource } from './infrastructure/database/data-source';
import { seedDemoData } from './infrastructure/database/seed/seedDemoData';
import { jsonLogWriter } from './infrastructure/http/middleware/requestLogger';

const log = (level: 'info' | 'error', message: string, extra: Record<string, unknown> = {}) =>
  jsonLogWriter({ level, message, ...extra });

/**
 * One-shot database preparation, run before the API starts (the "migrate" Compose service).
 * It connects as the schema owner, which may run DDL; the API itself connects as a
 * runtime user that can only read, insert and change a ticket's status.
 */
async function migrate(): Promise<void> {
  const config = loadConfig();
  const dataSource = createDataSource(config.database);
  await initializeDataSource(dataSource, {
    attempts: 30,
    delayMs: 2000,
    log: (message) => log('info', message),
  });
  try {
    const migrations = await dataSource.runMigrations({ transaction: 'each' });
    log('info', 'Migrations complete', { applied: migrations.map((migration) => migration.name) });

    if (config.seedDemoData) {
      const seeded = await seedDemoData(dataSource);
      log('info', seeded ? 'Demo data seeded' : 'Demo data already present; seed skipped');
    }
  } finally {
    await dataSource.destroy();
  }
}

migrate()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    log('error', 'Database preparation failed', describeStartupError(error));
    process.exit(1);
  });
