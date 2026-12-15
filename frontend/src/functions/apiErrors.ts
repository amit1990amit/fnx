/* Classification of request failures into ApiError with safe Hebrew text. */
import { ApiError } from '../classes/ApiError';
import { ApiErrorKind } from '../enums/ApiErrorKind';
import type { FieldErrors } from '../types/http';
import { TEXTS } from '../lang/heb';

const MAX_SERVER_TEXT = 300;

function isSafeText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= MAX_SERVER_TEXT && !/[<>]/.test(value);
}

function safeFieldErrors(raw: unknown): FieldErrors {
  const fieldErrors: FieldErrors = {};
  if (typeof raw === 'object' && raw !== null) {
    for (const [field, text] of Object.entries(raw)) {
      if (isSafeText(text)) fieldErrors[field] = text;
    }
  }
  return fieldErrors;
}

/** Accepts only the documented {code, message, fieldErrors?} shape; anything else gets a Hebrew fallback. */
export function toHttpError(status: number, data: unknown): ApiError {
  if (typeof data === 'object' && data !== null) {
    const body = data as { code?: unknown; message?: unknown; fieldErrors?: unknown };
    if (typeof body.code === 'string' && isSafeText(body.message)) {
      return new ApiError(ApiErrorKind.Http, body.message, status, body.code, safeFieldErrors(body.fieldErrors));
    }
  }
  return new ApiError(ApiErrorKind.Http, TEXTS.httpErrors.http, status);
}

export function invalidResponse(status: number): ApiError {
  return new ApiError(ApiErrorKind.InvalidResponse, TEXTS.httpErrors.invalidResponse, status);
}

/** The error a superseded request rejects with, so TanStack Query recognizes it as a cancellation. */
export function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError');
}

/** True when a write may or may not have reached the server, because no response arrived. */
export function isUncertainFailure(error: unknown): boolean {
  return error instanceof ApiError && (error.kind === ApiErrorKind.Network || error.kind === ApiErrorKind.Timeout);
}

/** Safe Hebrew text for any thrown value. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
