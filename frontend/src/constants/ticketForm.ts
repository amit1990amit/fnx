/* Mirrors the limits in backend/src/validation/TicketValidation.ts. The server re-checks everything. */
import type { TicketFormField, TicketFormValues } from '../types/ticketForm';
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

/** An empty creation form. */
export const INITIAL_FORM_VALUES: TicketFormValues = { title: '', description: '' };
