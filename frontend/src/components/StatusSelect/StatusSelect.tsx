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
  onChanged: () => void;
}

/**
 * Sends the PATCH immediately on selection. Each row owns its mutation, so pending state and
 * errors are per ticket and concurrent updates on different rows do not interfere.
 */
export function StatusSelect({ ticketId, status, onChanged }: StatusSelectProps) {
  const id = useId();
  const mutation = useUpdateTicketStatus();
  // The chosen value is shown while the list still holds the status it was chosen from.
  const [choice, setChoice] = useState<{ from: TicketStatus; to: TicketStatus } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shown = choice !== null && choice.from === status ? choice.to : status;

  const handleChange = (next: TicketStatus) => {
    if (next === shown || mutation.isPending) return;
    setChoice({ from: status, to: next });
    setError(null);
    mutation.mutate(
      { id: ticketId, status: next },
      {
        onSuccess: () => onChanged(),
        onError: (failure) => {
          setChoice(null);
          setError(errorMessage(failure, UPDATE_FAILED));
        },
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
        value={shown}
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
