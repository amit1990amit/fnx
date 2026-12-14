import { useId, useState, type FormEvent } from 'react';
import { TICKET_STATUSES, type TicketStatus } from '../../api/tickets';
import { STATUS_LABELS } from '../../format';
import { validateSearch } from '../../validation/searchForm';
import styles from './TicketSearch.module.css';

export interface SearchFilters {
  search: string;
  status: TicketStatus | null;
}

interface TicketSearchProps {
  onSearch: (filters: SearchFilters) => void;
}

/** Draft inputs stay local; nothing is requested until "חפש" or Enter. */
export function TicketSearch({ onSearch }: TicketSearchProps) {
  const id = useId();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const message = validateSearch(search);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    onSearch({ search, status: status === '' ? null : status });
  };

  return (
    <form role="search" className={styles.bar} onSubmit={handleSubmit} noValidate>
      <div className={styles.searchField}>
        <label htmlFor={`${id}-search`} className="visually-hidden">
          חיפוש בכותרת
        </label>
        <input
          id={`${id}-search`}
          type="search"
          className={styles.input}
          placeholder="חיפוש בכותרת"
          value={search}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setSearch(event.target.value);
            if (error && !validateSearch(event.target.value)) setError(null);
          }}
        />
        {error && (
          <p id={`${id}-error`} className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
      <label htmlFor={`${id}-status`} className="visually-hidden">
        סינון לפי סטטוס
      </label>
      <select
        id={`${id}-status`}
        className={styles.select}
        value={status}
        onChange={(event) => setStatus(event.target.value as TicketStatus | '')}
      >
        <option value="">כל הסטטוסים</option>
        {TICKET_STATUSES.map((value) => (
          <option key={value} value={value}>
            {STATUS_LABELS[value]}
          </option>
        ))}
      </select>
      <button type="submit" className={styles.button}>
        חפש
      </button>
    </form>
  );
}
