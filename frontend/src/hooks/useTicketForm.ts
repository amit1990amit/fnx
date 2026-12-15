import { useRef, useState, type FormEvent } from 'react';
import { ApiError, isUncertainFailure } from '../api/httpClient';
import { ApiErrorKind } from '../enums/ApiErrorKind';
import type { Ticket } from '../interfaces/Ticket';
import type { TicketFormErrors, TicketFormField, TicketFormValues } from '../types/ticketForm';
import { FIELD_VALIDATORS, TICKET_FORM_FIELDS, validateTicketForm } from '../validation/ticketForm';
import { useCreateTicket } from './useTickets';
import { TEXTS } from '../texts';

const CREATE_FAILED = TEXTS.createForm.failed;
const CREATE_UNCERTAIN = TEXTS.createForm.uncertain;
const CREATED = TEXTS.createForm.created;

const INITIAL_FORM_VALUES: TicketFormValues = { title: '', description: '' };

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

/**
 * State and rules of the creation form: validation on blur and submit, revalidation of invalid
 * fields while typing, server field errors that apply only to the submitted values, and a guard
 * against duplicate submits. The component only renders what this returns.
 */
export function useTicketForm(onCreated: (ticket: Ticket) => void) {
  const createTicketMutation = useCreateTicket();
  const [values, setValues] = useState<TicketFormValues>(INITIAL_FORM_VALUES);
  const [errors, setErrors] = useState<TicketFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const latestValuesRef = useRef<TicketFormValues>(INITIAL_FORM_VALUES);
  const inputRefs = useRef<Partial<Record<TicketFormField, FieldElement | null>>>({});
  // A server field error stays only while the field still holds the value that was submitted.
  const serverErrorValuesRef = useRef<Partial<TicketFormValues>>({});

  const updateValues = (next: TicketFormValues) => {
    latestValuesRef.current = next;
    setValues(next);
  };

  const focusFirstInvalid = (fieldErrors: TicketFormErrors) => {
    const firstInvalidField = TICKET_FORM_FIELDS.find((field) => fieldErrors[field]);
    if (firstInvalidField) inputRefs.current[firstInvalidField]?.focus();
  };

  const handleChange = (field: TicketFormField, value: string) => {
    updateValues({ ...values, [field]: value });
    setNotice(null);
    // Only a field that is already marked invalid is revalidated while typing; a corrected field clears.
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: FIELD_VALIDATORS[field](value) }));
    }
  };

  const handleBlur = (field: TicketFormField) => {
    const message = FIELD_VALIDATORS[field](values[field]);
    const serverErrorStillApplies = serverErrorValuesRef.current[field] === latestValuesRef.current[field];
    setErrors((previous) => {
      if (message) return { ...previous, [field]: message };
      if (previous[field] && serverErrorStillApplies) return previous;
      return { ...previous, [field]: undefined };
    });
  };

  /** Keeps server field errors only for values the user has not edited since submitting. */
  const applyServerErrors = (error: ApiError, submittedValues: TicketFormValues) => {
    const serverErrors: TicketFormErrors = {};
    for (const field of TICKET_FORM_FIELDS) {
      const message = error.fieldErrors[field];
      if (message && latestValuesRef.current[field] === submittedValues[field]) {
        serverErrors[field] = message;
        serverErrorValuesRef.current[field] = submittedValues[field];
      }
    }
    setErrors((previous) => ({ ...previous, ...serverErrors }));
    setFormError(error.message);
    focusFirstInvalid(serverErrors);
  };

  const handleCreateError = (error: unknown, submittedValues: TicketFormValues) => {
    if (error instanceof ApiError && error.kind === ApiErrorKind.Http) {
      applyServerErrors(error, submittedValues);
    } else if (isUncertainFailure(error)) {
      setFormError(CREATE_UNCERTAIN);
    } else {
      setFormError(CREATE_FAILED);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    setFormError(null);
    setNotice(null);
    const clientErrors = validateTicketForm(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(clientErrors);
      return;
    }

    isSubmittingRef.current = true;
    serverErrorValuesRef.current = {};
    const submittedValues = { ...values };
    createTicketMutation.mutate(submittedValues, {
      onSuccess: (ticket) => {
        updateValues(INITIAL_FORM_VALUES);
        setErrors({});
        setNotice(CREATED);
        onCreated(ticket);
      },
      onError: (error) => handleCreateError(error, submittedValues),
      onSettled: () => {
        isSubmittingRef.current = false;
      },
    });
  };

  const registerInput = (field: TicketFormField) => (element: FieldElement | null) => {
    inputRefs.current[field] = element;
  };

  return {
    values,
    errors,
    formError,
    notice,
    pending: createTicketMutation.isPending,
    handleChange,
    handleBlur,
    handleSubmit,
    registerInput,
  };
}
