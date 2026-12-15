/** Server field errors keyed by public field name; values are already sanitized Hebrew text. */
export type FieldErrors = Partial<Record<string, string>>;

/** Result of defensive body parsing: data is present only when the body was valid declared JSON. */
export type ParsedBody = { parsed: true; data: unknown } | { parsed: false };
