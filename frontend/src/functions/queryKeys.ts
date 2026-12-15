import type { QueryKey } from '@tanstack/react-query';
import type { TicketStatus } from '../enums/TicketStatus';
import type { TicketListQuery } from '../interfaces/TicketListQuery';
import type { TicketListKey } from '../types/queryKeys';

/** Query key builders for ticket data in the TanStack Query cache. */
export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => ['tickets', 'list'] as const,
  // The fields are copied so that no extra property of the caller's object can end up in the key.
  list: ({ search, status, page }: TicketListQuery): TicketListKey => ['tickets', 'list', { search, status, page }],
};

/** The list query a cached key was built from, read by name rather than by position. */
export function listQueryOf(queryKey: QueryKey): TicketListQuery {
  return (queryKey as TicketListKey)[2];
}

/** Whether a cached list can still hold a ticket with this status: unfiltered, or filtered to the same status. */
export function listAllowsStatus(queryKey: QueryKey, status: TicketStatus): boolean {
  const { status: filter } = listQueryOf(queryKey);
  return filter === null || filter === status;
}
