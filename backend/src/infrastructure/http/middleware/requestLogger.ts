import type { NextFunction, Request, Response } from 'express';
import { getRequestId } from './requestId';

export type LogWriter = (entry: Record<string, unknown>) => void;

export const jsonLogWriter: LogWriter = (entry) => {
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), ...entry })}\n`);
};

/** One line per request: id, method, matched route pattern, status and duration. No bodies or query text. */
export function requestLogger(write: LogWriter) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const route = (req.route as { path?: unknown } | undefined)?.path;
      write({
        level: 'info',
        requestId: getRequestId(res),
        method: req.method,
        route: typeof route === 'string' ? route : 'unmatched',
        status: res.statusCode,
        durationMs: Number((process.hrtime.bigint() - started) / 1_000_000n),
      });
    });
    next();
  };
}
