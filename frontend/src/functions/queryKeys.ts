import type { QueryKey } from '@tanstack/react-query';
import type { TicketListQuery } from '../interfaces/TicketListQuery';
import type { TicketListKey } from '../types/queryKeys';

/** The list query a cached key was built from, read by name rather than by position. */
export function listQueryOf(queryKey: QueryKey): TicketListQuery {
  return (queryKey as TicketListKey)[2];
}
