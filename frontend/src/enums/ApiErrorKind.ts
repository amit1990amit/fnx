/** How a request failed, as classified by the fetch wrapper. */
export const ApiErrorKind = {
  Http: 'http',
  Network: 'network',
  Timeout: 'timeout',
  InvalidResponse: 'invalid-response',
} as const;

export type ApiErrorKind = (typeof ApiErrorKind)[keyof typeof ApiErrorKind];
