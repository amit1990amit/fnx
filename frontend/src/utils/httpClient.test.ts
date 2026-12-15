import { describe, expect, it } from 'vitest';
import { delay, http, HttpResponse, server } from '../testUtils';
import { httpClient } from './httpClient';
import { TEXTS } from '../lang/heb';
import { ApiError } from '../classes/ApiError';

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the request to fail');
}

describe('httpClient', () => {
  it('returns parsed JSON on success', async () => {
    server.use(http.post('/api/x', () => HttpResponse.json({ ok: true })));
    await expect(httpClient.post('/api/x')).resolves.toMatchObject({ data: { ok: true } });
  });

  it('sends the body as JSON', async () => {
    let received: unknown;
    server.use(
      http.post('/api/x', async ({ request }) => {
        received = { type: request.headers.get('content-type'), body: await request.json() };
        return HttpResponse.json({});
      }),
    );
    await httpClient.post('/api/x', { title: 'שלום' });
    expect(received).toMatchObject({ type: expect.stringContaining('application/json'), body: { title: 'שלום' } });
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
    const error = (await failure(httpClient.post('/api/x', {}))) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 400, code: 'VALIDATION_ERROR', message: 'יש לתקן את השדות המסומנים' });
    expect(error.fieldErrors).toEqual({ title: 'שגיאה' });
  });

  it('uses a Hebrew fallback for non-JSON proxy errors and never exposes HTML', async () => {
    server.use(http.post('/api/x', () => new HttpResponse('<html><body>502 Bad Gateway</body></html>', { status: 502, headers: { 'Content-Type': 'text/html' } })));
    const error = await failure(httpClient.post('/api/x'));
    expect(error).toMatchObject({ kind: 'http', status: 502, message: TEXTS.httpErrors.http });
  });

  it('uses a fallback for unrecognized JSON error bodies', async () => {
    server.use(http.post('/api/x', () => HttpResponse.json({ error: 'Traceback: secret' }, { status: 500 })));
    const error = (await failure(httpClient.post('/api/x'))) as ApiError;
    expect(error.message).toBe(TEXTS.httpErrors.http);
  });

  it('classifies network failures', async () => {
    server.use(http.post('/api/x', () => HttpResponse.error()));
    const error = await failure(httpClient.post('/api/x'));
    expect(error).toMatchObject({ kind: 'network', message: TEXTS.httpErrors.network });
  });

  it('classifies timeouts', async () => {
    server.use(
      http.post('/api/x', async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const error = await failure(httpClient.post('/api/x', undefined, { timeout: 20 }));
    expect(error).toMatchObject({ kind: 'timeout', message: TEXTS.httpErrors.timeout });
  });

  it('classifies non-JSON success bodies as invalid', async () => {
    server.use(http.post('/api/html', () => new HttpResponse('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } })));
    expect(await failure(httpClient.post('/api/html'))).toMatchObject({ kind: 'invalid-response' });
  });

  it('propagates caller aborts as AbortError instead of an ApiError', async () => {
    server.use(
      http.post('/api/x', async () => {
        await delay(200);
        return HttpResponse.json({});
      }),
    );
    const controller = new AbortController();
    const pending = httpClient.post('/api/x', undefined, { signal: controller.signal });
    controller.abort();
    const error = await failure(pending);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as Error).name).toBe('AbortError');
  });
});
