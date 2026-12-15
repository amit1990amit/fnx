export type TicketStatus = 'open' | 'in_progress' | 'closed';

export const TICKET_STATUSES: readonly TicketStatus[] = ['open', 'in_progress', 'closed'];

export const DEFAULT_TICKET_STATUS: TicketStatus = 'open';
