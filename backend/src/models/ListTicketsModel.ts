import type { TicketStatus } from './TicketStatus';

/**
 * Input for listing tickets, built by the controller from the request body and passed to the service.
 * Omitted values mean page 1, no search and all statuses; the service validates them.
 */
export class ListTicketsModel {
  constructor(
    public readonly page?: number,
    public readonly search?: string,
    public readonly status?: TicketStatus,
  ) {}
}
