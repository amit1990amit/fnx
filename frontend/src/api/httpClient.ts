/** The single fetch wrapper: sends JSON, enforces a timeout and turns every failure into an ApiError with safe Hebrew text. */
import { ApiErrorKind } from '../enums/ApiErrorKind';
import type { RequestOptions } from '../interfaces/RequestOptions';
import { ApiError } from '../classes/ApiError';
import { invalidResponse, isAbortError, toHttpError } from '../functions/apiErrors';
import { TEXTS } from '../lang/heb';

export const FALLBACK_MESSAGES = TEXTS.httpErrors;

const DEFAULT_TIMEOUT_MS = 15_000;

const ACCEPT_JSON = { Accept: 'application/json' } as const;
const SEND_JSON = { ...ACCEPT_JSON, 'Content-Type': 'application/json' } as const;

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
        method: options.method,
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
