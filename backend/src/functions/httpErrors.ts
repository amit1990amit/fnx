import type { Response } from 'express';
import type { ApiErrorCode, ApiErrorDto, ApiFieldErrorsDto } from '../dto/ApiErrorDto';

/** Sends the public error body {code, message, fieldErrors?}; empty field errors are omitted. */
export function sendError(res: Response, status: number, code: ApiErrorCode, message: string, fieldErrors?: ApiFieldErrorsDto): void {
  const body: ApiErrorDto = { code, message };
  if (fieldErrors && Object.keys(fieldErrors).length > 0) {
    body.fieldErrors = fieldErrors;
  }
  res.status(status).json(body);
}

/** The body-parser failure type, such as "entity.parse.failed", when the error carries one. */
export function bodyParserType(error: unknown): string | undefined {
  const type = (error as { type?: unknown } | null)?.type;
  return typeof type === 'string' ? type : undefined;
}
