import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { createTicket, fetchTickets, updateTicketStatus } from '../api/tickets';
import type { Ticket, TicketPage, UpdateTicketStatusRequest } from '../interfaces/Ticket';
import type { TicketListQuery } from '../interfaces/TicketListQuery';

type TicketListKey = readonly ['tickets', 'list', TicketListQuery];

export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => ['tickets', 'list'] as const,
  // The fields are copied so that no extra property of the caller's object can end up in the key.
  list: ({ search, status, page }: TicketListQuery): TicketListKey => ['tickets', 'list', { search, status, page }],
};

/** The list query a cached key was built from, read by name rather than by position. */
function listQueryOf(queryKey: QueryKey): TicketListQuery {
  return (queryKey as TicketListKey)[2];
}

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
    // The error and its retry button are shown at once; the user decides whether to repeat the read.
    retry: false,
  });
}

/**
 * Writes are never retried automatically: a failed or ambiguous write is left to the user.
 * On success, cached lists that are not on screen are dropped: a new ticket shifts every one of them,
 * and switching back to one would otherwise show its old rows as current until the refetch returns.
 * The list on screen is kept; the caller moves to the page that should show the new ticket.
 */
export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTicket,
    retry: false,
    onSuccess: () => queryClient.removeQueries({ queryKey: ticketKeys.lists(), type: 'inactive' }),
  });
}

/**
 * On success: put the saved ticket into the cached lists, then refetch the list on screen.
 * The patch makes the selector show the committed value at once, and keeps it shown if the refresh fails.
 * This runs in the hook, not in mutate()'s callbacks, which TanStack Query skips if the row has unmounted.
 */
export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: UpdateTicketStatusRequest) => updateTicketStatus(id, status),
    retry: false,
    onSuccess: (saved: Ticket) => {
      // Patch the list on screen and cached lists the ticket still matches; skip cached lists filtered to another status.
      queryClient.setQueriesData<TicketPage>(
        {
          queryKey: ticketKeys.lists(),
          predicate: (query) => {
            const { status } = listQueryOf(query.queryKey);
            return query.isActive() || status === null || status === saved.status;
          },
        },
        (page) => page && { ...page, items: page.items.map((ticket) => (ticket.id === saved.id ? saved : ticket)) },
      );
      // Not awaited: the selector is released when the write settles, not when the refresh does.
      void queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
}
