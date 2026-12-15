import type { TicketEntity } from '../entities/TicketEntity';
import type { Ticket } from '../models/Ticket';

/** Copies a table row into the application model, so TypeORM entities never leave the repository. */
export function toTicket(entity: TicketEntity): Ticket {
  return {
    id: entity.id,
    title: entity.title,
    description: entity.description,
    status: entity.status,
    createdAt: entity.createdAt,
  };
}
