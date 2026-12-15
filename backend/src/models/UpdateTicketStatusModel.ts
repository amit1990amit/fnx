import type { TicketStatus } from './TicketStatus';

/**
 * Input for changing a ticket status, built by the controller from the request body and passed to the service.
 * The service validates both values before any database access.
 */
export class UpdateTicketStatusModel {
  constructor(
    public readonly id: number,
    public readonly status: TicketStatus,
  ) {}
}
