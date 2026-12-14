import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeTicket, renderWithClient } from '../../testUtils';
import { TicketTable } from './TicketTable';

describe('TicketTable', () => {
  const tickets = [
    makeTicket(104, { title: 'חשבונית חסרה', description: null, created_at: '2026-11-16T10:00:00.000Z' }),
    makeTicket(103, { title: 'משלוח מתעכב', description: '   ', status: 'in_progress' }),
    makeTicket(102, { title: 'כותרת ארוכה מאוד '.repeat(6), description: 'מבקש לעדכן את כתובת המשלוח', status: 'closed' }),
  ];

  it('renders columns in RTL order', () => {
    renderWithClient(<TicketTable tickets={tickets} onStatusChanged={vi.fn()} />);
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['מספר', 'כותרת', 'תאריך יצירה', 'סטטוס']);
  });

  it('shows id, title with description, date and status', () => {
    renderWithClient(<TicketTable tickets={tickets} onStatusChanged={vi.fn()} />);
    const [, first, second, third] = screen.getAllByRole('row');
    const cells = within(first!).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('104');
    expect(cells[1]).toHaveTextContent('חשבונית חסרה—');
    expect(cells[2]).toHaveTextContent('16/11/2026');
    expect(within(second!).getAllByRole('cell')[1]).toHaveTextContent('—');
    expect(within(third!).getAllByRole('cell')[1]).toHaveTextContent('מבקש לעדכן את כתובת המשלוח');
  });

  it('gives every status selector a distinct accessible name', () => {
    renderWithClient(<TicketTable tickets={tickets} onStatusChanged={vi.fn()} />);
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 104' })).toHaveDisplayValue('פתוחה');
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 103' })).toHaveDisplayValue('בטיפול');
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 102' })).toHaveDisplayValue('סגורה');
  });

  it('renders text as plain text, never HTML', () => {
    renderWithClient(<TicketTable tickets={[makeTicket(1, { title: '<img src=x onerror=alert(1)>' })]} onStatusChanged={vi.fn()} />);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });
});
