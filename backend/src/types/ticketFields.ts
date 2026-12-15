export type TicketField = 'title' | 'description' | 'status' | 'search' | 'page' | 'id';

export type TicketFieldErrors = Partial<Record<TicketField, string>>;
