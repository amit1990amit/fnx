import type { Ticket } from '../interfaces/Ticket';

export interface TicketListProps {
  /** Undefined until the first response arrives. */
  tickets: Ticket[] | undefined;
  loading: boolean;
  error: Error | null;
  page: number;
  totalPages: number | null;
  onRetry: () => void;
  onPrevious: () => void;
  onNext: () => void;
}
