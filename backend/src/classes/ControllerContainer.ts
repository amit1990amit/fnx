import type { IocContainer, ServiceIdentifier } from '@tsoa/runtime';
import type { ControllerFactory } from '../types/di';

/** tsoa container adapter: resolves a controller through its registered factory and fails clearly otherwise. */
export class ControllerContainer implements IocContainer {
  constructor(private readonly getRegistrations: () => ReadonlyMap<unknown, ControllerFactory> | null) {}

  get<T>(controller: ServiceIdentifier<T>): T;
  get<T>(controller: ServiceIdentifier<T>): Promise<T>;
  get<T>(controller: ServiceIdentifier<T>): T {
    const registrations = this.getRegistrations();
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
