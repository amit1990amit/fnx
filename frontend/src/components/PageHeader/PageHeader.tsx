import styles from './PageHeader.module.css';
import { TEXTS } from '../../lang/heb';

export function PageHeader() {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{TEXTS.app.title}</h1>
      <p className={styles.subtitle}>{TEXTS.app.subtitle}</p>
    </header>
  );
}
