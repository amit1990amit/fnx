import styles from './Pagination.module.css';
import { TEXTS } from '../../texts';

interface PaginationProps {
  page: number;
  /** Null until the first response tells how many pages exist. */
  totalPages: number | null;
  disabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function Pagination({ page, totalPages, disabled, onPrevious, onNext }: PaginationProps) {
  return (
    <nav className={styles.pagination} aria-label={TEXTS.pagination.label}>
      <button type="button" className={styles.button} disabled={disabled || page <= 1} onClick={onPrevious}>
        {TEXTS.pagination.previous}
      </button>
      <span aria-live="polite">{totalPages === null ? TEXTS.pagination.page(page) : TEXTS.pagination.pageOf(page, totalPages)}</span>
      <button type="button" className={styles.button} disabled={disabled || totalPages === null || page >= totalPages} onClick={onNext}>
        {TEXTS.pagination.next}
      </button>
    </nav>
  );
}
