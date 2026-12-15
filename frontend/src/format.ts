import type { TicketStatus } from './enums/TicketStatus';
import { TEXTS } from './texts';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: TEXTS.status.open,
  in_progress: TEXTS.status.in_progress,
  closed: TEXTS.status.closed,
};

const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** DD/MM/YYYY in Israel time, independent of the browser's locale and time zone. */
export function formatDate(iso: string): string {
  const parts = dateParts.formatToParts(new Date(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

export function displayDescription(description: string | null): string {
  return description === null || description.trim() === '' ? TEXTS.table.emptyDescription : description;
}
