import type { Ticket } from '../../interfaces/Ticket';
import { displayDescription, formatDate } from '../../format';
import { StatusSelect } from '../StatusSelect/StatusSelect';
import styles from './TicketTable.module.css';

interface TicketTableProps {
  tickets: Ticket[];
  onStatusChanged: () => void;
}

export function TicketTable({ tickets, onStatusChanged }: TicketTableProps) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className="visually-hidden">רשימת פניות</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.idColumn}>מספר</th>
            <th scope="col">כותרת</th>
            <th scope="col" className={styles.dateColumn}>תאריך יצירה</th>
            <th scope="col" className={styles.statusColumn}>סטטוס</th>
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
                <StatusSelect ticketId={ticket.id} status={ticket.status} onChanged={onStatusChanged} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
