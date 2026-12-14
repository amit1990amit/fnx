import { requestJson } from './httpClient';

/* API types, aligned with the backend OpenAPI spec (/api/openapi.json). */

export type TicketStatus = 'open' | 'in_progress' | 'closed';

export const TICKET_STATUSES: readonly TicketStatus[] = ['open', 'in_progress', 'closed'];

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  created_at: string;
}

export interface TicketPage {
  items: Ticket[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TicketListQuery {
  search: string;
  status: TicketStatus | null;
  page: number;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
}

export const PAGE_SIZE = 10;

function invalid(): never {
  throw new Error('Unexpected response shape');
}

function isStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}

export function parseTicket(data: unknown): Ticket {
  const value = data as Partial<Record<keyof Ticket, unknown>> | null;
  if (
    typeof value !== 'object' || value === null ||
    !Number.isSafeInteger(value.id) ||
    typeof value.title !== 'string' ||
    !(value.description === null || typeof value.description === 'string') ||
    !isStatus(value.status) ||
    typeof value.created_at !== 'string' || Number.isNaN(Date.parse(value.created_at))
  ) {
    invalid();
  }
  return {
    id: value.id as number,
    title: value.title,
    description: value.description as string | null,
    status: value.status,
    created_at: value.created_at,
  };
}

export function parseTicketPage(data: unknown): TicketPage {
  const value = data as Partial<Record<keyof TicketPage, unknown>> | null;
  if (
    typeof value !== 'object' || value === null || !Array.isArray(value.items) ||
    !Number.isSafeInteger(value.page) || !Number.isSafeInteger(value.pageSize) || !Number.isSafeInteger(value.total)
  ) {
    invalid();
  }
  return {
    items: value.items.map(parseTicket),
    page: value.page as number,
    pageSize: value.pageSize as number,
    total: value.total as number,
  };
}

/** Builds the query string from the applied query; blank search and "all statuses" are omitted. */
export function toSearchParams(query: TicketListQuery): string {
  const params = new URLSearchParams();
  if (query.page !== 1) params.set('page', String(query.page));
  if (query.search.trim() !== '') params.set('search', query.search);
  if (query.status !== null) params.set('status', query.status);
  const text = params.toString();
  return text === '' ? '' : `?${text}`;
}

export async function fetchTickets(query: TicketListQuery, signal?: AbortSignal): Promise<TicketPage> {
  if (!Number.isSafeInteger(query.page) || query.page < 1) {
    throw new Error('Invalid page');
  }
  return requestJson(`/api/tickets${toSearchParams(query)}`, { signal, parse: parseTicketPage });
}

export async function createTicket(input: CreateTicketRequest): Promise<Ticket> {
  return requestJson('/api/tickets', { method: 'POST', body: input, parse: parseTicket });
}

export async function updateTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  if (!Number.isSafeInteger(id) || id < 1 || !isStatus(status)) {
    throw new Error('Invalid status update');
  }
  return requestJson(`/api/tickets/${id}/status`, { method: 'PATCH', body: { status }, parse: parseTicket });
}
