import type { DataSource } from 'typeorm';
import { TicketEntity } from '../../../entities/TicketEntity';
import { DEMO_TICKETS } from './demoTickets';

export const DEMO_SEED_MARKER = 'demo-tickets-v1';

/**
 * Inserts the demo tickets once. The marker row and the tickets are written in one transaction,
 * so a crash leaves neither, and a restart (or a concurrent instance) never duplicates or resets data.
 * Returns true when the seed was applied by this call.
 */
export async function seedDemoData(dataSource: DataSource): Promise<boolean> {
  return dataSource.transaction(async (manager) => {
    // A plain INSERT on the primary key: a concurrent seeder blocks on the row lock and then sees a duplicate.
    // (ON DUPLICATE KEY UPDATE cannot be used: mysql2 enables FOUND_ROWS, so it reports 1 row either way.)
    try {
      await manager.query('INSERT INTO `seed_markers` (`name`) VALUES (?)', [DEMO_SEED_MARKER]);
    } catch (error) {
      if ((error as { code?: unknown }).code === 'ER_DUP_ENTRY') {
        return false;
      }
      throw error;
    }
    await manager.insert(
      TicketEntity,
      DEMO_TICKETS.map((ticket) => ({
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        createdAt: new Date(ticket.createdAt),
      })),
    );
    return true;
  });
}
