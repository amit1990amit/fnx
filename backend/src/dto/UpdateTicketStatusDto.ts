import type { TicketStatus } from '../models/TicketStatus';

/**
 * Body for changing a ticket status: the ticket id and the new status. Any other property is rejected.
 * Every transition between the three statuses is allowed.
 * @example { "id": 104, "status": "closed" }
 */
export interface UpdateTicketStatusDto {
  /**
   * Positive integer ticket id as a JSON number.
   * @isInt
   * @minimum 1
   * @example 104
   */
  id: number;
  /** @example "in_progress" */
  status: TicketStatus;
}
