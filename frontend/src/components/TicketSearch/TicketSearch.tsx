import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { TICKET_STATUSES, type TicketStatus } from '../../enums/TicketStatus';
import type { SearchFilters } from '../../interfaces/TicketListQuery';
import { STATUS_LABELS } from '../../format';
import { validateSearch } from '../../validation/searchForm';
import styles from './TicketSearch.module.css';
import { TEXTS } from '../../texts';

interface TicketSearchProps {
  onSearch: (filters: SearchFilters) => void;
}

/** Draft inputs stay local; nothing is requested until the search button or Enter. */
export function TicketSearch({ onSearch }: TicketSearchProps) {
  const id = useId();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [error, setError] = useState<string | null>(null);

  // Clears the error only once the edited value is valid again.
  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    if (error && !validateSearch(event.target.value)) setError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
          {TEXTS.search.label}
        </label>
        <input
          id={`${id}-search`}
          type="search"
          className={styles.input}
          placeholder={TEXTS.search.placeholder}
          value={search}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={handleSearchChange}
        />
        {error && (
          <p id={`${id}-error`} className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
      <label htmlFor={`${id}-status`} className="visually-hidden">
        {TEXTS.search.statusLabel}
      </label>
      <select
        id={`${id}-status`}
        className={styles.select}
        value={status}
        onChange={(event) => setStatus(event.target.value as TicketStatus | '')}
      >
        <option value="">{TEXTS.search.allStatuses}</option>
        {TICKET_STATUSES.map((value) => (
          <option key={value} value={value}>
            {STATUS_LABELS[value]}
          </option>
        ))}
      </select>
      <button type="submit" className={styles.button}>
        {TEXTS.search.submit}
      </button>
    </form>
  );
}
