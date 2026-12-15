import type { ListTicketsRequest, Ticket, TicketPage } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';

/** Pages for the filtered total, minimum one for display. The page size comes from the server's response. */
export function countPages({ total, pageSize }: TicketPage): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function sameQuery(a: TicketListQuery, b: TicketListQuery): boolean {
  return a.search === b.search && a.status === b.status && a.page === b.page;
}

/** The page to show when the current page came back empty: the preceding one, but never past the last page. */
export function fallbackPage(page: number, data: TicketPage): number {
  return Math.min(page - 1, countPages(data));
}

/** The same page with the ticket of the same id replaced by the saved one. */
export function replaceTicket(page: TicketPage, saved: Ticket): TicketPage {
  return { ...page, items: page.items.map((ticket) => (ticket.id === saved.id ? saved : ticket)) };
}

/** Builds the list body from the applied query; blank search and "all statuses" are omitted. */
export function toListRequest(query: TicketListQuery): ListTicketsRequest {
  const body: ListTicketsRequest = { page: query.page };
  if (query.search.trim() !== '') body.search = query.search;
  if (query.status !== null) body.status = query.status;
  return body;
}
