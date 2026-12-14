import type { TicketStatus } from '../models/TicketStatus';

/**
 * Body for changing a ticket status. Exactly one field; any other property is rejected.
 * Every transition between the three statuses is allowed.
 * @example { "status": "closed" }
 */
export interface UpdateTicketStatusDto {
  /** @example "in_progress" */
  status: TicketStatus;
}
