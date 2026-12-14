import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { errorMessage } from './api/httpClient';
import { PAGE_SIZE, type TicketListQuery } from './api/tickets';
import styles from './App.module.css';
import { CreateTicketForm } from './components/CreateTicketForm/CreateTicketForm';
import { Pagination } from './components/Pagination/Pagination';
import { TicketSearch, type SearchFilters } from './components/TicketSearch/TicketSearch';
import { TicketTable } from './components/TicketTable/TicketTable';
import { ticketKeys, useRefreshTicketLists, useTicketList } from './hooks/useTickets';

const INITIAL_QUERY: TicketListQuery = { search: '', status: null, page: 1 };
const LOAD_FAILED = 'טעינת הפניות נכשלה';

function sameQuery(a: TicketListQuery, b: TicketListQuery): boolean {
  return a.search === b.search && a.status === b.status && a.page === b.page;
}

export function App() {
  const queryClient = useQueryClient();
  const refreshLists = useRefreshTicketLists();
  // The applied query drives the request; the search inputs keep their own draft state.
  const [applied, setApplied] = useState<TicketListQuery>(INITIAL_QUERY);
  const [searchFormKey, setSearchFormKey] = useState(0);
  const list = useTicketList(applied);

  const current = list.isPlaceholderData ? undefined : list.data;
  // From the filtered total reported by the server (minimum one); unknown until the first response.
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / PAGE_SIZE)) : null;
  const loading = list.isPending || list.isPlaceholderData;

  // A page that became empty (e.g. its last row left the filter) falls back to the preceding page.
  if (current && current.items.length === 0 && applied.page > 1 && !list.isFetching) {
    const lastPage = Math.max(1, Math.ceil(current.total / PAGE_SIZE));
    setApplied({ ...applied, page: Math.min(applied.page - 1, lastPage) });
  }

  const applyQuery = (next: TicketListQuery) => {
    if (sameQuery(next, applied)) {
      void list.refetch();
    } else {
      setApplied(next);
    }
  };

  const handleSearch = (filters: SearchFilters) => applyQuery({ ...filters, page: 1 });

  const handleCreated = () => {
    // Clear draft and applied filters, return to page 1 and load fresh data with the new ticket first.
    setSearchFormKey((key) => key + 1);
    void queryClient.invalidateQueries({ queryKey: ticketKeys.all, refetchType: 'none' });
    applyQuery(INITIAL_QUERY);
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>פניות שירות</h1>
        <p className={styles.subtitle}>צפייה, פתיחה ועדכון פניות</p>
      </header>

      <TicketSearch key={searchFormKey} onSearch={handleSearch} />

      <div className={styles.layout}>
        <CreateTicketForm onCreated={handleCreated} />

        <section className={styles.listPanel} aria-label="רשימת פניות">
          {list.isError && (
            <div className={styles.listError} role="alert">
              <p>{errorMessage(list.error, LOAD_FAILED)}</p>
              <button type="button" className={styles.retry} onClick={() => void list.refetch()}>
                נסה שוב
              </button>
            </div>
          )}
          {!list.isError && loading && (
            <p className={styles.message} role="status">
              טוען פניות…
            </p>
          )}
          {current && current.items.length === 0 && !list.isError && (
            <p className={styles.message} role="status">
              לא נמצאו פניות
            </p>
          )}
          {current && current.items.length > 0 && <TicketTable tickets={current.items} onStatusChanged={() => void refreshLists()} />}
          <Pagination
            page={applied.page}
            totalPages={totalPages}
            disabled={loading}
            onPrevious={() => applyQuery({ ...applied, page: applied.page - 1 })}
            onNext={() => applyQuery({ ...applied, page: applied.page + 1 })}
          />
        </section>
      </div>
    </main>
  );
}
