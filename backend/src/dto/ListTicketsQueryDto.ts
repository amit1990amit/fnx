import type { TicketStatus } from '../models/TicketStatus';

/**
 * JSON body for listing tickets. Every field is optional; send {} for page 1 without filters.
 * Unknown properties are rejected.
 * @example {
 *   "page": 1,
 *   "search": "חשבונית",
 *   "status": "open"
 * }
 */
export interface ListTicketsQueryDto {
  /**
   * 1-based page number as a JSON integer. Defaults to 1. Pages past the end return an empty list.
   * @isInt
   * @minimum 1
   * @maximum 1000000
   * @example 1
   */
  page?: number;
  /**
   * Literal substring of the title (case-insensitive). % _ and \ have no special meaning. Empty means no restriction.
   * @maxLength 200
   * @example "חשבונית"
   */
  search?: string;
  /**
   * Filter by status. Omit for all statuses.
   * @example "open"
   */
  status?: TicketStatus;
}
