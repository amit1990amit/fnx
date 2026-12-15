import styles from './App.module.css';
import { CreateTicketForm } from './components/CreateTicketForm/CreateTicketForm';
import { PageHeader } from './components/PageHeader/PageHeader';
import { TicketList } from './components/TicketList/TicketList';
import { TicketSearch } from './components/TicketSearch/TicketSearch';
import { useTicketListView } from './hooks/useTicketListView';

export function App() {
  const view = useTicketListView();

  return (
    <main className={styles.page}>
      <PageHeader />

      <TicketSearch key={view.searchFormKey} onSearch={view.search} />

      <div className={styles.layout}>
        <CreateTicketForm onCreated={view.resetAfterCreate} />

        <TicketList
          tickets={view.tickets}
          loading={view.loading}
          error={view.error}
          page={view.page}
          totalPages={view.totalPages}
          onRetry={view.retry}
          onStatusChanged={view.refresh}
          onPrevious={view.previousPage}
          onNext={view.nextPage}
        />
      </div>
    </main>
  );
}
