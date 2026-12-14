import type { CreateTicketInput, ListTicketsInput, NewTicket } from '../models/Ticket';
import { TICKETS_PAGE_SIZE } from '../models/Ticket';
import { isTicketStatus, type TicketStatus } from '../models/TicketStatus';
import { TicketValidationError, type TicketFieldErrors } from '../errors/TicketValidationError';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const SEARCH_MAX_LENGTH = 200;
/** Upper bound that keeps OFFSET a small, safe integer. Pages beyond the data still return an empty list. */
export const MAX_PAGE = 1_000_000;

export const VALIDATION_MESSAGES = {
  titleRequired: 'יש להזין כותרת',
  titleLength: 'הכותרת חייבת להכיל בין 3 ל־100 תווים',
  descriptionType: 'התיאור חייב להיות טקסט',
  descriptionLength: 'התיאור יכול להכיל עד 2,000 תווים',
  status: 'יש לבחור סטטוס תקין',
  search: 'טקסט החיפוש אינו תקין',
  page: 'מספר העמוד חייב להיות מספר שלם חיובי',
  id: 'מזהה הפנייה אינו תקין',
} as const;

const POSITIVE_DECIMAL = /^[1-9][0-9]*$/;

/** Unicode code points, so emoji and surrogate pairs count as one character. */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}

export function validateNewTicket(input: CreateTicketInput): NewTicket {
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
 * Accepts a positive safe integer, either already numeric or as raw decimal text.
 * Raw text must be plain digits: no sign, exponent, fraction, spaces or leading zeros.
 */
export function parsePositiveInteger(value: unknown, field: 'page' | 'id', max = Number.MAX_SAFE_INTEGER): number {
  let parsed: number | null = null;
  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string' && POSITIVE_DECIMAL.test(value) && value.length <= 16) {
    parsed = Number(value);
  }
  if (parsed === null || !Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) {
    throw new TicketValidationError({ [field]: VALIDATION_MESSAGES[field] });
  }
  return parsed;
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

export function validateListQuery(input: ListTicketsInput): NormalizedListQuery {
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

const LIST_QUERY_KEYS = ['page', 'search', 'status'] as const;

/**
 * Checks the raw query object before generated coercion can hide problems:
 * unknown keys and repeated scalar keys are rejected.
 */
export function validateRawListQuery(rawQuery: Record<string, unknown>): void {
  const errors: TicketFieldErrors = {};
  let unknownKey = false;
  for (const [key, value] of Object.entries(rawQuery)) {
    if (!(LIST_QUERY_KEYS as readonly string[]).includes(key)) {
      unknownKey = true;
      continue;
    }
    const field = key as (typeof LIST_QUERY_KEYS)[number];
    if (Array.isArray(value)) {
      errors[field] = VALIDATION_MESSAGES[field];
    } else if (field === 'page' && typeof value === 'string') {
      try {
        parsePositiveInteger(value, 'page', MAX_PAGE);
      } catch {
        errors.page = VALIDATION_MESSAGES.page;
      }
    }
  }
  if (unknownKey || Object.keys(errors).length > 0) {
    throw new TicketValidationError(errors);
  }
}
