import { errorMessage } from './api/httpClient';
import styles from './App.module.css';
import { CreateTicketForm } from './components/CreateTicketForm/CreateTicketForm';
import { Pagination } from './components/Pagination/Pagination';
import { TicketSearch } from './components/TicketSearch/TicketSearch';
import { TicketTable } from './components/TicketTable/TicketTable';
import { useTicketListView } from './hooks/useTicketListView';
import { TEXTS } from './texts';

export function App() {
  const view = useTicketListView();
  const isEmpty = view.tickets !== undefined && view.tickets.length === 0;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{TEXTS.app.title}</h1>
        <p className={styles.subtitle}>{TEXTS.app.subtitle}</p>
      </header>

      <TicketSearch key={view.searchFormKey} onSearch={view.search} />

      <div className={styles.layout}>
        <CreateTicketForm onCreated={view.resetAfterCreate} />

        <section className={styles.listPanel} aria-label={TEXTS.list.label}>
          {view.error !== null && (
            <div className={styles.listError} role="alert">
              <p>{errorMessage(view.error, TEXTS.list.loadFailed)}</p>
              <button type="button" className={styles.retry} onClick={view.retry}>
                {TEXTS.list.retry}
              </button>
            </div>
          )}
          {view.error === null && view.loading && (
            <p className={styles.message} role="status">
              {TEXTS.list.loading}
            </p>
          )}
          {view.error === null && isEmpty && (
            <p className={styles.message} role="status">
              {TEXTS.list.empty}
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
