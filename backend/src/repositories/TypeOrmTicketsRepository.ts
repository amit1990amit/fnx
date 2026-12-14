import type { DataSource } from 'typeorm';
import type { NewTicket, Ticket, TicketSearchCriteria } from '../models/Ticket';
import { DEFAULT_TICKET_STATUS, type TicketStatus } from '../models/TicketStatus';
import type { TicketsRepository } from './TicketsRepository';
import { TicketEntity } from '../entities/TicketEntity';

const LIKE_ESCAPE = '!';

/** MySQL aborts a list query (rows and count) that runs longer than this, instead of letting it hold a connection. */
export const LIST_QUERY_MAX_EXECUTION_MS = 5_000;

/** Escapes LIKE wildcards so the search text is matched literally. Backslash is literal because '!' is the escape character. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, (char) => `${LIKE_ESCAPE}${char}`);
}

function toTicket(entity: TicketEntity): Ticket {
  return {
    id: entity.id,
    title: entity.title,
    description: entity.description,
    status: entity.status,
    createdAt: entity.createdAt,
  };
}

export class TypeOrmTicketsRepository implements TicketsRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(ticket: NewTicket): Promise<Ticket> {
    return this.dataSource.transaction(async (manager) => {
      // created_at is omitted: the column default UTC_TIMESTAMP(3) is the single source of creation time.
      const result = await manager.insert(TicketEntity, {
        title: ticket.title,
        description: ticket.description,
        status: DEFAULT_TICKET_STATUS,
      });
      const id = (result.identifiers[0] as { id?: number } | undefined)?.id;
      if (typeof id !== 'number') {
        throw new Error('Insert did not return a ticket id');
      }
      return toTicket(await manager.findOneByOrFail(TicketEntity, { id }));
    });
  }

  async findPage(criteria: TicketSearchCriteria): Promise<{ items: Ticket[]; total: number }> {
    const query = this.dataSource
      .getRepository(TicketEntity)
      .createQueryBuilder('ticket')
      .maxExecutionTime(LIST_QUERY_MAX_EXECUTION_MS);
    if (criteria.search !== null) {
      query.andWhere(`ticket.title LIKE :pattern ESCAPE '${LIKE_ESCAPE}'`, {
        pattern: `%${escapeLikePattern(criteria.search)}%`,
      });
    }
    if (criteria.status !== null) {
      query.andWhere('ticket.status = :status', { status: criteria.status });
    }
    query
      .orderBy('ticket.createdAt', 'DESC')
      .addOrderBy('ticket.id', 'DESC')
      .limit(criteria.limit)
      .offset(criteria.offset);

    // getManyAndCount reuses the same WHERE clause for the count and ignores ORDER/LIMIT there.
    const [rows, total] = await query.getManyAndCount();
    return { items: rows.map(toTicket), total };
  }

  async updateStatus(id: number, status: TicketStatus): Promise<Ticket | null> {
    return this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(TicketEntity, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existing) {
        return null;
      }
      await manager.update(TicketEntity, { id }, { status });
      return toTicket({ ...existing, status });
    });
  }
}
