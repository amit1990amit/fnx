import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './testUtils';

/**
 * Test-only shim. Under jsdom, AbortController comes from jsdom but fetch comes from Node (undici),
 * which rejects foreign signals. Browsers do not have this split. The shim strips the signal before
 * MSW/undici see it and rejects with an AbortError when it fires, preserving cancellation semantics.
 */
function installJsdomAbortShim() {
  const fetchWithMsw = globalThis.fetch;
  const abortError = () => new DOMException('The operation was aborted.', 'AbortError');
  globalThis.fetch = (input, init) => {
    const signal = init?.signal;
    if (!signal) return fetchWithMsw(input, init);
    if (signal.aborted) return Promise.reject(abortError());
    return new Promise<Response>((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal.addEventListener('abort', onAbort, { once: true });
      fetchWithMsw(input, { ...init, signal: undefined })
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', onAbort));
    });
  };
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  installJsdomAbortShim();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
