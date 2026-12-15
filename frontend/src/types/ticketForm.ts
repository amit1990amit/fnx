export type TicketFormField = 'title' | 'description';

export type TicketFormValues = Record<TicketFormField, string>;

export type TicketFormErrors = Partial<Record<TicketFormField, string>>;

export type FieldElement = HTMLInputElement | HTMLTextAreaElement;
