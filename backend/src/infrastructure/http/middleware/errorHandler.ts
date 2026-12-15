import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { ValidateError } from '@tsoa/runtime';
import { TicketNotFoundError } from '../../../errors/TicketNotFoundError';
import { TicketValidationError } from '../../../errors/TicketValidationError';
import { ERROR_MESSAGES } from '../../../errors/ErrorMessages';
import { UnsupportedMediaTypeError } from '../../../classes/UnsupportedMediaTypeError';
import { bodyParserType, sendError } from '../../../functions/httpErrors';
import { normalizeTsoaFields } from '../../../functions/tsoaFields';
import { getRequestId } from './requestId';
import type { LogWriter } from '../../../types/logging';

/** The single place that translates failures into HTTP responses. Unexpected errors are logged once. */
export function errorHandler(write: LogWriter): ErrorRequestHandler {
  return (error: unknown, req: Request, res: Response, next: NextFunction): void => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof ValidateError) {
      sendError(res, 400, 'VALIDATION_ERROR', ERROR_MESSAGES.http.validation, normalizeTsoaFields(error.fields));
      return;
    }
    if (error instanceof TicketValidationError) {
      sendError(res, 400, 'VALIDATION_ERROR', ERROR_MESSAGES.http.validation, error.fieldErrors);
      return;
    }
    if (error instanceof TicketNotFoundError) {
      sendError(res, 404, 'TICKET_NOT_FOUND', ERROR_MESSAGES.http.ticketNotFound);
      return;
    }
    if (error instanceof UnsupportedMediaTypeError) {
      sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', ERROR_MESSAGES.http.unsupportedMediaType);
      return;
    }
    switch (bodyParserType(error)) {
      case 'entity.parse.failed':
        sendError(res, 400, 'INVALID_JSON', ERROR_MESSAGES.http.invalidJson);
        return;
      case 'entity.too.large':
        sendError(res, 413, 'PAYLOAD_TOO_LARGE', ERROR_MESSAGES.http.payloadTooLarge);
        return;
      case 'charset.unsupported':
      case 'encoding.unsupported':
        sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', ERROR_MESSAGES.http.unsupportedMediaType);
        return;
      case 'request.aborted':
      case 'request.size.invalid':
        sendError(res, 400, 'INVALID_JSON', ERROR_MESSAGES.http.invalidJson);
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
    sendError(res, 500, 'INTERNAL_ERROR', ERROR_MESSAGES.http.internal);
  };
}

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', ERROR_MESSAGES.http.notFound);
}
