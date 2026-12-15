import type { IocContainer } from '@tsoa/runtime';
import type { DataSource } from 'typeorm';
import { TicketsController } from '../../controllers/TicketsController';
import { TypeOrmTicketsRepository } from '../../repositories/TypeOrmTicketsRepository';
import { TicketsService } from '../../services/TicketsService';
import type { AppDependencies } from '../../interfaces/AppDependencies';
import type { ControllerFactory } from '../../types/di';
import { ControllerContainer } from '../../classes/ControllerContainer';

let registrations: ReadonlyMap<unknown, ControllerFactory> | null = null;

/** Default production wiring: one repository per DataSource. */
export function createDependencies(dataSource: DataSource): AppDependencies {
  return { ticketsRepository: new TypeOrmTicketsRepository(dataSource) };
}

/**
 * Composition root. Stateless service and repository are shared; a fresh controller is
 * created per request because tsoa controllers keep mutable status and headers.
 */
export function configureContainer(dependencies: AppDependencies): void {
  const ticketsService = new TicketsService(dependencies.ticketsRepository);
  registrations = new Map<unknown, ControllerFactory>([
    [TicketsController, () => new TicketsController(ticketsService)],
  ]);
}

export const iocContainer: IocContainer = new ControllerContainer(() => registrations);
