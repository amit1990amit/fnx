import styles from './Pagination.module.css';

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
    <nav className={styles.pagination} aria-label="דפדוף בין עמודים">
      <button type="button" className={styles.button} disabled={disabled || page <= 1} onClick={onPrevious}>
        הקודם
      </button>
      <span aria-live="polite">{totalPages === null ? `עמוד ${page}` : `עמוד ${page} מתוך ${totalPages}`}</span>
      <button type="button" className={styles.button} disabled={disabled || totalPages === null || page >= totalPages} onClick={onNext}>
        הבא
      </button>
    </nav>
  );
}
