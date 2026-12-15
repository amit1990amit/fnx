import type { TicketStatus } from '../enums/TicketStatus';

export interface StatusSelectProps {
  ticketId: number;
  status: TicketStatus;
}
