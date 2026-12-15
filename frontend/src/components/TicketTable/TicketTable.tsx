import type { Ticket } from '../../interfaces/Ticket';
import { displayDescription, formatDate } from '../../format';
import { StatusSelect } from '../StatusSelect/StatusSelect';
import styles from './TicketTable.module.css';
import { TEXTS } from '../../texts';

interface TicketTableProps {
  tickets: Ticket[];
  onStatusChanged: () => void;
}

export function TicketTable({ tickets, onStatusChanged }: TicketTableProps) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className="visually-hidden">{TEXTS.table.caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.idColumn}>{TEXTS.table.id}</th>
            <th scope="col">{TEXTS.table.title}</th>
            <th scope="col" className={styles.dateColumn}>{TEXTS.table.createdAt}</th>
            <th scope="col" className={styles.statusColumn}>{TEXTS.table.status}</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td className={styles.idColumn}>{ticket.id}</td>
              <td>
                <div className={styles.title}>{ticket.title}</div>
                <div className={styles.description}>{displayDescription(ticket.description)}</div>
              </td>
              <td className={styles.dateColumn}>{formatDate(ticket.created_at)}</td>
              <td className={styles.statusColumn}>
                <StatusSelect ticketId={ticket.id} status={ticket.status} onStatusChanged={onStatusChanged} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
