import type { TicketStatus } from './enums/TicketStatus';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'פתוחה',
  in_progress: 'בטיפול',
  closed: 'סגורה',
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
  return description === null || description.trim() === '' ? '—' : description;
}
