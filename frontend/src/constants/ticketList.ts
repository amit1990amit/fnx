import type { TicketListQuery } from '../interfaces/TicketListQuery';

/** The list screen starts on page 1 with an empty search and all statuses. */
export const INITIAL_QUERY: TicketListQuery = { search: '', status: null, page: 1 };
