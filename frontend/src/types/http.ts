export type HttpMethod = 'GET' | 'POST' | 'PATCH';

/** Server field errors keyed by public field name; values are already sanitized Hebrew text. */
export type FieldErrors = Partial<Record<string, string>>;
