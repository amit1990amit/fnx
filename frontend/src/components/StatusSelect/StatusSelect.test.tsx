import { QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { deferred, http, HttpResponse, jsonError, renderWithClient, server } from '../../testUtils';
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
    const onChanged = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<StatusSelect ticketId={7} status="open" onChanged={onChanged} />);
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });

    await user.selectOptions(select, 'סגורה');
    expect(select).toHaveDisplayValue('סגורה');
    expect(select).toBeDisabled();
    await waitFor(() => expect(bodies).toEqual([{ status: 'closed' }]));

    gate.resolve();
    await waitFor(() => expect(select).toBeEnabled());
    expect(onChanged).toHaveBeenCalledOnce();
    expect(select).toHaveDisplayValue('סגורה');
  });

  it('restores the previous value and shows an inline error on failure', async () => {
    server.use(http.patch('/api/tickets/7/status', () => jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' })));
    const onChanged = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<StatusSelect ticketId={7} status="in_progress" onChanged={onChanged} />);
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });

    await user.selectOptions(select, 'פתוחה');
    expect(await screen.findByRole('alert')).toHaveTextContent('אירעה שגיאה בלתי צפויה');
    expect(select).toHaveDisplayValue('בטיפול');
    expect(select).toBeEnabled();
    expect(select).toHaveAttribute('aria-describedby', screen.getByRole('alert').id);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('keeps the committed value when the list has not refreshed yet', async () => {
    server.use(http.patch('/api/tickets/7/status', () => HttpResponse.json({ id: 7, title: 'abc', description: null, status: 'closed', created_at: '2026-11-16T10:00:00.000Z' })));
    const user = userEvent.setup();
    const { rerender, client } = renderWithClient(<StatusSelect ticketId={7} status="open" onChanged={vi.fn()} />);
    const select = screen.getByRole('combobox', { name: 'סטטוס פנייה 7' });
    await user.selectOptions(select, 'סגורה');
    await waitFor(() => expect(select).toBeEnabled());
    expect(select).toHaveDisplayValue('סגורה');
    // After the list refresh the prop carries the new value.
    rerender(
      <QueryClientProvider client={client}>
        <StatusSelect ticketId={7} status="closed" onChanged={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 7' })).toHaveDisplayValue('סגורה');
  });
});
