import type { TicketStatus } from '../enums/TicketStatus';

/** The filters the user submitted from the search bar; `null` status means all statuses. */
export interface SearchFilters {
  search: string;
  status: TicketStatus | null;
}

/** The applied query that drives the list request. */
export interface TicketListQuery extends SearchFilters {
  page: number;
}
