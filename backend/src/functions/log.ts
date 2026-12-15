import { jsonLogWriter } from '../infrastructure/http/middleware/requestLogger';

/** One structured log line for process-level events (startup, migrations, shutdown). */
export function log(level: 'info' | 'error', message: string, extra: Record<string, unknown> = {}): void {
  jsonLogWriter({ level, message, ...extra });
}
