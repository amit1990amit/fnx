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
    return this.requests.filter((request) => request.method === method && request.url.pathname.startsWith(pathname));
  }

  listResponse(url: URL) {
    const search = url.searchParams.get('search')?.trim() ?? '';
    const status = url.searchParams.get('status');
    const page = Number(url.searchParams.get('page') ?? '1');
    const matching = this.tickets
      .filter((ticket) => (search === '' || ticket.title.includes(search)) && (status === null || ticket.status === status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    return { items: matching.slice((page - 1) * 10, page * 10), page, pageSize: 10, total: matching.length };
  }

  handlers() {
    return [
      http.get('/api/tickets', ({ request }) => {
        const url = new URL(request.url);
        this.requests.push({ method: 'GET', url, body: undefined });
        return HttpResponse.json(this.listResponse(url));
      }),
      http.post('/api/tickets', async ({ request }) => {
        const body = (await request.json()) as { title: string; description?: string };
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
      http.patch('/api/tickets/:id/status', async ({ request, params }) => {
        const body = (await request.json()) as { status: TicketStatus };
        this.requests.push({ method: 'PATCH', url: new URL(request.url), body });
        const ticket = this.tickets.find((candidate) => candidate.id === Number(params.id));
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
