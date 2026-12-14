import { EntityManager, type DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TicketEntity } from '../../src/entities/TicketEntity';
import { DEMO_TICKETS } from '../../src/infrastructure/database/seed/demoTickets';
import { DEMO_SEED_MARKER, seedDemoData } from '../../src/infrastructure/database/seed/seedDemoData';
import { LIST_QUERY_MAX_EXECUTION_MS, TypeOrmTicketsRepository } from '../../src/repositories/TypeOrmTicketsRepository';
import { assertDisposableDatabase, countTickets, openTestDatabase, resetTables } from './testDatabase';

let dataSource: DataSource;

beforeAll(async () => {
  dataSource = await openTestDatabase();
});

afterAll(async () => {
  await dataSource?.destroy();
});

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetTables(dataSource);
});

describe('test database guard', () => {
  it('refuses the demo database', () => {
    expect(() => assertDisposableDatabase('service_tickets')).toThrow(/Refusing/);
    expect(() => assertDisposableDatabase('production')).toThrow(/Refusing/);
    expect(() => assertDisposableDatabase('service_tickets_test')).not.toThrow();
  });
});

describe('migrations', () => {
  it('creates the expected table, index and utf8mb4 collation', async () => {
    const columns = (await dataSource.query(
      'SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, IS_NULLABLE AS nullable, COLUMN_DEFAULT AS def FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION',
      ['tickets'],
    )) as Array<{ name: string; type: string; nullable: string; def: string | null }>;
    expect(columns.map((column) => [column.name, column.type, column.nullable])).toEqual([
      ['id', 'int unsigned', 'NO'],
      ['title', 'varchar(100)', 'NO'],
      ['description', 'text', 'YES'],
      ['status', "enum('open','in_progress','closed')", 'NO'],
      ['created_at', 'datetime(3)', 'NO'],
    ]);
    expect(columns.find((column) => column.name === 'status')?.def).toBe('open');

    const index = (await dataSource.query(
      'SELECT COLUMN_NAME AS name FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? ORDER BY SEQ_IN_INDEX',
      ['tickets', 'idx_tickets_created_at_id'],
    )) as Array<{ name: string }>;
    expect(index.map((row) => row.name)).toEqual(['created_at', 'id']);

    const [table] = (await dataSource.query(
      'SELECT TABLE_COLLATION AS collation FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
      ['tickets'],
    )) as Array<{ collation: string }>;
    expect(table?.collation).toBe('utf8mb4_0900_ai_ci');
  });

  it('is a no-op when run again', async () => {
    expect(await dataSource.runMigrations()).toEqual([]);
  });
});

describe('demo seed', () => {
  it('inserts exactly 25 tickets once, even when run twice', async () => {
    expect(await seedDemoData(dataSource)).toBe(true);
    expect(await seedDemoData(dataSource)).toBe(false);
    expect(await countTickets(dataSource)).toBe(25);
    const markers = (await dataSource.query('SELECT name FROM seed_markers')) as Array<{ name: string }>;
    expect(markers).toEqual([{ name: DEMO_SEED_MARKER }]);
  });

  it('covers every status, blank descriptions, a timestamp tie and the assignment examples', () => {
    expect(DEMO_TICKETS).toHaveLength(25);
    expect(new Set(DEMO_TICKETS.map((ticket) => ticket.status))).toEqual(new Set(['open', 'in_progress', 'closed']));
    expect(DEMO_TICKETS.some((ticket) => ticket.description === null)).toBe(true);
    expect(new Set(DEMO_TICKETS.map((ticket) => ticket.createdAt)).size).toBeLessThan(25);
    expect(new Set(DEMO_TICKETS.map((ticket) => ticket.createdAt.slice(0, 10))).size).toBeGreaterThan(10);
    expect(DEMO_TICKETS.every((ticket) => Date.parse(ticket.createdAt) < Date.parse('2026-12-13T00:00:00.000Z'))).toBe(true);
    expect(DEMO_TICKETS.find((ticket) => ticket.title === 'חשבונית חסרה')?.status).toBe('open');
    expect(DEMO_TICKETS.find((ticket) => ticket.title === 'חשבונית כפולה')?.status).toBe('closed');
  });

  it('rolls back the marker when inserting tickets fails, so a retry still seeds', async () => {
    vi.spyOn(EntityManager.prototype, 'insert').mockRejectedValueOnce(new Error('simulated failure'));
    await expect(seedDemoData(dataSource)).rejects.toThrow('simulated failure');
    expect(await countTickets(dataSource)).toBe(0);
    expect(await dataSource.query('SELECT name FROM seed_markers')).toEqual([]);

    vi.restoreAllMocks();
    expect(await seedDemoData(dataSource)).toBe(true);
    expect(await countTickets(dataSource)).toBe(25);
  });
});

describe('TypeOrmTicketsRepository', () => {
  it('maps entities to application tickets', async () => {
    const repository = new TypeOrmTicketsRepository(dataSource);
    const ticket = await repository.create({ title: 'מיפוי ישות', description: null });
    expect(ticket).toEqual({ id: ticket.id, title: 'מיפוי ישות', description: null, status: 'open', createdAt: expect.any(Date) });
    const stored = await dataSource.getRepository(TicketEntity).findOneByOrFail({ id: ticket.id });
    expect(stored.createdAt.getTime()).toBe(ticket.createdAt.getTime());
  });

  it('never changes created_at on status updates', async () => {
    const repository = new TypeOrmTicketsRepository(dataSource);
    const ticket = await repository.create({ title: 'זמן יצירה', description: 'x' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    const updated = await repository.updateStatus(ticket.id, 'closed');
    expect(updated?.createdAt.getTime()).toBe(ticket.createdAt.getTime());
    expect(await repository.updateStatus(999_999, 'closed')).toBeNull();
  });

  it('rejects rows that violate database constraints and stores nothing', async () => {
    const repository = new TypeOrmTicketsRepository(dataSource);
    await expect(repository.create({ title: 'x'.repeat(101), description: null })).rejects.toThrow();
    await expect(repository.create({ title: 'ab', description: null })).rejects.toThrow();
    expect(await countTickets(dataSource)).toBe(0);
  });

  it('bounds both list queries (rows and count) with MAX_EXECUTION_TIME', async () => {
    // A full page is needed: TypeORM skips the count query when it can derive the total from a short page.
    await seedDemoData(dataSource);
    const statements: string[] = [];
    const createQueryRunner = dataSource.createQueryRunner.bind(dataSource);
    vi.spyOn(dataSource, 'createQueryRunner').mockImplementation((mode) => {
      const runner = createQueryRunner(mode);
      const query = runner.query.bind(runner) as (sql: string, ...rest: unknown[]) => Promise<unknown>;
      runner.query = ((sql: string, ...rest: unknown[]) => {
        statements.push(sql);
        return query(sql, ...rest);
      }) as typeof runner.query;
      return runner;
    });

    const page = await new TypeOrmTicketsRepository(dataSource).findPage({ search: null, status: null, limit: 10, offset: 0 });
    expect(page.items).toHaveLength(10);
    expect(page.total).toBe(25);

    const selects = statements.filter((sql) => sql.startsWith('SELECT'));
    expect(selects).toHaveLength(2);
    for (const sql of selects) {
      expect(sql).toContain(`/*+ MAX_EXECUTION_TIME(${LIST_QUERY_MAX_EXECUTION_MS}) */`);
    }
  });
});
