import type { TicketStatus } from '../models/TicketStatus';

export interface DemoTicket {
  title: string;
  description: string | null;
  status: TicketStatus;
  createdAt: string;
}
