import type { TicketPage } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';

/** Pages for the filtered total, minimum one for display. The page size comes from the server's response. */
export function countPages({ total, pageSize }: TicketPage): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function sameQuery(a: TicketListQuery, b: TicketListQuery): boolean {
  return a.search === b.search && a.status === b.status && a.page === b.page;
}
