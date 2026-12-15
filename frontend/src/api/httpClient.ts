/*
 * The single fetch wrapper (see AGENTS.md). Sends JSON, enforces a timeout, and turns every failure
 * into an ApiError whose message is safe Hebrew text. errorMessage and isUncertainFailure live here
 * because they rely on that guarantee.
 */
import { ApiErrorKind } from '../enums/ApiErrorKind';
import type { RequestOptions } from '../interfaces/RequestOptions';
import type { FieldErrors } from '../types/http';

const MAX_SERVER_TEXT = 300;

/** A classified request failure. `message` is always safe Hebrew text, never raw server output. */
export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status: number | null = null,
    public readonly code: string | null = null,
    public readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const FALLBACK_MESSAGES = {
  network: 'לא ניתן להתחבר לשרת. בדקו את החיבור ונסו שוב',
  timeout: 'השרת לא הגיב בזמן. נסו שוב',
  invalidResponse: 'התקבלה תשובה לא צפויה מהשרת',
  http: 'אירעה שגיאה בשרת. נסו שוב מאוחר יותר',
} as const;

const DEFAULT_TIMEOUT_MS = 15_000;

const ACCEPT_JSON = { Accept: 'application/json' } as const;
const SEND_JSON = { ...ACCEPT_JSON, 'Content-Type': 'application/json' } as const;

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
function toHttpError(status: number, data: unknown): ApiError {
  if (typeof data === 'object' && data !== null) {
    const body = data as { code?: unknown; message?: unknown; fieldErrors?: unknown };
    if (typeof body.code === 'string' && isSafeText(body.message)) {
      return new ApiError(ApiErrorKind.Http, body.message, status, body.code, safeFieldErrors(body.fieldErrors));
    }
  }
  return new ApiError(ApiErrorKind.Http, FALLBACK_MESSAGES.http, status);
}

function invalidResponse(status: number): ApiError {
  return new ApiError(ApiErrorKind.InvalidResponse, FALLBACK_MESSAGES.invalidResponse, status);
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** True when a write may or may not have reached the server, because no response arrived. */
export function isUncertainFailure(error: unknown): boolean {
  return error instanceof ApiError && (error.kind === ApiErrorKind.Network || error.kind === ApiErrorKind.Timeout);
}

/**
 * The single fetch wrapper. Caller aborts (superseded requests) propagate as AbortError so
 * TanStack Query can ignore them; every other failure becomes an ApiError.
 */
export async function requestJson<T>(path: string, options: RequestOptions<T>): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  options.signal?.addEventListener('abort', forwardAbort);
  const hasBody = options.body !== undefined;

  try {
    let response: Response;
    try {
      response = await fetch(path, {
        method: options.method ?? 'GET',
        headers: hasBody ? SEND_JSON : ACCEPT_JSON,
        body: hasBody ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut) throw new ApiError(ApiErrorKind.Timeout, FALLBACK_MESSAGES.timeout);
      if (options.signal?.aborted || isAbortError(error)) throw error;
      throw new ApiError(ApiErrorKind.Network, FALLBACK_MESSAGES.network);
    }

    let data: unknown = undefined;
    let parsed = false;
    const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
    if (isJson) {
      try {
        data = await response.json();
        parsed = true;
      } catch (error) {
        if (timedOut) throw new ApiError(ApiErrorKind.Timeout, FALLBACK_MESSAGES.timeout);
        if (options.signal?.aborted) throw error;
      }
    }

    if (!response.ok) throw toHttpError(response.status, parsed ? data : null);
    if (!parsed) throw invalidResponse(response.status);
    try {
      return options.parse(data);
    } catch {
      throw invalidResponse(response.status);
    }
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', forwardAbort);
  }
}

/** Safe Hebrew text for any thrown value. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
