import type { ApiErrorKind } from '../enums/ApiErrorKind';
import type { FieldErrors } from '../types/http';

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
