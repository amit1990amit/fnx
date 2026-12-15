import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Ticket } from '../../interfaces/Ticket';
import { makeTicket, renderWithClient } from '../../testUtils';
import { TicketList } from './TicketList';

function setup(state: { tickets?: Ticket[]; loading?: boolean; error?: Error | null }) {
  const onRetry = vi.fn();
  renderWithClient(
    <TicketList
      tickets={state.tickets}
      loading={state.loading ?? false}
      error={state.error ?? null}
      page={1}
      totalPages={1}
      onRetry={onRetry}
      onStatusChanged={vi.fn()}
      onPrevious={vi.fn()}
      onNext={vi.fn()}
    />,
  );
  return { onRetry };
}

describe('TicketList', () => {
  it('shows the loading message', () => {
    setup({ loading: true });
    expect(screen.getByRole('status')).toHaveTextContent('טוען פניות…');
  });

  it('shows the empty message on an empty success', () => {
    setup({ tickets: [] });
    expect(screen.getByRole('status')).toHaveTextContent('לא נמצאו פניות');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('renders the table when there are tickets', () => {
    setup({ tickets: [makeTicket(1)] });
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('פנייה 1')).toBeInTheDocument();
  });

  it('keeps the rows next to the error when a refresh fails', () => {
    setup({ tickets: [makeTicket(1)], error: new Error('refresh failed') });
    expect(screen.getByRole('alert')).toHaveTextContent('טעינת הפניות נכשלה');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByText('לא נמצאו פניות')).toBeNull();
  });

  it('shows a Hebrew fallback and retries on failure, hiding the loading message', async () => {
    const user = userEvent.setup();
    const { onRetry } = setup({ loading: true, error: new Error('raw internal text') });
    expect(screen.getByRole('alert')).toHaveTextContent('טעינת הפניות נכשלה');
    expect(screen.queryByText('raw internal text')).toBeNull();
    expect(screen.queryByText('טוען פניות…')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'נסה שוב' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
