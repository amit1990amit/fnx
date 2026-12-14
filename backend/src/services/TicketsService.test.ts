import { beforeEach, describe, expect, it } from 'vitest';
import { TicketNotFoundError } from '../errors/TicketNotFoundError';
import { TicketValidationError } from '../errors/TicketValidationError';
import type { NewTicket, Ticket, TicketSearchCriteria } from '../models/Ticket';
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
    const ticket = await service.createTicket({ title: '  חשבונית חסרה ', description: '   ' });
    expect(repository.created).toEqual([{ title: 'חשבונית חסרה', description: null }]);
    expect(ticket.status).toBe('open');
  });

  it.each([
    { title: 'ab' },
    { title: '   ' },
    { title: 'abc', description: null },
    { title: 'abc', description: 'x'.repeat(2001) },
  ])('never reaches persistence for invalid input %#', async (input) => {
    await expect(service.createTicket(input)).rejects.toBeInstanceOf(TicketValidationError);
    expect(repository.created).toHaveLength(0);
  });

  it('passes normalized criteria with a fixed page size', async () => {
    const page = await service.listTickets({ page: 3, search: ' 10% ', status: 'open' });
    expect(repository.searches).toEqual([{ search: '10%', status: 'open', limit: 10, offset: 20 }]);
    expect(page).toMatchObject({ page: 3, pageSize: 10 });
  });

  it('does not query with an invalid list request', async () => {
    await expect(service.listTickets({ page: '0' })).rejects.toBeInstanceOf(TicketValidationError);
    await expect(service.listTickets({ status: 'done' })).rejects.toBeInstanceOf(TicketValidationError);
    expect(repository.searches).toHaveLength(0);
  });

  it('allows every status transition', async () => {
    await service.createTicket({ title: 'abc' });
    for (const status of ['in_progress', 'closed', 'open', 'closed', 'in_progress', 'open'] as const) {
      await expect(service.updateTicketStatus('1', status)).resolves.toMatchObject({ id: 1, status });
    }
  });

  it('reports missing tickets as not found', async () => {
    await expect(service.updateTicketStatus('999', 'closed')).rejects.toBeInstanceOf(TicketNotFoundError);
  });

  it('rejects invalid ids and statuses before persistence', async () => {
    await expect(service.updateTicketStatus('0', 'closed')).rejects.toBeInstanceOf(TicketValidationError);
    await expect(service.updateTicketStatus('1e2', 'closed')).rejects.toBeInstanceOf(TicketValidationError);
    await expect(service.updateTicketStatus('1', 'archived')).rejects.toBeInstanceOf(TicketValidationError);
    expect(repository.updates).toHaveLength(0);
  });
});
