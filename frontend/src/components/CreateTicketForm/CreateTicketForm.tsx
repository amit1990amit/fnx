import { useId, type ReactNode } from 'react';
import { useTicketForm } from '../../hooks/useTicketForm';
import type { Ticket } from '../../interfaces/Ticket';
import type { TicketFormField } from '../../types/ticketForm';
import styles from './CreateTicketForm.module.css';
import { TEXTS } from '../../texts';

interface CreateTicketFormProps {
  onCreated: (ticket: Ticket) => void;
}

interface FieldProps {
  inputId: string;
  label: string;
  error: string | undefined;
  children: ReactNode;
}

function Field({ inputId, label, error, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${inputId}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function CreateTicketForm({ onCreated }: CreateTicketFormProps) {
  const id = useId();
  const form = useTicketForm(onCreated);

  const inputId = (field: TicketFormField) => `${id}-${field}`;
  const sharedProps = (field: TicketFormField) => ({
    id: inputId(field),
    value: form.values[field],
    'aria-invalid': form.errors[field] ? true : undefined,
    'aria-describedby': form.errors[field] ? `${inputId(field)}-error` : undefined,
    ref: form.registerInput(field),
    onBlur: () => form.blur(field),
    onChange: (event: { target: { value: string } }) => form.change(field, event.target.value),
  });

  return (
    <section className={styles.panel} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.heading}>
        {TEXTS.createForm.heading}
      </h2>
      <form onSubmit={form.submit} noValidate>
        <Field inputId={inputId('title')} label={TEXTS.createForm.title} error={form.errors.title}>
          <input {...sharedProps('title')} className={styles.input} type="text" autoComplete="off" />
        </Field>
        <Field inputId={inputId('description')} label={TEXTS.createForm.description} error={form.errors.description}>
          <textarea {...sharedProps('description')} className={styles.textarea} rows={5} />
        </Field>
        <div aria-live="polite" className={styles.feedback}>
          {form.formError && <p className={styles.alert}>{form.formError}</p>}
          {form.notice && <p className={styles.notice}>{form.notice}</p>}
        </div>
        {/*
          preventDefault on mousedown keeps focus in the field until the click completes. Otherwise the field's
          blur validation inserts an error above the button, the button moves, and the click is lost.
          Submit validates every field anyway; keyboard submission is unaffected.
        */}
        <button
          type="submit"
          className={styles.submit}
          disabled={form.pending}
          aria-busy={form.pending || undefined}
          onMouseDown={(event) => event.preventDefault()}
        >
          {TEXTS.createForm.submit}
        </button>
      </form>
    </section>
  );
}
