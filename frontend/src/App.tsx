import { errorMessage } from './api/httpClient';
import styles from './App.module.css';
import { CreateTicketForm } from './components/CreateTicketForm/CreateTicketForm';
import { Pagination } from './components/Pagination/Pagination';
import { TicketSearch } from './components/TicketSearch/TicketSearch';
import { TicketTable } from './components/TicketTable/TicketTable';
import { useTicketListView } from './hooks/useTicketListView';

const LOAD_FAILED = 'טעינת הפניות נכשלה';

export function App() {
  const view = useTicketListView();
  const isEmpty = view.tickets !== undefined && view.tickets.length === 0;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>פניות שירות</h1>
        <p className={styles.subtitle}>צפייה, פתיחה ועדכון פניות</p>
      </header>

      <TicketSearch key={view.searchFormKey} onSearch={view.search} />

      <div className={styles.layout}>
        <CreateTicketForm onCreated={view.resetAfterCreate} />

        <section className={styles.listPanel} aria-label="רשימת פניות">
          {view.error !== null && (
            <div className={styles.listError} role="alert">
              <p>{errorMessage(view.error, LOAD_FAILED)}</p>
              <button type="button" className={styles.retry} onClick={view.retry}>
                נסה שוב
              </button>
            </div>
          )}
          {view.error === null && view.loading && (
            <p className={styles.message} role="status">
              טוען פניות…
            </p>
          )}
          {view.error === null && isEmpty && (
            <p className={styles.message} role="status">
              לא נמצאו פניות
            </p>
          )}
          {view.tickets && view.tickets.length > 0 && <TicketTable tickets={view.tickets} onStatusChanged={view.refresh} />}
          <Pagination
            page={view.page}
            totalPages={view.totalPages}
            disabled={view.loading}
            onPrevious={view.previousPage}
            onNext={view.nextPage}
          />
        </section>
      </div>
    </main>
  );
}
