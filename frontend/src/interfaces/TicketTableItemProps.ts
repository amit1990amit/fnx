import type { Ticket } from '../interfaces/Ticket';

/** Props of `TicketTableItem`, one row of `TicketTable`. */
export interface TicketTableItemProps {
  /** The ticket shown in the row. */
  ticket: Ticket;
}
