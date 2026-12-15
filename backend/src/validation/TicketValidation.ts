import type { CreateTicketModel } from '../models/CreateTicketModel';
import type { ListTicketsModel } from '../models/ListTicketsModel';
import type { NewTicket } from '../models/Ticket';
import { TICKETS_PAGE_SIZE } from '../models/Ticket';
import { isTicketStatus, type TicketStatus } from '../models/TicketStatus';
import { ERROR_MESSAGES } from '../errors/ErrorMessages';
import { TicketValidationError, type TicketFieldErrors } from '../errors/TicketValidationError';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const SEARCH_MAX_LENGTH = 200;
/** Upper bound that keeps OFFSET a small, safe integer. Pages beyond the data still return an empty list. */
export const MAX_PAGE = 1_000_000;

export const VALIDATION_MESSAGES = ERROR_MESSAGES.fields;

/** Unicode code points, so emoji and surrogate pairs count as one character. */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}

export function validateNewTicket(input: CreateTicketModel): NewTicket {
  const errors: TicketFieldErrors = {};
  let title = '';
  let description: string | null = null;

  if (typeof input.title !== 'string') {
    errors.title = VALIDATION_MESSAGES.titleRequired;
  } else {
    title = input.title.trim();
    const length = countCodePoints(title);
    if (length === 0) {
      errors.title = VALIDATION_MESSAGES.titleRequired;
    } else if (length < TITLE_MIN_LENGTH || length > TITLE_MAX_LENGTH) {
      errors.title = VALIDATION_MESSAGES.titleLength;
    }
  }

  if (input.description !== undefined) {
    if (typeof input.description !== 'string') {
      errors.description = VALIDATION_MESSAGES.descriptionType;
    } else if (countCodePoints(input.description) > DESCRIPTION_MAX_LENGTH) {
      // Length is checked on the raw value, before blank normalization.
      errors.description = VALIDATION_MESSAGES.descriptionLength;
    } else {
      description = input.description.trim() === '' ? null : input.description;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new TicketValidationError(errors);
  }
  return { title, description };
}

/**
 * Accepts a positive safe integer sent as a JSON number. Text such as "5" is rejected:
 * every value arrives in a JSON body, where numbers have their own type.
 */
export function parsePositiveInteger(value: unknown, field: 'page' | 'id', max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) {
    throw new TicketValidationError({ [field]: VALIDATION_MESSAGES[field] });
  }
  return value;
}

export function validateStatus(value: unknown): TicketStatus {
  if (!isTicketStatus(value)) {
    throw new TicketValidationError({ status: VALIDATION_MESSAGES.status });
  }
  return value;
}

export interface NormalizedListQuery {
  page: number;
  search: string | null;
  status: TicketStatus | null;
  offset: number;
  limit: number;
}

export function validateListQuery(input: ListTicketsModel): NormalizedListQuery {
  const errors: TicketFieldErrors = {};
  let page = 1;
  let search: string | null = null;
  let status: TicketStatus | null = null;

  if (input.page !== undefined) {
    try {
      page = parsePositiveInteger(input.page, 'page', MAX_PAGE);
    } catch {
      errors.page = VALIDATION_MESSAGES.page;
    }
  }

  if (input.search !== undefined) {
    if (typeof input.search !== 'string' || countCodePoints(input.search) > SEARCH_MAX_LENGTH) {
      errors.search = VALIDATION_MESSAGES.search;
    } else {
      const trimmed = input.search.trim();
      search = trimmed === '' ? null : trimmed;
    }
  }

  if (input.status !== undefined) {
    if (isTicketStatus(input.status)) {
      status = input.status;
    } else {
      errors.status = VALIDATION_MESSAGES.status;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new TicketValidationError(errors);
  }
  return { page, search, status, limit: TICKETS_PAGE_SIZE, offset: (page - 1) * TICKETS_PAGE_SIZE };
}
