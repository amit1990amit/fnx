import type { FieldValidator, TicketFormField } from '../types/ticketForm';
import { validateDescription, validateTitle } from '../validation/ticketForm';

/** Maps each creation form field to its validator, for blur and edit revalidation of a single field. */
export const FIELD_VALIDATORS: Record<TicketFormField, FieldValidator> = {
  title: validateTitle,
  description: validateDescription,
};
