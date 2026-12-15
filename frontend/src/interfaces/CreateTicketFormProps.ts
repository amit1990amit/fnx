import type { Ticket } from '../interfaces/Ticket';

/** Props of the `CreateTicketForm` component (the "פנייה חדשה" panel). */
export interface CreateTicketFormProps {
  /** Called once with the saved ticket after the server confirmed the creation. */
  onCreated: (ticket: Ticket) => void;
}
