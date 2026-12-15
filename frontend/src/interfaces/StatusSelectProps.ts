import type { TicketStatus } from '../enums/TicketStatus';

/** Props of the `StatusSelect` component, the per-row status selector that saves on change. */
export interface StatusSelectProps {
  /** The ticket to update; also part of the selector's accessible name. */
  ticketId: number;
  /** The ticket's saved status, shown whenever no update is pending. */
  status: TicketStatus;
}
