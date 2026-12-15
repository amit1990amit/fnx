import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { delay, http, HttpResponse, type JsonBodyType } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactElement } from 'react';
import type { TicketStatus } from './enums/TicketStatus';
import type { Ticket } from './interfaces/Ticket';

export const server = setupServer();

export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  return { client, ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>) };
}

export function makeTicket(id: number, overrides: Partial<Ticket> = {}): Ticket {
  const created = new Date(Date.UTC(2026, 10, 1, 10, 0, 0) + id * 3_600_000);
  return {
    id,
    title: `פנייה ${id}`,
    description: `תיאור ${id}`,
    status: 'open',
    created_at: created.toISOString(),
    ...overrides,
  };
}

export interface RecordedRequest {
  method: string;
  url: URL;
  body: unknown;
}

/** Body of a list request, as the client sends it to POST /api/tickets/search. */
export interface ListBody {
  page?: number;
  search?: string;
  status?: TicketStatus;
}

export const SEARCH_PATH = '/api/tickets/search';
export const STATUS_PATH = '/api/tickets/status';

/** Reads a JSON body without consuming it, so a later handler can still read it. */
export async function readBody<T>(request: Request): Promise<T> {
  return (await request.clone().json()) as T;
}

/** Minimal in-memory stand-in for the API. Every request is recorded for assertions. */
export class FakeApi {
  tickets: Ticket[];
  requests: RecordedRequest[] = [];
  private nextId: number;

  constructor(tickets: Ticket[] = []) {
    this.tickets = tickets;
    this.nextId = Math.max(0, ...tickets.map((ticket) => ticket.id)) + 1;
  }

  requestsTo(method: string, pathname = '/api/tickets'): RecordedRequest[] {
    return this.requests.filter((request) => request.method === method && request.url.pathname === pathname);
  }

  /** Bodies of every list request, oldest first. */
  listBodies(): ListBody[] {
    return this.requestsTo('POST', SEARCH_PATH).map((request) => request.body as ListBody);
  }

  listResponse(body: ListBody) {
    const search = body.search?.trim() ?? '';
    const status = body.status ?? null;
    const page = body.page ?? 1;
    const matching = this.tickets
      .filter((ticket) => (search === '' || ticket.title.includes(search)) && (status === null || ticket.status === status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    return { items: matching.slice((page - 1) * 10, page * 10), page, pageSize: 10, total: matching.length };
  }

  handlers() {
    return [
      http.post(SEARCH_PATH, async ({ request }) => {
        const body = await readBody<ListBody>(request);
        this.requests.push({ method: 'POST', url: new URL(request.url), body });
        return HttpResponse.json(this.listResponse(body));
      }),
      http.post('/api/tickets', async ({ request }) => {
        const body = await readBody<{ title: string; description?: string }>(request);
        this.requests.push({ method: 'POST', url: new URL(request.url), body });
        const ticket: Ticket = {
          id: this.nextId++,
          title: body.title.trim(),
          description: body.description && body.description.trim() !== '' ? body.description : null,
          status: 'open',
          created_at: new Date(Date.UTC(2026, 11, 13, 12, 0, 0) + this.nextId).toISOString(),
        };
        this.tickets.push(ticket);
        return HttpResponse.json(ticket, { status: 201 });
      }),
      http.patch(STATUS_PATH, async ({ request }) => {
        const body = await readBody<{ id: number; status: TicketStatus }>(request);
        this.requests.push({ method: 'PATCH', url: new URL(request.url), body });
        const ticket = this.tickets.find((candidate) => candidate.id === body.id);
        if (!ticket) return HttpResponse.json({ code: 'TICKET_NOT_FOUND', message: 'הפנייה לא נמצאה' }, { status: 404 });
        ticket.status = body.status;
        return HttpResponse.json(ticket);
      }),
    ];
  }

  install() {
    server.use(...this.handlers());
    return this;
  }
}

export function jsonError(status: number, body: JsonBodyType) {
  return HttpResponse.json(body, { status });
}

/** A promise you can resolve from the test, to control response order. */
export function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

export { delay, http, HttpResponse };
