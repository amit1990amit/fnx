import styles from './FormField.module.css';
import type { FormFieldProps } from '../../interfaces/FormFieldProps';
import { fieldErrorId } from '../../functions/aria';

export function FormField({ inputId, label, error, children }: FormFieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {children}
      {error && (
        <p id={fieldErrorId(inputId)} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
