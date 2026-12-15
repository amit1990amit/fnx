import type { Ticket } from '../interfaces/Ticket';

/** Props of the `TicketTable` component. */
export interface TicketTableProps {
  /** The tickets of the current page, in server order. */
  tickets: Ticket[];
}
