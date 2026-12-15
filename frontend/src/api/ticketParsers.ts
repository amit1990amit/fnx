/* Runtime checks of success bodies, part of the HTTP boundary: TypeScript types alone do not validate what the server sends. */
import { isTicketStatus } from '../functions/ticketStatus';
import { invalidShape, isIsoDate } from '../functions/responseShape';
import type { Ticket, TicketPage } from '../interfaces/Ticket';

export function parseTicket(data: unknown): Ticket {
  if (typeof data !== 'object' || data === null) invalidShape();
  const value = data as Partial<Record<keyof Ticket, unknown>>;
  const { id, title, description, status, created_at } = value;
  if (
    typeof id !== 'number' || !Number.isSafeInteger(id) ||
    typeof title !== 'string' ||
    !(description === null || typeof description === 'string') ||
    !isTicketStatus(status) ||
    !isIsoDate(created_at)
  ) {
    invalidShape();
  }
  return { id, title, description, status, created_at };
}

export function parseTicketPage(data: unknown): TicketPage {
  if (typeof data !== 'object' || data === null) invalidShape();
  const { items, page, pageSize, total } = data as Partial<Record<keyof TicketPage, unknown>>;
  if (
    !Array.isArray(items) ||
    typeof page !== 'number' || !Number.isSafeInteger(page) ||
    // The screen divides by pageSize to count pages, so zero or negative is rejected here.
    typeof pageSize !== 'number' || !Number.isSafeInteger(pageSize) || pageSize < 1 ||
    typeof total !== 'number' || !Number.isSafeInteger(total)
  ) {
    invalidShape();
  }
  return { items: items.map(parseTicket), page, pageSize, total };
}
