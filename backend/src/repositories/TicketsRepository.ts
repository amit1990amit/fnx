import type { NewTicket, Ticket, TicketSearchCriteria } from '../models/Ticket';
import type { TicketStatus } from '../models/TicketStatus';

export interface TicketsRepository {
  create(ticket: NewTicket): Promise<Ticket>;
  /** Applies identical predicates to the row query and the total count. */
  findPage(criteria: TicketSearchCriteria): Promise<{ items: Ticket[]; total: number }>;
  /** Returns null when no ticket has this id. */
  updateStatus(id: number, status: TicketStatus): Promise<Ticket | null>;
}
