import type { Ticket } from '../interfaces/Ticket';

/** Props of the `TicketList` component, the list panel with its states, table and paging. */
export interface TicketListProps {
  /** Undefined until the first response arrives. */
  tickets: Ticket[] | undefined;
  /** True while the applied page is being fetched. */
  loading: boolean;
  /** The failure of the last list request, or null when it succeeded. */
  error: Error | null;
  /** The current applied page, starting at 1. */
  page: number;
  /** Null until the first response tells how many pages exist. */
  totalPages: number | null;
  /** Repeats the failed list request with the applied query. */
  onRetry: () => void;
  /** Called when the previous page is requested. */
  onPrevious: () => void;
  /** Called when the next page is requested. */
  onNext: () => void;
}
