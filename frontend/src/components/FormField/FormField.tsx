import type { ReactNode } from 'react';
import styles from './FormField.module.css';

interface FormFieldProps {
  inputId: string;
  label: string;
  error: string | undefined;
  /** The control itself; it must use `inputId` as its id and `fieldErrorId(inputId)` for aria-describedby. */
  children: ReactNode;
}

/** The id of the error message shown under the control, for its aria-describedby. */
export function fieldErrorId(inputId: string): string {
  return `${inputId}-error`;
}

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
