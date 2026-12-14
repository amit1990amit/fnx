import type { CreateTicketInput, ListTicketsInput, Ticket, TicketPage } from '../models/Ticket';
import type { TicketsRepository } from '../repositories/TicketsRepository';
import { TicketNotFoundError } from '../errors/TicketNotFoundError';
import {
  parsePositiveInteger,
  validateListQuery,
  validateNewTicket,
  validateStatus,
} from '../validation/TicketValidation';

export class TicketsService {
  constructor(private readonly ticketsRepository: TicketsRepository) {}

  /** New tickets always start as open; the repository and database set id and creation time. */
  async createTicket(input: CreateTicketInput): Promise<Ticket> {
    const ticket = validateNewTicket(input);
    return this.ticketsRepository.create(ticket);
  }

  async listTickets(input: ListTicketsInput): Promise<TicketPage> {
    const query = validateListQuery(input);
    const { items, total } = await this.ticketsRepository.findPage({
      search: query.search,
      status: query.status,
      limit: query.limit,
      offset: query.offset,
    });
    return { items, total, page: query.page, pageSize: query.limit };
  }

  /** Every transition between the three statuses is allowed. */
  async updateTicketStatus(rawId: unknown, rawStatus: unknown): Promise<Ticket> {
    const id = parsePositiveInteger(rawId, 'id');
    const status = validateStatus(rawStatus);
    const ticket = await this.ticketsRepository.updateStatus(id, status);
    if (!ticket) {
      throw new TicketNotFoundError(id);
    }
    return ticket;
  }
}
