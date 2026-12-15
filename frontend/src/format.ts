import type { TicketStatus } from './enums/TicketStatus';
import { TEXTS } from './lang/heb';

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: TEXTS.status.open,
  in_progress: TEXTS.status.in_progress,
  closed: TEXTS.status.closed,
};
