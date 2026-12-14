import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

function setup(page: number, totalPages: number | null, disabled = false) {
  const onPrevious = vi.fn();
  const onNext = vi.fn();
  render(<Pagination page={page} totalPages={totalPages} disabled={disabled} onPrevious={onPrevious} onNext={onNext} />);
  return { onPrevious, onNext };
}

describe('Pagination', () => {
  it('shows live page numbers', () => {
    setup(2, 3);
    expect(screen.getByText('עמוד 2 מתוך 3')).toBeInTheDocument();
  });

  it('disables previous on the first page and next on the last', () => {
    setup(1, 1);
    expect(screen.getByRole('button', { name: 'הקודם' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'הבא' })).toBeDisabled();
  });

  it('calls the matching handler', async () => {
    const user = userEvent.setup();
    const { onPrevious, onNext } = setup(2, 3);
    await user.click(screen.getByRole('button', { name: 'הקודם' }));
    await user.click(screen.getByRole('button', { name: 'הבא' }));
    expect(onPrevious).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('shows only the page number until the total is known', () => {
    setup(1, null);
    expect(screen.getByText('עמוד 1')).toBeInTheDocument();
    expect(screen.queryByText(/מתוך/)).toBeNull();
    expect(screen.getByRole('button', { name: 'הבא' })).toBeDisabled();
  });

  it('disables both while loading', () => {
    setup(2, 3, true);
    expect(screen.getByRole('button', { name: 'הקודם' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'הבא' })).toBeDisabled();
  });
});
