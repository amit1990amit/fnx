/* Helpers for the axios instance: raw bodies, defensive JSON parsing and timeout signals. */
import type { GenericAbortSignal } from 'axios';
import type { ParsedBody } from '../types/http';

/** Identity transform: keeps the body as raw text so the client alone decides what counts as JSON. */
export function keepRawBody(data: unknown): unknown {
  return data;
}

/** Parses the body only when the server declared JSON; malformed or non-JSON bodies are reported as unparsed. */
export function parseJsonBody(contentType: unknown, raw: unknown): ParsedBody {
  if (!String(contentType ?? '').includes('application/json') || typeof raw !== 'string') return { parsed: false };
  try {
    return { parsed: true, data: JSON.parse(raw) };
  } catch {
    return { parsed: false };
  }
}

/** One signal that aborts on the caller's abort or after timeoutMs, whichever comes first. */
export function withTimeout(callerSignal: GenericAbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return callerSignal ? AbortSignal.any([callerSignal as AbortSignal, timeout]) : timeout;
}

/** True when a signal from withTimeout fired because time ran out, not because the caller aborted. */
export function isTimeoutAbort(signal: GenericAbortSignal | undefined): boolean {
  const reason: unknown = (signal as AbortSignal | undefined)?.reason;
  return typeof reason === 'object' && reason !== null && (reason as { name?: unknown }).name === 'TimeoutError';
}
