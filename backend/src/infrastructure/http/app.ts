import express, { type Express } from 'express';
import { RegisterRoutes } from '../../generated/routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { jsonBody } from './middleware/jsonBody';
import { requestId } from './middleware/requestId';
import { jsonLogWriter, requestLogger, type LogWriter } from './middleware/requestLogger';
import { securityHeaders } from './middleware/securityHeaders';
import { createDocsRouter } from './swaggerDocs';

export interface AppOptions {
  docsEnabled: boolean;
  log?: LogWriter;
}

/**
 * Builds the Express app without binding a port, so tests can drive it with Supertest.
 * The IoC container must be configured before requests arrive.
 */
export function createApp(options: AppOptions): Express {
  const log = options.log ?? jsonLogWriter;
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.set('etag', false);

  app.use(requestId);
  app.use(requestLogger(log));
  app.use(securityHeaders);
  app.use('/api', ...jsonBody());

  // Generated routes already contain the /api base path, so the router is mounted at the root.
  const apiRouter = express.Router();
  RegisterRoutes(apiRouter);
  app.use(apiRouter);

  if (options.docsEnabled) {
    app.use(createDocsRouter());
  }

  app.use(notFoundHandler);
  // Express calls error middleware last by design; every route and parser error ends here.
  app.use(errorHandler(log));
  return app;
}
