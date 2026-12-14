import path from 'node:path';
import express, { type Router } from 'express';
import openApiSpec from '../../generated/openapi.json';

const swaggerUiDir = path.dirname(require.resolve('swagger-ui-dist/package.json'));

const DOCS_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Service Tickets API</title>
    <link rel="stylesheet" href="./swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="./swagger-ui-bundle.js"></script>
    <script src="./docs-init.js"></script>
  </body>
</html>`;

const DOCS_INIT_JS = `window.ui = SwaggerUIBundle({
  url: '/api/openapi.json',
  dom_id: '#swagger-ui',
  presets: [SwaggerUIBundle.presets.apis],
  layout: 'BaseLayout',
  tryItOutEnabled: true
});`;

/** Serves the generated spec and a local Swagger UI (no CDN). Mounted only when docs are enabled. */
export function createDocsRouter(): Router {
  // Strict routing keeps "/api/docs" and "/api/docs/" distinct, so the redirect cannot loop.
  const router = express.Router({ strict: true });
  router.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  router.get('/api/docs', (_req, res) => {
    res.redirect(301, '/api/docs/');
  });
  router.get('/api/docs/', (_req, res) => {
    res.type('html').send(DOCS_HTML);
  });
  router.get('/api/docs/docs-init.js', (_req, res) => {
    res.type('application/javascript').send(DOCS_INIT_JS);
  });
  router.get(['/api/docs/swagger-ui.css', '/api/docs/swagger-ui-bundle.js'], (req, res, next) => {
    const file = path.basename(req.path);
    res.sendFile(path.join(swaggerUiDir, file), (error) => {
      if (error) next(error);
    });
  });
  return router;
}
