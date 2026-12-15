import type { TicketStatus } from '../models/TicketStatus';

export interface NormalizedListQuery {
  page: number;
  search: string | null;
  status: TicketStatus | null;
  offset: number;
  limit: number;
}
