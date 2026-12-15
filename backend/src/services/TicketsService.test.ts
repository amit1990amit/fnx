import { beforeEach, describe, expect, it } from 'vitest';
import { TicketNotFoundError } from '../errors/TicketNotFoundError';
import { TicketValidationError } from '../errors/TicketValidationError';
import { CreateTicketModel } from '../models/CreateTicketModel';
import { ListTicketsModel } from '../models/ListTicketsModel';
import type { NewTicket, Ticket, TicketSearchCriteria } from '../models/Ticket';
import { UpdateTicketStatusModel } from '../models/UpdateTicketStatusModel';
import type { TicketStatus } from '../models/TicketStatus';
import type { TicketsRepository } from '../repositories/TicketsRepository';
import { TicketsService } from './TicketsService';

class FakeTicketsRepository implements TicketsRepository {
  created: NewTicket[] = [];
  searches: TicketSearchCriteria[] = [];
  updates: Array<{ id: number; status: TicketStatus }> = [];
  tickets = new Map<number, Ticket>();

  async create(ticket: NewTicket): Promise<Ticket> {
    this.created.push(ticket);
    const saved: Ticket = { id: this.tickets.size + 1, ...ticket, status: 'open', createdAt: new Date('2026-12-01T00:00:00.000Z') };
    this.tickets.set(saved.id, saved);
    return saved;
  }

  async findPage(criteria: TicketSearchCriteria) {
    this.searches.push(criteria);
    return { items: [...this.tickets.values()], total: this.tickets.size };
  }

  async updateStatus(id: number, status: TicketStatus): Promise<Ticket | null> {
    this.updates.push({ id, status });
    const ticket = this.tickets.get(id);
    return ticket ? { ...ticket, status } : null;
  }
}

describe('TicketsService', () => {
  let repository: FakeTicketsRepository;
  let service: TicketsService;

  beforeEach(() => {
    repository = new FakeTicketsRepository();
    service = new TicketsService(repository);
  });
  it('persists trimmed title and normalized description', async () => {
    const ticket = await service.createTicket(new CreateTicketModel('  חשבונית חסרה ', '   '));
    expect(repository.created).toEqual([{ title: 'חשבונית חסרה', description: null }]);
    expect(ticket.status).toBe('open');
  });

  it.each([
    new CreateTicketModel('ab'),
    new CreateTicketModel('   '),
    new CreateTicketModel('abc', 'x'.repeat(2001)),
    // Values the type forbids can still arrive at runtime; the service checks them itself.
    new CreateTicketModel('abc', null as unknown as string),
    new CreateTicketModel(5 as unknown as string),
  ])('never reaches persistence for invalid input %#', async (model) => {
    await expect(service.createTicket(model)).rejects.toBeInstanceOf(TicketValidationError);
    expect(repository.created).toHaveLength(0);
  });

  it('passes normalized criteria with a fixed page size', async () => {
    const page = await service.listTickets(new ListTicketsModel(3, ' 10% ', 'open'));
    expect(repository.searches).toEqual([{ search: '10%', status: 'open', limit: 10, offset: 20 }]);
    expect(page).toMatchObject({ page: 3, pageSize: 10 });
  });

  it('defaults to page 1 without filters', async () => {
    await service.listTickets(new ListTicketsModel());
    expect(repository.searches).toEqual([{ search: null, status: null, limit: 10, offset: 0 }]);
  });

  it('does not query with an invalid list request', async () => {
    await expect(service.listTickets(new ListTicketsModel(0))).rejects.toBeInstanceOf(TicketValidationError);
    await expect(service.listTickets(new ListTicketsModel('2' as unknown as number))).rejects.toBeInstanceOf(TicketValidationError);
    await expect(service.listTickets(new ListTicketsModel(1, '', 'done' as TicketStatus))).rejects.toBeInstanceOf(TicketValidationError);
    expect(repository.searches).toHaveLength(0);
  });

  it('allows every status transition', async () => {
    await service.createTicket(new CreateTicketModel('abc'));
    for (const status of ['in_progress', 'closed', 'open', 'closed', 'in_progress', 'open'] as const) {
      await expect(service.updateTicketStatus(new UpdateTicketStatusModel(1, status))).resolves.toMatchObject({ id: 1, status });
    }
    expect(repository.updates.at(-1)).toEqual({ id: 1, status: 'open' });
  });

  it('reports missing tickets as not found', async () => {
    await expect(service.updateTicketStatus(new UpdateTicketStatusModel(999, 'closed'))).rejects.toBeInstanceOf(TicketNotFoundError);
  });

  it('rejects invalid ids and statuses before persistence', async () => {
    for (const model of [
      new UpdateTicketStatusModel(0, 'closed'),
      new UpdateTicketStatusModel(1.5, 'closed'),
      new UpdateTicketStatusModel('1' as unknown as number, 'closed'),
      new UpdateTicketStatusModel(Number.MAX_SAFE_INTEGER + 1, 'closed'),
      new UpdateTicketStatusModel(1, 'archived' as TicketStatus),
      new UpdateTicketStatusModel(1, undefined as unknown as TicketStatus),
    ]) {
      await expect(service.updateTicketStatus(model)).rejects.toBeInstanceOf(TicketValidationError);
    }
    expect(repository.updates).toHaveLength(0);
  });
});
