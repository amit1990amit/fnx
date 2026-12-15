import type { TicketsRepository } from '../repositories/TicketsRepository';

export interface AppDependencies {
  ticketsRepository: TicketsRepository;
}
