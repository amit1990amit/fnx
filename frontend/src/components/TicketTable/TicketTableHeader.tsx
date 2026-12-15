import styles from './TicketTable.module.css';
import { TEXTS } from '../../lang/heb';

/** Column headings in RTL order; the column classes share their widths with TicketTableItem. */
export function TicketTableHeader() {
  return (
    <thead>
      <tr>
        <th scope="col" className={styles.idColumn}>{TEXTS.table.id}</th>
        <th scope="col">{TEXTS.table.title}</th>
        <th scope="col" className={styles.dateColumn}>{TEXTS.table.createdAt}</th>
        <th scope="col" className={styles.statusColumn}>{TEXTS.table.status}</th>
      </tr>
    </thead>
  );
}
