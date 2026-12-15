import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { UnsupportedMediaTypeError } from '../../../classes/UnsupportedMediaTypeError';
import { hasBody } from '../../../functions/httpRequest';

export const JSON_BODY_LIMIT = '16kb';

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
