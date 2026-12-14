import type { TicketStatus } from './TicketStatus';

export const TICKETS_PAGE_SIZE = 10;

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  createdAt: Date;
}

/** Validated, normalized data for a new ticket. Server fields are never accepted from clients. */
export interface NewTicket {
  title: string;
  description: string | null;
}

/** Raw creation input as received from a transport. Values are checked at runtime. */
export interface CreateTicketInput {
  title: unknown;
  description?: unknown;
}

export interface ListTicketsInput {
  page?: unknown;
  search?: unknown;
  status?: unknown;
}

export interface TicketSearchCriteria {
  search: string | null;
  status: TicketStatus | null;
  limit: number;
  offset: number;
}

export interface TicketPage {
  items: Ticket[];
  page: number;
  pageSize: number;
  total: number;
}
