export type TicketStatus = 'open' | 'in_progress' | 'closed';

export const TICKET_STATUSES: readonly TicketStatus[] = ['open', 'in_progress', 'closed'];

export const DEFAULT_TICKET_STATUS: TicketStatus = 'open';

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}
