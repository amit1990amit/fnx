import { useEffect, useRef, useState } from 'react';
import type { TicketPage } from '../interfaces/Ticket';
import type { SearchFilters, TicketListQuery } from '../interfaces/TicketListQuery';
import { useTicketList } from './useTickets';

const INITIAL_QUERY: TicketListQuery = { search: '', status: null, page: 1 };

/** Pages for the filtered total, minimum one for display. The page size comes from the server's response. */
function countPages({ total, pageSize }: TicketPage): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

function sameQuery(a: TicketListQuery, b: TicketListQuery): boolean {
  return a.search === b.search && a.status === b.status && a.page === b.page;
}

/**
 * State of the list screen: the applied query (separate from the search drafts), paging, the
 * empty-page fallback and the reset after creation. The component only renders what this returns.
 */
export function useTicketListView() {
  const [appliedQuery, setAppliedQuery] = useState<TicketListQuery>(INITIAL_QUERY);
  // Changing the key remounts the search bar, clearing its draft inputs.
  const [searchFormKey, setSearchFormKey] = useState(0);
  const ticketList = useTicketList(appliedQuery);

  const currentPageData = ticketList.isPlaceholderData ? undefined : ticketList.data;
  // Unknown until the first response.
  const totalPages = ticketList.data ? countPages(ticketList.data) : null;
  const isLoading = ticketList.isPending || ticketList.isPlaceholderData;

  // A page that became empty (e.g. its last row left the filter) falls back to the preceding page.
  if (currentPageData && currentPageData.items.length === 0 && appliedQuery.page > 1 && !ticketList.isFetching) {
    setAppliedQuery({ ...appliedQuery, page: Math.min(appliedQuery.page - 1, countPages(currentPageData)) });
  }

  // A ref, because resetAfterCreate may run from a callback captured before a newer search was applied.
  const appliedQueryRef = useRef(appliedQuery);
  useEffect(() => {
    appliedQueryRef.current = appliedQuery;
  }, [appliedQuery]);

  const applyQuery = (next: TicketListQuery) => {
    if (sameQuery(next, appliedQueryRef.current)) {
      void ticketList.refetch();
    } else {
      appliedQueryRef.current = next;
      setAppliedQuery(next);
    }
  };

  return {
    searchFormKey,
    page: appliedQuery.page,
    totalPages,
    tickets: currentPageData?.items,
    loading: isLoading,
    error: ticketList.isError ? ticketList.error : null,
    retry: () => void ticketList.refetch(),
    search: (filters: SearchFilters) => applyQuery({ ...filters, page: 1 }),
    previousPage: () => applyQuery({ ...appliedQuery, page: appliedQuery.page - 1 }),
    nextPage: () => applyQuery({ ...appliedQuery, page: appliedQuery.page + 1 }),
    /** Clears draft and applied filters, returns to page 1 and loads fresh data with the new ticket first. */
    resetAfterCreate: () => {
      setSearchFormKey((key) => key + 1);
      applyQuery(INITIAL_QUERY);
    },
  };
}
