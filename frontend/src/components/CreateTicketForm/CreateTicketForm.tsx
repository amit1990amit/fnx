import { useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/httpClient';
import type { Ticket } from '../../api/tickets';
import { useCreateTicket } from '../../hooks/useTickets';
import {
  validateDescription,
  validateTicketForm,
  validateTitle,
  type TicketFormErrors,
  type TicketFormField,
} from '../../validation/ticketForm';
import styles from './CreateTicketForm.module.css';

const CREATE_FAILED = 'יצירת הפנייה נכשלה. הנתונים נשמרו בטופס וניתן לנסות שוב';
const CREATE_UNCERTAIN = 'לא התקבל אישור מהשרת. ייתכן שהפנייה נשמרה: בדקו ברשימה לפני שליחה חוזרת';
const CREATED = 'הפנייה נוצרה בהצלחה';

type Values = Record<TicketFormField, string>;
const EMPTY: Values = { title: '', description: '' };
const FIELDS: TicketFormField[] = ['title', 'description'];

const validators: Record<TicketFormField, (value: string) => string | undefined> = {
  title: validateTitle,
  description: validateDescription,
};

interface CreateTicketFormProps {
  onCreated: (ticket: Ticket) => void;
}

export function CreateTicketForm({ onCreated }: CreateTicketFormProps) {
  const id = useId();
  const mutation = useCreateTicket();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<TicketFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inFlight = useRef(false);
  const latestValues = useRef<Values>(EMPTY);
  const inputs = useRef<Partial<Record<TicketFormField, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  // A server field error stays only while the field still holds the value that was submitted.
  const serverErrorValues = useRef<Partial<Values>>({});
  const serverErrorStillApplies = (field: TicketFormField) => serverErrorValues.current[field] === latestValues.current[field];

  const updateValues = (next: Values) => {
    latestValues.current = next;
    setValues(next);
  };

  const handleChange = (field: TicketFormField, value: string) => {
    updateValues({ ...values, [field]: value });
    setNotice(null);
    // Only a field that is already marked invalid is revalidated while typing; a corrected field clears.
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: validators[field](value) }));
    }
  };

  const handleBlur = (field: TicketFormField) => {
    const message = validators[field](values[field]);
    setErrors((previous) => {
      if (message) return { ...previous, [field]: message };
      if (previous[field] && serverErrorStillApplies(field)) return previous;
      return { ...previous, [field]: undefined };
    });
  };

  const focusFirstInvalid = (fieldErrors: TicketFormErrors) => {
    const first = FIELDS.find((field) => fieldErrors[field]);
    if (first) inputs.current[first]?.focus();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFormError(null);
    setNotice(null);
    const clientErrors = validateTicketForm(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(clientErrors);
      return;
    }

    inFlight.current = true;
    serverErrorValues.current = {};
    const submitted = { ...values };
    mutation.mutate(submitted, {
      onSuccess: (ticket) => {
        updateValues(EMPTY);
        setErrors({});
        setNotice(CREATED);
        onCreated(ticket);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.kind === 'http') {
          const serverErrors: TicketFormErrors = {};
          for (const field of FIELDS) {
            const message = error.fieldErrors[field];
            // Ignore errors for values the user has edited since submitting.
            if (message && latestValues.current[field] === submitted[field]) {
              serverErrors[field] = message;
              serverErrorValues.current[field] = submitted[field];
            }
          }
          setErrors((previous) => ({ ...previous, ...serverErrors }));
          setFormError(error.message);
          focusFirstInvalid(serverErrors);
        } else if (error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout')) {
          setFormError(CREATE_UNCERTAIN);
        } else {
          setFormError(CREATE_FAILED);
        }
      },
      onSettled: () => {
        inFlight.current = false;
      },
    });
  };

  const fieldProps = (field: TicketFormField) => ({
    id: `${id}-${field}`,
    className: field === 'title' ? styles.input : styles.textarea,
    value: values[field],
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
    onBlur: () => handleBlur(field),
  });

  return (
    <section className={styles.panel} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.heading}>
        פנייה חדשה
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor={`${id}-title`} className={styles.label}>
            כותרת
          </label>
          <input
            {...fieldProps('title')}
            ref={(element) => {
              inputs.current.title = element;
            }}
            type="text"
            autoComplete="off"
            onChange={(event) => handleChange('title', event.target.value)}
          />
          {errors.title && (
            <p id={`${id}-title-error`} className={styles.error}>
              {errors.title}
            </p>
          )}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-description`} className={styles.label}>
            תיאור
          </label>
          <textarea
            {...fieldProps('description')}
            ref={(element) => {
              inputs.current.description = element;
            }}
            rows={5}
            onChange={(event) => handleChange('description', event.target.value)}
          />
          {errors.description && (
            <p id={`${id}-description-error`} className={styles.error}>
              {errors.description}
            </p>
          )}
        </div>
        <div aria-live="polite" className={styles.feedback}>
          {formError && <p className={styles.alert}>{formError}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}
        </div>
        {/*
          preventDefault on mousedown keeps focus in the field until the click completes. Otherwise the field's
          blur validation inserts an error above the button, the button moves, and the click is lost.
          Submit validates every field anyway; keyboard submission is unaffected.
        */}
        <button
          type="submit"
          className={styles.submit}
          disabled={mutation.isPending}
          aria-busy={mutation.isPending || undefined}
          onMouseDown={(event) => event.preventDefault()}
        >
          צור פנייה
        </button>
      </form>
    </section>
  );
}
