/* Mirrors backend/src/validation/TicketValidation.ts. The server re-checks everything. */
import type { TicketFormErrors, TicketFormField, TicketFormValues } from '../types/ticketForm';
import { countCodePoints } from '../functions/codePoints';
import { TEXTS } from '../lang/heb';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;

export const MESSAGES = {
  titleRequired: TEXTS.createForm.titleRequired,
  titleLength: TEXTS.createForm.titleLength,
  descriptionLength: TEXTS.createForm.descriptionLength,
} as const;

/** Form fields in display order, used for focusing the first invalid one. */
export const TICKET_FORM_FIELDS: readonly TicketFormField[] = ['title', 'description'];

export function validateTitle(title: string): string | undefined {
  const length = countCodePoints(title.trim());
  if (length === 0) return MESSAGES.titleRequired;
  if (length < TITLE_MIN_LENGTH || length > TITLE_MAX_LENGTH) return MESSAGES.titleLength;
  return undefined;
}

/** Raw length, before any trimming, matching the server. */
export function validateDescription(description: string): string | undefined {
  return countCodePoints(description) > DESCRIPTION_MAX_LENGTH ? MESSAGES.descriptionLength : undefined;
}

export const FIELD_VALIDATORS: Record<TicketFormField, (value: string) => string | undefined> = {
  title: validateTitle,
  description: validateDescription,
};

export function validateTicketForm(values: TicketFormValues): TicketFormErrors {
  const errors: TicketFormErrors = {};
  for (const field of TICKET_FORM_FIELDS) {
    const message = FIELD_VALIDATORS[field](values[field]);
    if (message) errors[field] = message;
  }
  return errors;
}
