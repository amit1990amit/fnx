import type { Ticket } from '../../interfaces/Ticket';
import { displayDescription, formatDate } from '../../format';
import { StatusSelect } from '../StatusSelect/StatusSelect';
import styles from './TicketTable.module.css';

interface TicketTableItemProps {
  ticket: Ticket;
  onStatusChanged: () => void;
}

/** One ticket row: id, title with its description, creation date and status selector. */
export function TicketTableItem({ ticket, onStatusChanged }: TicketTableItemProps) {
  return (
    <tr>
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
  );
}
