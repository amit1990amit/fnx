/* API shapes, aligned with the backend OpenAPI spec (/api/openapi.json). */
import type { TicketStatus } from '../enums/TicketStatus';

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

/** Body of POST /api/tickets/search. Omitted search or status means no restriction. */
export interface ListTicketsRequest {
  page: number;
  search?: string;
  status?: TicketStatus;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
}

export interface UpdateTicketStatusRequest {
  id: number;
  status: TicketStatus;
}
