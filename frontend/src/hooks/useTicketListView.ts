import { useEffect, useRef, useState } from 'react';
import type { TicketPage } from '../interfaces/Ticket';
import type { SearchFilters, TicketListQuery } from '../interfaces/TicketListQuery';
import { useMarkTicketListsStale, useTicketList } from './useTickets';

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
  const markListsStale = useMarkTicketListsStale();
  const [applied, setApplied] = useState<TicketListQuery>(INITIAL_QUERY);
  // Changing the key remounts the search bar, clearing its draft inputs.
  const [searchFormKey, setSearchFormKey] = useState(0);
  const list = useTicketList(applied);

  const current = list.isPlaceholderData ? undefined : list.data;
  // Unknown until the first response.
  const totalPages = list.data ? countPages(list.data) : null;
  const loading = list.isPending || list.isPlaceholderData;

  // A page that became empty (e.g. its last row left the filter) falls back to the preceding page.
  if (current && current.items.length === 0 && applied.page > 1 && !list.isFetching) {
    setApplied({ ...applied, page: Math.min(applied.page - 1, countPages(current)) });
  }

  // Why a ref and not just `applied`: resetAfterCreate runs from the create mutation's onSuccess, a
  // callback captured when the user clicked the create button. If the user searched while the create was
  // pending, that callback's `applied` is the old, unfiltered query, so comparing against it made
  // sameQuery() return true and only refetch the list that was filtered in the meantime. The
  // filters stayed applied while the search box was cleared. The ref always holds the query on screen.
  const appliedRef = useRef(applied);
  useEffect(() => {
    appliedRef.current = applied;
  }, [applied]);

  const applyQuery = (next: TicketListQuery) => {
    if (sameQuery(next, appliedRef.current)) {
      void list.refetch();
    } else {
      appliedRef.current = next;
      setApplied(next);
    }
  };

  return {
    searchFormKey,
    page: applied.page,
    totalPages,
    tickets: current?.items,
    loading,
    // Hidden while a refetch runs (e.g. after "נסה שוב"), so a retry is visibly in progress. Without data TanStack
    // Query already returns to pending (loading); with data the rows stay and only the stale error goes.
    error: list.isError && !list.isFetching ? list.error : null,
    retry: () => void list.refetch(),
    search: (filters: SearchFilters) => applyQuery({ ...filters, page: 1 }),
    previousPage: () => applyQuery({ ...applied, page: applied.page - 1 }),
    nextPage: () => applyQuery({ ...applied, page: applied.page + 1 }),
    /** Clears draft and applied filters, returns to page 1 and loads fresh data with the new ticket first. */
    resetAfterCreate: () => {
      setSearchFormKey((key) => key + 1);
      void markListsStale();
      applyQuery(INITIAL_QUERY);
    },
  };
}
