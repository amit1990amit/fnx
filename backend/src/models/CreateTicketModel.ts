/**
 * Input for creating a ticket, built by the controller from the request body and passed to the service.
 * Holds raw values; the service trims, validates and normalizes them.
 */
export class CreateTicketModel {
  constructor(
    public readonly title: string,
    public readonly description?: string,
  ) {}
}
