import type { Ticket } from '../../interfaces/Ticket';
import styles from './TicketTable.module.css';
import { TicketTableHeader } from './TicketTableHeader';
import { TicketTableItem } from './TicketTableItem';
import { TEXTS } from '../../texts';

interface TicketTableProps {
  tickets: Ticket[];
}

export function TicketTable({ tickets }: TicketTableProps) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className="visually-hidden">{TEXTS.table.caption}</caption>
        <TicketTableHeader />
        <tbody>
          {tickets.map((ticket) => (
            <TicketTableItem key={ticket.id} ticket={ticket} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
