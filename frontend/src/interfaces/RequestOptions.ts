import type { HttpMethod } from '../types/http';

export interface RequestOptions<T> {
  method?: HttpMethod;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Runtime check of the success body; throw to reject an unexpected shape. */
  parse: (data: unknown) => T;
}
