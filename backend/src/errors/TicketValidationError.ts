import type { TicketFieldErrors } from '../types/ticketFields';

/** Business validation failure. Messages are safe, user-facing Hebrew text. */
export class TicketValidationError extends Error {
  public readonly fieldErrors: TicketFieldErrors;

  constructor(fieldErrors: TicketFieldErrors) {
    super('Ticket validation failed');
    this.name = 'TicketValidationError';
    this.fieldErrors = fieldErrors;
  }
}
