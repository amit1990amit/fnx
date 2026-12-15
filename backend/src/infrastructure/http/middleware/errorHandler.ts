import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { ValidateError } from '@tsoa/runtime';
import { TicketNotFoundError } from '../../../errors/TicketNotFoundError';
import { TicketValidationError } from '../../../errors/TicketValidationError';
import { ERROR_MESSAGES } from '../../../errors/ErrorMessages';
import type { ApiErrorCode, ApiErrorDto, ApiFieldErrorsDto } from '../../../dto/ApiErrorDto';
import { UnsupportedMediaTypeError } from './jsonBody';
import { getRequestId } from './requestId';
import type { LogWriter } from './requestLogger';

const FIELD_MESSAGES: Record<keyof ApiFieldErrorsDto, string> = {
  // Generated validation only fails a title that is missing or not a string.
  title: ERROR_MESSAGES.fields.titleRequired,
  description: ERROR_MESSAGES.fields.descriptionType,
  status: ERROR_MESSAGES.fields.status,
  search: ERROR_MESSAGES.fields.search,
  page: ERROR_MESSAGES.fields.page,
  id: ERROR_MESSAGES.fields.id,
};

function isKnownField(name: string): name is keyof ApiFieldErrorsDto {
  return Object.prototype.hasOwnProperty.call(FIELD_MESSAGES, name);
}

/**
 * Turns tsoa paths such as "body.title" or "query.page" into public field names and replaces
 * generated English text with fixed Hebrew messages. Unknown paths and excess-property errors are
 * dropped, so a rejected extra field never looks like a problem with a real input.
 */
export function normalizeTsoaFields(fields: Record<string, { message?: unknown } | undefined>): ApiFieldErrorsDto {
  const result: ApiFieldErrorsDto = {};
  for (const [path, detail] of Object.entries(fields)) {
    if (typeof detail?.message === 'string' && detail.message.includes('excess property')) continue;
    const segments = path.split('.');
    if (segments.length > 2) continue;
    const name = segments[segments.length - 1] ?? '';
    if (isKnownField(name)) {
      result[name] = FIELD_MESSAGES[name];
    }
  }
  return result;
}

function send(res: Response, status: number, code: ApiErrorCode, message: string, fieldErrors?: ApiFieldErrorsDto): void {
  const body: ApiErrorDto = { code, message };
  if (fieldErrors && Object.keys(fieldErrors).length > 0) {
    body.fieldErrors = fieldErrors;
  }
  res.status(status).json(body);
}

function bodyParserType(error: unknown): string | undefined {
  const type = (error as { type?: unknown } | null)?.type;
  return typeof type === 'string' ? type : undefined;
}

/** The single place that translates failures into HTTP responses. Unexpected errors are logged once. */
export function errorHandler(write: LogWriter): ErrorRequestHandler {
  return (error: unknown, req: Request, res: Response, next: NextFunction): void => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof ValidateError) {
      send(res, 400, 'VALIDATION_ERROR', ERROR_MESSAGES.http.validation, normalizeTsoaFields(error.fields));
      return;
    }
    if (error instanceof TicketValidationError) {
      send(res, 400, 'VALIDATION_ERROR', ERROR_MESSAGES.http.validation, error.fieldErrors);
      return;
    }
    if (error instanceof TicketNotFoundError) {
      send(res, 404, 'TICKET_NOT_FOUND', ERROR_MESSAGES.http.ticketNotFound);
      return;
    }
    if (error instanceof UnsupportedMediaTypeError) {
      send(res, 415, 'UNSUPPORTED_MEDIA_TYPE', ERROR_MESSAGES.http.unsupportedMediaType);
      return;
    }
    switch (bodyParserType(error)) {
      case 'entity.parse.failed':
        send(res, 400, 'INVALID_JSON', ERROR_MESSAGES.http.invalidJson);
        return;
      case 'entity.too.large':
        send(res, 413, 'PAYLOAD_TOO_LARGE', ERROR_MESSAGES.http.payloadTooLarge);
        return;
      case 'charset.unsupported':
      case 'encoding.unsupported':
        send(res, 415, 'UNSUPPORTED_MEDIA_TYPE', ERROR_MESSAGES.http.unsupportedMediaType);
        return;
      case 'request.aborted':
      case 'request.size.invalid':
        send(res, 400, 'INVALID_JSON', ERROR_MESSAGES.http.invalidJson);
        return;
      default:
        break;
    }

    write({
      level: 'error',
      requestId: getRequestId(res),
      method: req.method,
      route: typeof (req.route as { path?: unknown } | undefined)?.path === 'string' ? (req.route as { path: string }).path : 'unmatched',
      errorName: error instanceof Error ? error.name : typeof error,
      errorCode: (error as { code?: unknown } | null)?.code ?? null,
    });
    send(res, 500, 'INTERNAL_ERROR', ERROR_MESSAGES.http.internal);
  };
}

export function notFoundHandler(_req: Request, res: Response): void {
  send(res, 404, 'NOT_FOUND', ERROR_MESSAGES.http.notFound);
}
