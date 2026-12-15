/* Runtime checks of success bodies, part of the HTTP boundary: TypeScript types alone do not validate what the server sends. */
import { isTicketStatus } from '../enums/TicketStatus';
import type { Ticket, TicketPage } from '../interfaces/Ticket';

function invalid(): never {
  throw new Error('Unexpected response shape');
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function parseTicket(data: unknown): Ticket {
  if (typeof data !== 'object' || data === null) invalid();
  const value = data as Partial<Record<keyof Ticket, unknown>>;
  const { id, title, description, status, created_at } = value;
  if (
    typeof id !== 'number' || !Number.isSafeInteger(id) ||
    typeof title !== 'string' ||
    !(description === null || typeof description === 'string') ||
    !isTicketStatus(status) ||
    !isIsoDate(created_at)
  ) {
    invalid();
  }
  return { id, title, description, status, created_at };
}

export function parseTicketPage(data: unknown): TicketPage {
  if (typeof data !== 'object' || data === null) invalid();
  const { items, page, pageSize, total } = data as Partial<Record<keyof TicketPage, unknown>>;
  if (
    !Array.isArray(items) ||
    typeof page !== 'number' || !Number.isSafeInteger(page) ||
    // The screen divides by pageSize to count pages, so zero or negative is rejected here.
    typeof pageSize !== 'number' || !Number.isSafeInteger(pageSize) || pageSize < 1 ||
    typeof total !== 'number' || !Number.isSafeInteger(total)
  ) {
    invalid();
  }
  return { items: items.map(parseTicket), page, pageSize, total };
}
