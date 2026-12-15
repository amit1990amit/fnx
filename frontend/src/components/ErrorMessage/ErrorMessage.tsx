import styles from './ErrorMessage.module.css';
import { TEXTS } from '../../texts';

interface ErrorMessageProps {
  message: string;
  /** When given, a retry button is shown next to the message. */
  onRetry?: () => void;
}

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
