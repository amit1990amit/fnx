import styles from './TicketList.module.css';
import { errorMessage } from '../../api/httpClient';
import type { Ticket } from '../../interfaces/Ticket';
import { TEXTS } from '../../texts';
import { ErrorMessage } from '../ErrorMessage/ErrorMessage';
import { Pagination } from '../Pagination/Pagination';
import { TicketTable } from '../TicketTable/TicketTable';

interface TicketListProps {
  /** Undefined until the first response arrives. */
  tickets: Ticket[] | undefined;
  loading: boolean;
  error: Error | null;
  page: number;
  totalPages: number | null;
  onRetry: () => void;
  onStatusChanged: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

/** The list panel: load/empty/error feedback, the ticket table and paging. */
export function TicketList({
  tickets,
  loading,
  error,
  page,
  totalPages,
  onRetry,
  onStatusChanged,
  onPrevious,
  onNext,
}: TicketListProps) {
  const hasError = error !== null;
  const isLoading = !hasError && loading;
  const isEmpty = !hasError && !loading && tickets?.length === 0;
  // Not gated on the error: after a committed write whose refresh failed, the rows stay next to the error.
  const hasTickets = tickets !== undefined && tickets.length > 0;

  return (
    <section className={styles.listPanel} aria-label={TEXTS.list.label}>
      {hasError && <ErrorMessage message={errorMessage(error, TEXTS.list.loadFailed)} onRetry={onRetry} />}
      {isLoading && (
        <p className={styles.message} role="status">
          {TEXTS.list.loading}
        </p>
      )}
      {isEmpty && (
        <p className={styles.message} role="status">
          {TEXTS.list.empty}
        </p>
      )}
      {hasTickets && <TicketTable tickets={tickets} onStatusChanged={onStatusChanged} />}
      <Pagination page={page} totalPages={totalPages} disabled={loading} onPrevious={onPrevious} onNext={onNext} />
    </section>
  );
}
