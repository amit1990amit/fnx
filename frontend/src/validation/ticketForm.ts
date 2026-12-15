/* Mirrors backend/src/validation/TicketValidation.ts. The server re-checks everything. */
import type { TicketFormErrors, TicketFormValues } from '../types/ticketForm';
import { countCodePoints } from '../functions/codePoints';
import { DESCRIPTION_MAX_LENGTH, MESSAGES, TITLE_MAX_LENGTH, TITLE_MIN_LENGTH } from '../constants/ticketForm';

/** Trims, then requires 3–100 code points. */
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

/** Validates the whole form and returns only the fields that have errors. */
export function validateTicketForm(values: TicketFormValues): TicketFormErrors {
  const errors: TicketFormErrors = {};
  const titleError = validateTitle(values.title);
  const descriptionError = validateDescription(values.description);
  if (titleError) errors.title = titleError;
  if (descriptionError) errors.description = descriptionError;
  return errors;
}
