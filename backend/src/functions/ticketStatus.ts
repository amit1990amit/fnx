import { TICKET_STATUSES, type TicketStatus } from '../models/TicketStatus';

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}
