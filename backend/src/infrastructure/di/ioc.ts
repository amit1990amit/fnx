import type { IocContainer, ServiceIdentifier } from '@tsoa/runtime';
import type { DataSource } from 'typeorm';
import { TicketsController } from '../../controllers/TicketsController';
import { TypeOrmTicketsRepository } from '../../repositories/TypeOrmTicketsRepository';
import type { TicketsRepository } from '../../repositories/TicketsRepository';
import { TicketsService } from '../../services/TicketsService';

export interface AppDependencies {
  ticketsRepository: TicketsRepository;
}

type ControllerFactory = () => object;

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

class ControllerContainer implements IocContainer {
  get<T>(controller: ServiceIdentifier<T>): T;
  get<T>(controller: ServiceIdentifier<T>): Promise<T>;
  get<T>(controller: ServiceIdentifier<T>): T {
    if (registrations === null) {
      throw new Error('IoC container used before configureContainer() was called');
    }
    const factory = registrations.get(controller);
    if (!factory) {
      const name = typeof controller === 'function' ? controller.name : String(controller);
      throw new Error(`No IoC registration for "${name}"`);
    }
    return factory() as T;
  }
}

export const iocContainer: IocContainer = new ControllerContainer();
