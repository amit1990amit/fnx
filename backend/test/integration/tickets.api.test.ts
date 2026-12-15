import type { Express } from 'express';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedDemoData } from '../../src/infrastructure/database/seed/seedDemoData';
import { configureContainer, createDependencies } from '../../src/infrastructure/di/ioc';
import { createApp } from '../../src/infrastructure/http/app';
import type { LogWriter } from '../../src/infrastructure/http/middleware/requestLogger';
import type { TicketsRepository } from '../../src/repositories/TicketsRepository';
import { countTickets, openTestDatabase, resetTables } from './testDatabase';
import { expandValue, loadValidationCases } from './validationContract';

const SAFE_ERROR_KEYS = ['code', 'fieldErrors', 'message'];

let dataSource: DataSource;
let app: Express;
let logs: Array<Record<string, unknown>>;

function buildApp(): Express {
  logs = [];
  const log: LogWriter = (entry) => logs.push(entry);
  return createApp({ docsEnabled: true, log });
}

function expectSafeError(body: Record<string, unknown>, code: string) {
  expect(body.code).toBe(code);
  expect(typeof body.message).toBe('string');
  for (const key of Object.keys(body)) expect(SAFE_ERROR_KEYS).toContain(key);
  expect(JSON.stringify(body)).not.toMatch(/stack|sql|ER_|Error:|at \//i);
}

async function list(body: Record<string, unknown> = {}) {
  const response = await request(app).post('/api/tickets/search').send(body);
  expect(response.status).toBe(200);
  return response.body as { items: Array<{ id: number; title: string; status: string; description: string | null; created_at: string }>; page: number; pageSize: number; total: number };
}

beforeAll(async () => {
  dataSource = await openTestDatabase();
});

afterAll(async () => {
  await dataSource?.destroy();
});

beforeEach(async () => {
  await resetTables(dataSource);
  configureContainer(createDependencies(dataSource));
  app = buildApp();
});

describe('seeded listing', () => {
  beforeEach(async () => {
    await seedDemoData(dataSource);
  });

  it('pages 25 tickets as 10/10/5 and returns an empty page past the end', async () => {
    const pages = await Promise.all([1, 2, 3, 4].map((page) => list({ page })));
    expect(pages.map((page) => page.items.length)).toEqual([10, 10, 5, 0]);
    expect(pages.every((page) => page.total === 25 && page.pageSize === 10)).toBe(true);
    expect(pages[3]?.page).toBe(4);
    const ids = pages.flatMap((page) => page.items.map((item) => item.id));
    expect(new Set(ids).size).toBe(25);
  });

  it('defaults to page 1 and orders by created_at DESC, id DESC with a stable tie', async () => {
    const all = [...(await list()).items, ...(await list({ page: 2 })).items, ...(await list({ page: 3 })).items];
    for (let index = 1; index < all.length; index += 1) {
      const previous = all[index - 1]!;
      const current = all[index]!;
      const order = previous.created_at.localeCompare(current.created_at);
      expect(order > 0 || (order === 0 && previous.id > current.id)).toBe(true);
    }
    const tie = all.filter((ticket) => ticket.created_at === '2026-11-20T12:00:00.000Z');
    expect(tie.map((ticket) => ticket.id)).toEqual([17, 16]);
  });

  it('returns exactly the five public fields', async () => {
    const { items } = await list();
    for (const ticket of items) {
      expect(Object.keys(ticket).sort()).toEqual(['created_at', 'description', 'id', 'status', 'title']);
      expect(ticket.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    }
  });

  it('matches Hebrew substrings in the title only and combines with status using AND', async () => {
    const search = 'חשבונית';
    const all = await list({ search });
    expect(all.items.map((ticket) => ticket.title).sort()).toEqual(['בקשה לחשבונית מס מתוקנת', 'חשבונית חסרה', 'חשבונית כפולה'].sort());
    expect(all.total).toBe(3);

    const open = await list({ search, status: 'open' });
    expect(open.items.map((ticket) => ticket.title)).toEqual(['חשבונית חסרה']);
    expect(open.total).toBe(1);

    // "ההזמנה" appears only in descriptions.
    expect((await list({ search: 'ההזמנה' })).total).toBe(0);
  });

  it('counts the filtered total before paging', async () => {
    expect((await list({ status: 'open' })).total).toBe(9);
    expect((await list({ status: 'in_progress' })).total).toBe(8);
    const closed = await list({ status: 'closed' });
    expect(closed.total).toBe(8);
    expect(closed.items.every((ticket) => ticket.status === 'closed')).toBe(true);
    expect((await list({ status: 'open', page: 2 })).items).toHaveLength(0);
  });

  it('treats empty and blank search as no restriction', async () => {
    expect((await list({ search: '' })).total).toBe(25);
    expect((await list({ search: '  ' })).total).toBe(25);
  });
});

describe('literal search characters', () => {
  beforeEach(async () => {
    for (const title of ['הנחה של 10% בלבד', 'שדה user_id', 'נתיב C:\\temp', 'סימן ! בכותרת', 'רגיל לגמרי']) {
      await request(app).post('/api/tickets').send({ title }).expect(201);
    }
  });

  it.each([
    ['%', ['הנחה של 10% בלבד']],
    ['_', ['שדה user_id']],
    ['\\', ['נתיב C:\\temp']],
    ['!', ['סימן ! בכותרת']],
    ['10%', ['הנחה של 10% בלבד']],
  ])('%j matches literally', async (search, titles) => {
    const page = await list({ search });
    expect(page.items.map((ticket) => ticket.title)).toEqual(titles);
    expect(page.total).toBe(titles.length);
  });
});

describe('POST /api/tickets', () => {
  it('creates an open ticket with server-generated id and timestamp', async () => {
    const before = Date.now();
    const response = await request(app)
      .post('/api/tickets')
      .send({ title: '  חשבונית חסרה  ', description: 'לא קיבלתי חשבונית עבור ההזמנה האחרונה' })
      .expect(201);
    expect(response.body).toMatchObject({ title: 'חשבונית חסרה', status: 'open', description: 'לא קיבלתי חשבונית עבור ההזמנה האחרונה' });
    expect(Number.isInteger(response.body.id) && response.body.id > 0).toBe(true);
    const created = Date.parse(response.body.created_at);
    expect(created).toBeGreaterThanOrEqual(before - 1000);
    expect(created).toBeLessThanOrEqual(Date.now() + 1000);

    const rows = (await dataSource.query('SELECT title, description, status, created_at FROM tickets WHERE id = ?', [response.body.id])) as Array<Record<string, unknown>>;
    expect(rows[0]).toMatchObject({ title: 'חשבונית חסרה', status: 'open' });
    expect((rows[0]?.created_at as Date).toISOString()).toBe(response.body.created_at);
  });

  it('shows the new ticket first, and a 201 does not leak status into a later list request', async () => {
    await seedDemoData(dataSource);
    const created = await request(app).post('/api/tickets').send({ title: 'פנייה חדשה' }).expect(201);
    const page = await list();
    expect(page.items[0]?.id).toBe(created.body.id);
    expect(page.total).toBe(26);
  });

  it('ignores nothing silently: client-provided server fields are rejected and nothing is stored', async () => {
    for (const body of [
      { title: 'abc', status: 'closed' },
      { title: 'abc', id: 5 },
      { title: 'abc', created_at: '2020-01-01T00:00:00.000Z' },
      { title: 'abc', description: null },
      { title: 5 },
      {},
      [],
    ]) {
      const response = await request(app).post('/api/tickets').send(body as object);
      expect(response.status).toBe(400);
      expectSafeError(response.body, 'VALIDATION_ERROR');
    }
    expect(await countTickets(dataSource)).toBe(0);
  });

  describe('shared validation contract', () => {
    for (const testCase of loadValidationCases()) {
      it(testCase.name, async () => {
        const body: Record<string, string> = { title: expandValue(testCase.title) };
        if (testCase.description !== undefined) body.description = expandValue(testCase.description);
        const response = await request(app).post('/api/tickets').send(body);
        if (testCase.valid) {
          expect(response.status).toBe(201);
          expect(response.body.title).toBe(testCase.storedTitle ?? body.title!.trim());
          if (testCase.storedDescription !== undefined) expect(response.body.description).toBe(testCase.storedDescription);
          expect(await countTickets(dataSource)).toBe(1);
        } else {
          expect(response.status).toBe(400);
          expectSafeError(response.body, 'VALIDATION_ERROR');
          expect(Object.keys(response.body.fieldErrors ?? {}).sort()).toEqual([...(testCase.invalidFields ?? [])].sort());
          expect(await countTickets(dataSource)).toBe(0);
        }
      });
    }
  });

  it('maps malformed JSON, wrong media type and oversized bodies', async () => {
    const malformed = await request(app).post('/api/tickets').set('Content-Type', 'application/json').send('{"title": ');
    expect(malformed.status).toBe(400);
    expectSafeError(malformed.body, 'INVALID_JSON');

    const text = await request(app).post('/api/tickets').set('Content-Type', 'text/plain').send('title=abc');
    expect(text.status).toBe(415);
    expectSafeError(text.body, 'UNSUPPORTED_MEDIA_TYPE');

    const large = await request(app).post('/api/tickets').send({ title: 'abc', description: 'x'.repeat(20_000) });
    expect(large.status).toBe(413);
    expectSafeError(large.body, 'PAYLOAD_TOO_LARGE');
    expect(await countTickets(dataSource)).toBe(0);
  });
});

function patchStatus(body: unknown) {
  return request(app).patch('/api/tickets/status').send(body as object);
}

describe('PATCH /api/tickets/status', () => {
  let id: number;

  beforeEach(async () => {
    id = (await request(app).post('/api/tickets').send({ title: 'פריט פגום' }).expect(201)).body.id;
  });

  it('allows every transition and keeps other fields unchanged', async () => {
    const original = (await list()).items[0]!;
    for (const status of ['in_progress', 'closed', 'open', 'closed', 'in_progress', 'open']) {
      const response = await patchStatus({ id, status }).expect(200);
      expect(response.body).toEqual({ ...original, status });
    }
  });

  it('returns 404 for an unknown ticket', async () => {
    const response = await patchStatus({ id: 999999, status: 'closed' });
    expect(response.status).toBe(404);
    expectSafeError(response.body, 'TICKET_NOT_FOUND');
  });

  it.each([0, -1, 1.5, '1', '01', 'abc', null, 9007199254740992])('rejects id %j', async (badId) => {
    const response = await patchStatus({ id: badId, status: 'closed' });
    expect(response.status).toBe(400);
    expectSafeError(response.body, 'VALIDATION_ERROR');
    expect(response.body.fieldErrors).toEqual({ id: 'מזהה הפנייה אינו תקין' });
  });

  it('requires exactly the id and a valid status', async () => {
    for (const body of [
      {},
      { id },
      { status: 'closed' },
      { id, status: 'done' },
      { id, status: null },
      { id, status: 'closed', title: 'שינוי' },
      { id, title: 'שינוי' },
      [],
    ]) {
      const response = await patchStatus(body);
      expect(response.status).toBe(400);
      expectSafeError(response.body, 'VALIDATION_ERROR');
    }
    const [ticket] = (await list()).items;
    expect(ticket).toMatchObject({ title: 'פריט פגום', status: 'open' });
  });

  it('no longer serves the old path-parameter route', async () => {
    const response = await request(app).patch(`/api/tickets/${id}/status`).send({ status: 'closed' });
    expect(response.status).toBe(404);
  });
});

describe('POST /api/tickets/search body validation', () => {
  it.each<[string, unknown]>([
    ['page 0', { page: 0 }],
    ['negative page', { page: -1 }],
    ['fractional page', { page: 1.5 }],
    ['page as text', { page: '2' }],
    ['page null', { page: null }],
    ['page above the limit', { page: 1000001 }],
    ['unsupported status', { status: 'pending' }],
    ['empty status', { status: '' }],
    ['status null', { status: null }],
    ['search as a number', { search: 5 }],
    ['search as an array', { search: ['a', 'b'] }],
    ['unknown property', { sort: 'id' }],
    ['search too long', { search: 'א'.repeat(201) }],
    ['array body', []],
  ])('rejects %s', async (_name, body) => {
    const response = await request(app).post('/api/tickets/search').send(body as object);
    expect(response.status).toBe(400);
    expectSafeError(response.body, 'VALIDATION_ERROR');
  });

  it('maps malformed JSON and non-JSON bodies', async () => {
    const malformed = await request(app).post('/api/tickets/search').set('Content-Type', 'application/json').send('{"page": ');
    expect(malformed.status).toBe(400);
    expectSafeError(malformed.body, 'INVALID_JSON');
    const text = await request(app).post('/api/tickets/search').set('Content-Type', 'text/plain').send('page=1');
    expect(text.status).toBe(415);
    expectSafeError(text.body, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('no longer serves GET for listing', async () => {
    const response = await request(app).get('/api/tickets?page=1');
    expect(response.status).toBe(404);
    expectSafeError(response.body, 'NOT_FOUND');
  });
});

describe('unexpected failures', () => {
  it('returns a sanitized 500 and logs once with the request id', async () => {
    const failing: TicketsRepository = {
      create: vi.fn(),
      updateStatus: vi.fn(),
      findPage: vi.fn().mockRejectedValue(Object.assign(new Error("ER_PARSE_ERROR near 'SELECT secret'"), { code: 'ER_PARSE_ERROR' })),
    };
    configureContainer({ ticketsRepository: failing });
    app = buildApp();

    const response = await request(app).post('/api/tickets/search').send({});
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' });
    const errors = logs.filter((entry) => entry.level === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ requestId: response.headers['x-request-id'], errorCode: 'ER_PARSE_ERROR' });
    expect(JSON.stringify(errors[0])).not.toContain('secret');
  });

  it('returns JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/unknown');
    expect(response.status).toBe(404);
    expectSafeError(response.body, 'NOT_FOUND');
  });
});

describe('API docs and headers', () => {
  it('serves the OpenAPI spec with exactly the three operations', async () => {
    const response = await request(app).get('/api/openapi.json').expect(200);
    const paths = response.body.paths as Record<string, Record<string, unknown>>;
    expect(response.body.servers).toEqual([{ url: '/api' }]);
    expect(Object.keys(paths).sort()).toEqual(['/tickets', '/tickets/search', '/tickets/status']);
    expect(Object.keys(paths['/tickets']!)).toEqual(['post']);
    expect(Object.keys(paths['/tickets/search']!)).toEqual(['post']);
    expect(Object.keys(paths['/tickets/status']!)).toEqual(['patch']);
    // No operation takes path or query parameters: everything travels in the body.
    expect(JSON.stringify(paths)).not.toContain('"in":');
  });

  it('serves Swagger UI from local assets', async () => {
    await request(app).get('/api/docs').expect(301).expect('Location', '/api/docs/');
    const html = await request(app).get('/api/docs/').expect(200);
    expect(html.text).toContain('swagger-ui-bundle.js');
    await request(app).get('/api/docs/swagger-ui-bundle.js').expect(200);
    await request(app).get('/api/docs/swagger-ui.css').expect(200);
  });

  it('sets security headers on actual responses', async () => {
    const response = await request(app).post('/api/tickets/search').send({});
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['content-security-policy']).toContain("default-src 'none'");
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
