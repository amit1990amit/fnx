/** GET is never used: every request sends its parameters in a JSON body. */
export type HttpMethod = 'POST' | 'PATCH';

/** Server field errors keyed by public field name; values are already sanitized Hebrew text. */
export type FieldErrors = Partial<Record<string, string>>;
