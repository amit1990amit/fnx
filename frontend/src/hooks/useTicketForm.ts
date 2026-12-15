import { useRef, useState, type FormEvent } from 'react';
import { ApiError, isUncertainFailure } from '../api/httpClient';
import { ApiErrorKind } from '../enums/ApiErrorKind';
import type { Ticket } from '../interfaces/Ticket';
import type { TicketFormErrors, TicketFormField, TicketFormValues } from '../types/ticketForm';
import { FIELD_VALIDATORS, TICKET_FORM_FIELDS, validateTicketForm } from '../validation/ticketForm';
import { useCreateTicket } from './useTickets';

const CREATE_FAILED = 'יצירת הפנייה נכשלה. הנתונים נשמרו בטופס וניתן לנסות שוב';
const CREATE_UNCERTAIN = 'לא התקבל אישור מהשרת. ייתכן שהפנייה נשמרה: בדקו ברשימה לפני שליחה חוזרת';
const CREATED = 'הפנייה נוצרה בהצלחה';

const EMPTY: TicketFormValues = { title: '', description: '' };

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

/**
 * State and rules of the creation form: validation on blur and submit, revalidation of invalid
 * fields while typing, server field errors that apply only to the submitted values, and a guard
 * against duplicate submits. The component only renders what this returns.
 */
export function useTicketForm(onCreated: (ticket: Ticket) => void) {
  const mutation = useCreateTicket();
  const [values, setValues] = useState<TicketFormValues>(EMPTY);
  const [errors, setErrors] = useState<TicketFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inFlight = useRef(false);
  const latestValues = useRef<TicketFormValues>(EMPTY);
  const inputs = useRef<Partial<Record<TicketFormField, FieldElement | null>>>({});
  // A server field error stays only while the field still holds the value that was submitted.
  const serverErrorValues = useRef<Partial<TicketFormValues>>({});

  const updateValues = (next: TicketFormValues) => {
    latestValues.current = next;
    setValues(next);
  };

  const focusFirstInvalid = (fieldErrors: TicketFormErrors) => {
    const first = TICKET_FORM_FIELDS.find((field) => fieldErrors[field]);
    if (first) inputs.current[first]?.focus();
  };

  const change = (field: TicketFormField, value: string) => {
    updateValues({ ...values, [field]: value });
    setNotice(null);
    // Only a field that is already marked invalid is revalidated while typing; a corrected field clears.
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: FIELD_VALIDATORS[field](value) }));
    }
  };

  const blur = (field: TicketFormField) => {
    const message = FIELD_VALIDATORS[field](values[field]);
    const serverErrorStillApplies = serverErrorValues.current[field] === latestValues.current[field];
    setErrors((previous) => {
      if (message) return { ...previous, [field]: message };
      if (previous[field] && serverErrorStillApplies) return previous;
      return { ...previous, [field]: undefined };
    });
  };

  /** Keeps server field errors only for values the user has not edited since submitting. */
  const applyServerErrors = (error: ApiError, submitted: TicketFormValues) => {
    const serverErrors: TicketFormErrors = {};
    for (const field of TICKET_FORM_FIELDS) {
      const message = error.fieldErrors[field];
      if (message && latestValues.current[field] === submitted[field]) {
        serverErrors[field] = message;
        serverErrorValues.current[field] = submitted[field];
      }
    }
    setErrors((previous) => ({ ...previous, ...serverErrors }));
    setFormError(error.message);
    focusFirstInvalid(serverErrors);
  };

  const handleCreateError = (error: unknown, submitted: TicketFormValues) => {
    if (error instanceof ApiError && error.kind === ApiErrorKind.Http) {
      applyServerErrors(error, submitted);
    } else if (isUncertainFailure(error)) {
      setFormError(CREATE_UNCERTAIN);
    } else {
      setFormError(CREATE_FAILED);
    }
  };

  const submit = (event: FormEvent) => {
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
      onError: (error) => handleCreateError(error, submitted),
      onSettled: () => {
        inFlight.current = false;
      },
    });
  };

  const registerInput = (field: TicketFormField) => (element: FieldElement | null) => {
    inputs.current[field] = element;
  };

  return {
    values,
    errors,
    formError,
    notice,
    pending: mutation.isPending,
    change,
    blur,
    submit,
    registerInput,
  };
}
