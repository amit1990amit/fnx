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
 * On success: put the saved ticket into the cached lists, then refetch the list on screen.
 * This runs in the hook, not in mutate()'s callbacks, which TanStack Query skips if the row has unmounted.
 */
export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: UpdateTicketStatusRequest) => updateTicketStatus(id, status),
    retry: false,
    onSuccess: (saved: Ticket) => {
      // Patch the list on screen and cached lists the ticket still matches; skip cached lists filtered to another status.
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
