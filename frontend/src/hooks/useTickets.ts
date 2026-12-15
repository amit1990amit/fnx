import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTicket, fetchTickets, updateTicketStatus } from '../api/tickets';
import type { CreateTicketRequest, UpdateTicketStatusRequest } from '../interfaces/Ticket';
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

export function useUpdateTicketStatus() {
  return useMutation({
    mutationFn: ({ id, status }: UpdateTicketStatusRequest) => updateTicketStatus(id, status),
    retry: false,
  });
}

/** Marks every ticket list stale and refetches the one on screen, using whatever query is applied now. */
export function useRefreshTicketLists() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ticketKeys.all });
}

/** Marks every ticket list stale without refetching, before switching to a new applied query. */
export function useMarkTicketListsStale() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ticketKeys.all, refetchType: 'none' });
}
