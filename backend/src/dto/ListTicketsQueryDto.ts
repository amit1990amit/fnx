import type { TicketStatus } from '../models/TicketStatus';

/**
 * Query for listing tickets. Each key may appear at most once; unknown keys are rejected.
 */
export interface ListTicketsQueryDto {
  /**
   * 1-based page number written as plain decimal digits. Defaults to 1. Pages past the end return an empty list.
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
