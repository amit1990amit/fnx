import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';

export const JSON_BODY_LIMIT = '16kb';

export class UnsupportedMediaTypeError extends Error {
  constructor() {
    super('Request body must be application/json');
    this.name = 'UnsupportedMediaTypeError';
  }
}

function hasBody(req: Request): boolean {
  const length = req.headers['content-length'];
  return req.headers['transfer-encoding'] !== undefined || (length !== undefined && length !== '0');
}

/** Rejects non-JSON bodies with 415 before parsing, then parses JSON with a size limit. */
export function jsonBody(): RequestHandler[] {
  const requireJson = (req: Request, _res: Response, next: NextFunction): void => {
    if (hasBody(req) && !req.is('application/json')) {
      next(new UnsupportedMediaTypeError());
      return;
    }
    next();
  };
  return [requireJson, express.json({ limit: JSON_BODY_LIMIT, strict: true, type: 'application/json' })];
}
