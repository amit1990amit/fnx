/* Mirrors backend/src/validation/TicketValidation.ts. The server re-checks everything. */

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;

export const MESSAGES = {
  titleRequired: 'יש להזין כותרת',
  titleLength: 'הכותרת חייבת להכיל בין 3 ל־100 תווים',
  descriptionLength: 'התיאור יכול להכיל עד 2,000 תווים',
} as const;

export type TicketFormField = 'title' | 'description';
export type TicketFormErrors = Partial<Record<TicketFormField, string>>;

/** Unicode code points: an emoji counts as one character, as on the server. */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}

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

export function validateTicketForm(values: { title: string; description: string }): TicketFormErrors {
  const errors: TicketFormErrors = {};
  const title = validateTitle(values.title);
  const description = validateDescription(values.description);
  if (title) errors.title = title;
  if (description) errors.description = description;
  return errors;
}
