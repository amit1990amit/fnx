import styles from './ErrorMessage.module.css';
import { TEXTS } from '../../lang/heb';
import type { ErrorMessageProps } from '../../interfaces/ErrorMessageProps';

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className={styles.error} role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          {TEXTS.list.retry}
        </button>
      )}
    </div>
  );
}
