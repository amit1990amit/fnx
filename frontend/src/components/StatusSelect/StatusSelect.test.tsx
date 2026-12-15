import { QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ticketKeys } from '../../hooks/useTickets';
import type { TicketPage } from '../../interfaces/Ticket';
import { deferred, http, HttpResponse, jsonError, makeTicket, renderWithClient, server } from '../../testUtils';
import { StatusSelect } from './StatusSelect';

describe('StatusSelect', () => {
  it('sends the selected status immediately and disables only while pending', async () => {
    const gate = deferred();
    const bodies: unknown[] = [];
    server.use(
      http.patch('/api/tickets/7/status', async ({ request }) => {
        bodies.push(await request.json());
        await gate.promise;
        return HttpResponse.json({ id: 7, title: 'abc', description: null, status: 'closed', created_at: '2026-11-16T10:00:00.000Z' });
      }),
    );
    const user = userEvent.setup();
    const { client } = renderWithClient(<StatusSelect ticketId={7} status="open" />);
    const listKey = ticketKeys.list({ search: '', status: null, page: 1 });
    const openListKey = ticketKeys.list({ search: '', status: 'open', page: 1 });
    client.setQueryData<TicketPage>(listKey, { items: [makeTicket(6), makeTicket(7)], page: 1, pageSize: 10, total: 2 });
    client.setQueryData<TicketPage>(openListKey, { items: [makeTicket(6), makeTicket(7)], page: 1, pageSize: 10, total: 2 });
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });

    await user.selectOptions(select, 'סגורה');
    expect(select).toHaveDisplayValue('סגורה');
    expect(select).toBeDisabled();
    await waitFor(() => expect(bodies).toEqual([{ status: 'closed' }]));

    gate.resolve();
    await waitFor(() => expect(select).toBeEnabled());
    // The saved ticket replaces its row in the cached list, which is then marked for refetch.
    expect(client.getQueryData<TicketPage>(listKey)!.items.map((ticket) => ticket.status)).toEqual(['open', 'closed']);
    expect(client.getQueryState(listKey)!.isInvalidated).toBe(true);
    // The open-only list the ticket left is not patched with a closed row; it is only marked for refetch.
    expect(client.getQueryData<TicketPage>(openListKey)!.items.map((ticket) => ticket.status)).toEqual(['open', 'open']);
    expect(client.getQueryState(openListKey)!.isInvalidated).toBe(true);
  });

  it('restores the previous value and shows an inline error on failure', async () => {
    server.use(http.patch('/api/tickets/7/status', () => jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' })));
    const user = userEvent.setup();
    renderWithClient(<StatusSelect ticketId={7} status="in_progress" />);
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });

    await user.selectOptions(select, 'פתוחה');
    expect(await screen.findByRole('alert')).toHaveTextContent('אירעה שגיאה בלתי צפויה');
    expect(select).toHaveDisplayValue('בטיפול');
    expect(select).toBeEnabled();
    expect(select).toHaveAttribute('aria-describedby', screen.getByRole('alert').id);
  });

  it('clears the error when a new change starts and keeps it cleared after success', async () => {
    let fail = true;
    const gate = deferred();
    server.use(
      http.patch('/api/tickets/7/status', async () => {
        if (fail) return jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' });
        await gate.promise;
        return HttpResponse.json({ id: 7, title: 'abc', description: null, status: 'closed', created_at: '2026-11-16T10:00:00.000Z' });
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<StatusSelect ticketId={7} status="open" />);
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });

    await user.selectOptions(select, 'סגורה');
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    fail = false;
    await user.selectOptions(select, 'סגורה');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(select).not.toHaveAttribute('aria-invalid');

    gate.resolve();
    await waitFor(() => expect(select).toBeEnabled());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps showing the chosen value while pending even if a refresh changes the row', async () => {
    const gate = deferred();
    server.use(
      http.patch('/api/tickets/7/status', async () => {
        await gate.promise;
        return HttpResponse.json({ id: 7, title: 'abc', description: null, status: 'closed', created_at: '2026-11-16T10:00:00.000Z' });
      }),
    );
    const user = userEvent.setup();
    const { rerender, client } = renderWithClient(<StatusSelect ticketId={7} status="open" />);
    const renderWithStatus = (status: 'open' | 'in_progress' | 'closed') =>
      rerender(
        <QueryClientProvider client={client}>
          <StatusSelect ticketId={7} status={status} />
        </QueryClientProvider>,
      );
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });
    await user.selectOptions(select, 'סגורה');

    // Another row's refresh brings a change made elsewhere, then the old value again, while this write still runs.
    renderWithStatus('in_progress');
    expect(select).toHaveDisplayValue('סגורה');
    renderWithStatus('open');
    expect(select).toHaveDisplayValue('סגורה');
    expect(select).toBeDisabled();

    gate.resolve();
    await waitFor(() => expect(select).toBeEnabled());
    renderWithStatus('closed');
    expect(select).toHaveDisplayValue('סגורה');
  });

  it('follows later list values once the write settled', async () => {
    server.use(http.patch('/api/tickets/7/status', () => HttpResponse.json({ id: 7, title: 'abc', description: null, status: 'closed', created_at: '2026-11-16T10:00:00.000Z' })));
    const user = userEvent.setup();
    const { rerender, client } = renderWithClient(<StatusSelect ticketId={7} status="open" />);
    const renderWithStatus = (status: 'open' | 'in_progress' | 'closed') =>
      rerender(
        <QueryClientProvider client={client}>
          <StatusSelect ticketId={7} status={status} />
        </QueryClientProvider>,
      );
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });
    await user.selectOptions(select, 'סגורה');
    await waitFor(() => expect(select).toBeEnabled());

    // The refresh brings the committed value, then a later refresh brings a change made elsewhere.
    renderWithStatus('closed');
    renderWithStatus('in_progress');
    expect(select).toHaveDisplayValue('בטיפול');
    // Someone reopened the ticket: the old choice (open → closed) must not come back.
    renderWithStatus('open');
    expect(select).toHaveDisplayValue('פתוחה');
  });
});
