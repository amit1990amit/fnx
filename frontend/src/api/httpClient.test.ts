import { describe, expect, it } from 'vitest';
import { delay, http, HttpResponse, server } from '../testUtils';
import { FALLBACK_MESSAGES, requestJson } from './httpClient';
import { ApiError } from '../classes/ApiError';

const parseAny = (data: unknown) => data;
const parseObject = (data: unknown) => {
  if (typeof data !== 'object' || data === null) throw new Error('bad');
  return data;
};

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the request to fail');
}

describe('requestJson', () => {
  it('returns parsed JSON on success', async () => {
    server.use(http.post('/api/x', () => HttpResponse.json({ ok: true })));
    await expect(requestJson('/api/x', { method: 'POST', parse: parseAny })).resolves.toEqual({ ok: true });
  });

  it('keeps documented error bodies and safe field errors', async () => {
    server.use(
      http.post('/api/x', () =>
        HttpResponse.json(
          { code: 'VALIDATION_ERROR', message: 'יש לתקן את השדות המסומנים', fieldErrors: { title: 'שגיאה', bad: 5, html: '<b>x</b>' } },
          { status: 400 },
        ),
      ),
    );
    const error = (await failure(requestJson('/api/x', { method: 'POST', body: {}, parse: parseAny }))) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 400, code: 'VALIDATION_ERROR', message: 'יש לתקן את השדות המסומנים' });
    expect(error.fieldErrors).toEqual({ title: 'שגיאה' });
  });

  it('uses a Hebrew fallback for non-JSON proxy errors and never exposes HTML', async () => {
    server.use(http.post('/api/x', () => new HttpResponse('<html><body>502 Bad Gateway</body></html>', { status: 502, headers: { 'Content-Type': 'text/html' } })));
    const error = (await failure(requestJson('/api/x', { method: 'POST', parse: parseAny }))) as ApiError;
    expect(error).toMatchObject({ kind: 'http', status: 502, message: FALLBACK_MESSAGES.http });
  });

  it('uses a fallback for unrecognized JSON error bodies', async () => {
    server.use(http.post('/api/x', () => HttpResponse.json({ error: 'Traceback: secret' }, { status: 500 })));
    const error = (await failure(requestJson('/api/x', { method: 'POST', parse: parseAny }))) as ApiError;
    expect(error.message).toBe(FALLBACK_MESSAGES.http);
  });

  it('classifies network failures', async () => {
    server.use(http.post('/api/x', () => HttpResponse.error()));
    const error = (await failure(requestJson('/api/x', { method: 'POST', parse: parseAny }))) as ApiError;
    expect(error).toMatchObject({ kind: 'network', message: FALLBACK_MESSAGES.network });
  });

  it('classifies timeouts', async () => {
    server.use(
      http.post('/api/x', async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const error = (await failure(requestJson('/api/x', { method: 'POST', parse: parseAny, timeoutMs: 20 }))) as ApiError;
    expect(error).toMatchObject({ kind: 'timeout', message: FALLBACK_MESSAGES.timeout });
  });

  it('classifies invalid success bodies', async () => {
    server.use(http.post('/api/html', () => new HttpResponse('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } })));
    server.use(http.post('/api/shape', () => HttpResponse.json(['unexpected'])));
    expect(await failure(requestJson('/api/html', { method: 'POST', parse: parseAny }))).toMatchObject({ kind: 'invalid-response' });
    expect(await failure(requestJson('/api/shape', { method: 'POST', parse: (data) => parseObject(Array.isArray(data) ? null : data) }))).toMatchObject({
      kind: 'invalid-response',
    });
  });

  it('propagates caller aborts as AbortError instead of an ApiError', async () => {
    server.use(
      http.post('/api/x', async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const controller = new AbortController();
    const pending = requestJson('/api/x', { method: 'POST', parse: parseAny, signal: controller.signal });
    controller.abort();
    const error = await failure(pending);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as Error).name).toBe('AbortError');
  });
});
