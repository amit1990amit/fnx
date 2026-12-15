/** Typed ticket requests. Every parameter travels in the JSON body, never in the URL. */
import type { TicketStatus } from '../enums/TicketStatus';
import { isTicketStatus } from '../functions/ticketStatus';
import { isPositiveSafeInteger } from '../functions/numbers';
import type { CreateTicketRequest, Ticket, TicketPage, UpdateTicketStatusRequest } from '../interfaces/Ticket';
import { toListRequest } from '../functions/ticketList';
import type { TicketListQuery } from '../interfaces/TicketListQuery';
import { httpClient } from '../utils/httpClient';
import { ENV } from '../environment/env';

export async function fetchTickets(query: TicketListQuery, signal?: AbortSignal): Promise<TicketPage> {
  if (!isPositiveSafeInteger(query.page)) throw new Error('Invalid page');
  const response = await httpClient.post<TicketPage>(ENV.TICKETS_SEARCH_PATH, toListRequest(query), { signal });
  return response.data;
}

export async function createTicket(input: CreateTicketRequest): Promise<Ticket> {
  const response = await httpClient.post<Ticket>(ENV.TICKETS_PATH, input);
  return response.data;
}

export async function updateTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  if (!isPositiveSafeInteger(id) || !isTicketStatus(status)) throw new Error('Invalid status update');
  const body: UpdateTicketStatusRequest = { id, status };
  const response = await httpClient.patch<Ticket>(ENV.TICKETS_STATUS_PATH, body);
  return response.data;
}
