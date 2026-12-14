import 'reflect-metadata';
import type { Server } from 'node:http';
import { describeStartupError, loadConfig } from './infrastructure/config/config';
import { createDataSource, initializeDataSource } from './infrastructure/database/data-source';
import { configureContainer, createDependencies } from './infrastructure/di/ioc';
import { createApp } from './infrastructure/http/app';
import { jsonLogWriter } from './infrastructure/http/middleware/requestLogger';

const log = (level: 'info' | 'error', message: string, extra: Record<string, unknown> = {}) =>
  jsonLogWriter({ level, message, ...extra });

/**
 * Starts the API with the runtime database user. Migrations and the demo seed run earlier,
 * in the separate migrate step (src/migrate.ts), under the schema owner.
 */
async function main(): Promise<void> {
  const config = loadConfig();
  const dataSource = createDataSource(config.database);

  await initializeDataSource(dataSource, {
    attempts: 30,
    delayMs: 2000,
    log: (message) => log('info', message),
  });

  configureContainer(createDependencies(dataSource));
  const app = createApp({ docsEnabled: config.docsEnabled });
  const server: Server = app.listen(config.port, () => {
    log('info', 'API listening', { port: config.port, docs: config.docsEnabled });
  });

  let stopping = false;
  const shutdown = (signal: string) => {
    if (stopping) return;
    stopping = true;
    log('info', 'Shutting down', { signal });
    const forceExit = setTimeout(() => process.exit(1), 10_000);
    forceExit.unref();
    server.close(() => {
      dataSource
        .destroy()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error: unknown) => {
  // Startup failures are reported clearly but without credentials or connection strings.
  log('error', 'Startup failed', describeStartupError(error));
  process.exit(1);
});
