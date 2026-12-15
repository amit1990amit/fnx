import { useId, useState } from 'react';
import { errorMessage } from '../../api/httpClient';
import { TICKET_STATUSES, type TicketStatus } from '../../enums/TicketStatus';
import { STATUS_LABELS } from '../../format';
import { useUpdateTicketStatus } from '../../hooks/useTickets';
import styles from './StatusSelect.module.css';
import { TEXTS } from '../../texts';

const UPDATE_FAILED = TEXTS.status.updateFailed;

interface StatusSelectProps {
  ticketId: number;
  status: TicketStatus;
  /** Called after the server committed the change, to refresh the applied view. */
  onStatusChanged: () => void;
}

/**
 * Sends the PATCH immediately on selection. Each row owns its mutation, so pending state and
 * errors are per ticket and concurrent updates on different rows do not interfere.
 */
export function StatusSelect({ ticketId, status, onStatusChanged }: StatusSelectProps) {
  const id = useId();
  const mutation = useUpdateTicketStatus();
  // The chosen value is shown while its PATCH runs, and after it while the list still holds the status it was chosen from.
  const [optimisticChange, setOptimisticChange] = useState<{ from: TicketStatus; to: TicketStatus } | null>(null);
  // Once the write settled and the list moved away from that status, the choice is spent. Dropping it here (React's
  // "adjust state on prop change" pattern) stops it from coming back if the list later returns to that status. Not
  // while pending: another row's refresh can change this row's prop before this row's own write finishes.
  if (optimisticChange !== null && !mutation.isPending && optimisticChange.from !== status) setOptimisticChange(null);
  // Derived from the mutation: mutate() clears it when a new change starts.
  const error = mutation.isError ? errorMessage(mutation.error, UPDATE_FAILED) : null;
  const displayedStatus =
    optimisticChange !== null && (mutation.isPending || optimisticChange.from === status) ? optimisticChange.to : status;

  const handleChange = (nextStatus: TicketStatus) => {
    if (nextStatus === displayedStatus || mutation.isPending) return;
    setOptimisticChange({ from: status, to: nextStatus });
    mutation.mutate(
      { id: ticketId, status: nextStatus },
      {
        onSuccess: () => onStatusChanged(),
        onError: () => setOptimisticChange(null),
      },
    );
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
