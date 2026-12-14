export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'invalid-response';

export type FieldErrors = Partial<Record<string, string>>;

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

export const DEFAULT_TIMEOUT_MS = 15_000;

function isSafeText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= MAX_SERVER_TEXT && !/[<>]/.test(value);
}

/** Accepts only the documented {code, message, fieldErrors?} shape; anything else gets a Hebrew fallback. */
function toHttpError(status: number, data: unknown): ApiError {
  if (typeof data === 'object' && data !== null) {
    const body = data as { code?: unknown; message?: unknown; fieldErrors?: unknown };
    if (typeof body.code === 'string' && isSafeText(body.message)) {
      const fieldErrors: FieldErrors = {};
      if (typeof body.fieldErrors === 'object' && body.fieldErrors !== null) {
        for (const [field, text] of Object.entries(body.fieldErrors)) {
          if (isSafeText(text)) fieldErrors[field] = text;
        }
      }
      return new ApiError('http', body.message, status, body.code, fieldErrors);
    }
  }
  return new ApiError('http', FALLBACK_MESSAGES.http, status);
}

export interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Runtime check of the success body; throw to reject an unexpected shape. */
  parse: (data: unknown) => T;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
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

  try {
    let response: Response;
    try {
      response = await fetch(path, {
        method: options.method ?? 'GET',
        headers: options.body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut) throw new ApiError('timeout', FALLBACK_MESSAGES.timeout);
      if (options.signal?.aborted || isAbortError(error)) throw error;
      throw new ApiError('network', FALLBACK_MESSAGES.network);
    }

    let data: unknown = undefined;
    let parsed = false;
    const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
    if (isJson) {
      try {
        data = await response.json();
        parsed = true;
      } catch (error) {
        if (timedOut) throw new ApiError('timeout', FALLBACK_MESSAGES.timeout);
        if (options.signal?.aborted) throw error;
      }
    }

    if (!response.ok) throw toHttpError(response.status, parsed ? data : null);
    if (!parsed) throw new ApiError('invalid-response', FALLBACK_MESSAGES.invalidResponse, response.status);
    try {
      return options.parse(data);
    } catch {
      throw new ApiError('invalid-response', FALLBACK_MESSAGES.invalidResponse, response.status);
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
