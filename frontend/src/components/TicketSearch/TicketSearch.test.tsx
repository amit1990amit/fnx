import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TicketSearch } from './TicketSearch';

describe('TicketSearch', () => {
  it('submits search and status together on click', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TicketSearch onSearch={onSearch} />);
    await user.type(screen.getByLabelText('חיפוש בכותרת'), 'חשבונית');
    await user.selectOptions(screen.getByLabelText('סינון לפי סטטוס'), 'פתוחה');
    expect(onSearch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'חפש' }));
    expect(onSearch).toHaveBeenCalledExactlyOnceWith({ search: 'חשבונית', status: 'open' });
  });

  it('submits on Enter and maps "all statuses" to no status', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TicketSearch onSearch={onSearch} />);
    await user.type(screen.getByLabelText('חיפוש בכותרת'), 'א{Enter}');
    expect(onSearch).toHaveBeenCalledExactlyOnceWith({ search: 'א', status: null });
  });

  it('allows an empty search', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TicketSearch onSearch={onSearch} />);
    await user.click(screen.getByRole('button', { name: 'חפש' }));
    expect(onSearch).toHaveBeenCalledWith({ search: '', status: null });
  });

  it('blocks searches longer than the API limit', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<TicketSearch onSearch={onSearch} />);
    const input = screen.getByLabelText('חיפוש בכותרת');
    await user.click(input);
    await user.paste('א'.repeat(201));
    await user.keyboard('{Enter}');
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('טקסט החיפוש ארוך מדי');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});
