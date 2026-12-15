import type { SearchFilters } from '../interfaces/TicketListQuery';

/** Props of the `TicketSearch` component, the search bar with title text and status filter. */
export interface TicketSearchProps {
  /** Called on submit (button or Enter) with the draft filters to apply; status is null for all statuses. */
  onSearch: (filters: SearchFilters) => void;
}
