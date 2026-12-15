import { keepPreviousData, useMutation, useQuery, useQueryClient, type Query } from '@tanstack/react-query';
import { createTicket, fetchTickets, updateTicketStatus } from '../api/tickets';
import type { CreateTicketRequest, Ticket, TicketPage, UpdateTicketStatusRequest } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';

export const ticketKeys = {
  all: ['tickets'] as const,
  list: (query: TicketListQuery) => ['tickets', 'list', query.search, query.status, query.page] as const,
};

/**
 * Reads one page for the applied query. The AbortSignal is forwarded, so a superseded read is
 * cancelled and its late response or error never reaches the screen.
 */
export function useTicketList(query: TicketListQuery) {
  return useQuery({
    queryKey: ticketKeys.list(query),
    queryFn: ({ signal }) => fetchTickets(query, signal),
    // Keeps the last total for the pager while the next page loads; rows are hidden meanwhile.
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Writes are never retried automatically: a failed or ambiguous write is left to the user. */
export function useCreateTicket() {
  return useMutation({
    mutationFn: (input: CreateTicketRequest) => createTicket(input),
    retry: false,
  });
}

/**
 * After the server commits, the saved ticket is written into every cached list, so its row shows the
 * committed status at once, and the list on screen is refetched for the applied query (rows that left the
 * filter, totals, the empty-page fallback). Both run here and not in a per-call callback, because TanStack
 * Query skips per-call callbacks when the row unmounted while the write was pending.
 */
export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: UpdateTicketStatusRequest) => updateTicketStatus(id, status),
    retry: false,
    onSuccess: (saved: Ticket) => {
      // Patched: the list on screen, so its row shows the committed status until the refetch (which removes it if it
      // left the filter, and keeps it truthful if that refetch fails), and cached lists the ticket still matches.
      // Not patched: a cached status-filtered list it has left, which would otherwise show e.g. a closed row inside
      // "open" when shown again; it refetches then.
      const shouldPatch = (query: Query) => {
        const listStatus = query.queryKey[3];
        return query.isActive() || listStatus === null || listStatus === saved.status;
      };
      queryClient.setQueriesData<TicketPage>({ queryKey: ticketKeys.all, predicate: shouldPatch }, (page) =>
        page && { ...page, items: page.items.map((ticket) => (ticket.id === saved.id ? saved : ticket)) },
      );
      // Not awaited: the selector is released when the write settles, not when the refresh does.
      void queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}

/** Marks every ticket list stale without refetching, before switching to a new applied query. */
export function useMarkTicketListsStale() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ticketKeys.all, refetchType: 'none' });
}
