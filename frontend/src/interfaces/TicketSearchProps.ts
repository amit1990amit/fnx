import type { SearchFilters } from '../interfaces/TicketListQuery';

export interface TicketSearchProps {
  onSearch: (filters: SearchFilters) => void;
}
