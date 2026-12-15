import type { Ticket } from '../interfaces/Ticket';

export interface CreateTicketFormProps {
  onCreated: (ticket: Ticket) => void;
}
