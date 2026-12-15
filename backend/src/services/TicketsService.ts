import type { CreateTicketModel } from '../models/CreateTicketModel';
import type { ListTicketsModel } from '../models/ListTicketsModel';
import type { Ticket, TicketPage } from '../models/Ticket';
import type { UpdateTicketStatusModel } from '../models/UpdateTicketStatusModel';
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
  async createTicket(input: CreateTicketModel): Promise<Ticket> {
    const ticket = validateNewTicket(input);
    return this.ticketsRepository.create(ticket);
  }

  async listTickets(input: ListTicketsModel): Promise<TicketPage> {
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
  async updateTicketStatus(input: UpdateTicketStatusModel): Promise<Ticket> {
    const id = parsePositiveInteger(input.id, 'id');
    const status = validateStatus(input.status);
    const ticket = await this.ticketsRepository.updateStatus(id, status);
    if (!ticket) {
      throw new TicketNotFoundError(id);
    }
    return ticket;
  }
}
