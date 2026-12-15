/*
 * api/ is the HTTP boundary only: build requests, send them through httpClient, check response
 * shapes and classify failures. Screen rules and display calculations belong in hooks/.
 * This file: the typed ticket requests. Shapes live in interfaces/Ticket.ts, aligned with /api/openapi.json.
 * Every parameter travels in a JSON body; no request uses the URL path or query string.
 */
import { isTicketStatus, type TicketStatus } from '../enums/TicketStatus';
import type { CreateTicketRequest, ListTicketsRequest, Ticket, TicketPage, UpdateTicketStatusRequest } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';
import { requestJson } from './httpClient';
import { parseTicket, parseTicketPage } from './ticketParsers';

const TICKETS_PATH = '/api/tickets';
const SEARCH_PATH = `${TICKETS_PATH}/search`;
const STATUS_PATH = `${TICKETS_PATH}/status`;

function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1;
}

/** Builds the list body from the applied query; blank search and "all statuses" are omitted. */
export function toListRequest(query: TicketListQuery): ListTicketsRequest {
  const body: ListTicketsRequest = { page: query.page };
  if (query.search.trim() !== '') body.search = query.search;
  if (query.status !== null) body.status = query.status;
  return body;
}

export async function fetchTickets(query: TicketListQuery, signal?: AbortSignal): Promise<TicketPage> {
  if (!isPositiveSafeInteger(query.page)) throw new Error('Invalid page');
  return requestJson(SEARCH_PATH, { method: 'POST', body: toListRequest(query), signal, parse: parseTicketPage });
}

export async function createTicket(input: CreateTicketRequest): Promise<Ticket> {
  return requestJson(TICKETS_PATH, { method: 'POST', body: input, parse: parseTicket });
}

export async function updateTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  if (!isPositiveSafeInteger(id) || !isTicketStatus(status)) throw new Error('Invalid status update');
  const body: UpdateTicketStatusRequest = { id, status };
  return requestJson(STATUS_PATH, { method: 'PATCH', body, parse: parseTicket });
}
