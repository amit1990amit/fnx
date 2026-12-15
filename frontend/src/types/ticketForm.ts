export type TicketFormField = 'title' | 'description';

export type TicketFormValues = Record<TicketFormField, string>;

export type TicketFormErrors = Partial<Record<TicketFormField, string>>;

export type FieldElement = HTMLInputElement | HTMLTextAreaElement;

/** Checks one field value and returns its Hebrew error message, or undefined when valid. */
export type FieldValidator = (value: string) => string | undefined;

/** The mounted input of each creation form field, for focusing the first invalid one. */
export type TicketFormInputs = Partial<Record<TicketFormField, FieldElement | null>>;
