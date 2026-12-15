/**
 * Ticket statuses accepted by the API. A const object instead of a TypeScript `enum`, so the
 * values stay plain string literals that match the JSON contract (`'open'`, not a numeric member).
 */
export const TicketStatus = {
  Open: 'open',
  InProgress: 'in_progress',
  Closed: 'closed',
} as const;

export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

/** Display order of the status options. */
export const TICKET_STATUSES: readonly TicketStatus[] = [TicketStatus.Open, TicketStatus.InProgress, TicketStatus.Closed];

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}
