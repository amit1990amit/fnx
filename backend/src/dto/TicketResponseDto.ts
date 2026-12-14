import type { TicketStatus } from '../models/TicketStatus';

/**
 * Public ticket representation. Exactly these five fields are returned.
 * @example {
 *   "id": 104,
 *   "title": "חשבונית חסרה",
 *   "description": null,
 *   "status": "open",
 *   "created_at": "2026-11-16T10:00:00.000Z"
 * }
 */
export interface TicketResponseDto {
  /** @isInt */
  id: number;
  title: string;
  /** Null when the ticket has no description. */
  description: string | null;
  status: TicketStatus;
  /** UTC creation time with millisecond precision, set by the server. */
  created_at: Date;
}
