/*
 * api/ is the HTTP boundary only: build requests, send them through httpClient, check response
 * shapes and classify failures. Screen rules and display calculations belong in hooks/.
 * This file: the typed ticket requests. Shapes live in interfaces/Ticket.ts, aligned with /api/openapi.json.
 */
import { isTicketStatus, type TicketStatus } from '../enums/TicketStatus';
import type { CreateTicketRequest, Ticket, TicketPage } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';
import { requestJson } from './httpClient';
import { parseTicket, parseTicketPage } from './ticketParsers';

const TICKETS_PATH = '/api/tickets';

function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1;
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
  if (!isPositiveSafeInteger(query.page)) throw new Error('Invalid page');
  return requestJson(`${TICKETS_PATH}${toSearchParams(query)}`, { signal, parse: parseTicketPage });
}

export async function createTicket(input: CreateTicketRequest): Promise<Ticket> {
  return requestJson(TICKETS_PATH, { method: 'POST', body: input, parse: parseTicket });
}

export async function updateTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  if (!isPositiveSafeInteger(id) || !isTicketStatus(status)) throw new Error('Invalid status update');
  return requestJson(`${TICKETS_PATH}/${id}/status`, { method: 'PATCH', body: { status }, parse: parseTicket });
}
