import { useId } from 'react';
import { errorMessage } from '../../functions/apiErrors';
import { TICKET_STATUSES, type TicketStatus } from '../../enums/TicketStatus';
import { STATUS_LABELS } from '../../format';
import { useUpdateTicketStatus } from '../../hooks/useTickets';
import styles from './StatusSelect.module.css';
import { TEXTS } from '../../lang/heb';
import type { StatusSelectProps } from '../../interfaces/StatusSelectProps';

const UPDATE_FAILED = TEXTS.status.updateFailed;

/**
 * Sends the PATCH immediately on selection. Each row owns its mutation, so pending state and
 * errors are per ticket and concurrent updates on different rows do not interfere.
 */
export function StatusSelect({ ticketId, status }: StatusSelectProps) {
  const id = useId();
  const mutation = useUpdateTicketStatus();
  const error = mutation.isError ? errorMessage(mutation.error, UPDATE_FAILED) : null;
  // While the PATCH runs the chosen value is shown. Afterwards the list holds the saved ticket (the hook writes it
  // into the cache), and a failed write simply falls back to the list value.
  const displayedStatus = mutation.isPending ? mutation.variables.status : status;

  const handleChange = (nextStatus: TicketStatus) => {
    if (nextStatus === displayedStatus || mutation.isPending) return;
    mutation.mutate({ id: ticketId, status: nextStatus });
  };

  return (
    <div className={styles.wrapper}>
      <select
        className={styles.select}
        aria-label={TEXTS.status.selectLabel(ticketId)}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        aria-busy={mutation.isPending || undefined}
        value={displayedStatus}
        disabled={mutation.isPending}
        onChange={(event) => handleChange(event.target.value as TicketStatus)}
      >
        {TICKET_STATUSES.map((value) => (
          <option key={value} value={value}>
            {STATUS_LABELS[value]}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
