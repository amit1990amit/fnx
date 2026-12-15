import type { Request } from 'express';

/** True when the request announces a body, by length or chunked transfer. */
export function hasBody(req: Request): boolean {
  const length = req.headers['content-length'];
  return req.headers['transfer-encoding'] !== undefined || (length !== undefined && length !== '0');
}
