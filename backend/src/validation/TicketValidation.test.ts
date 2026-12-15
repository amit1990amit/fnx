import { describe, expect, it } from 'vitest';
import { TicketValidationError } from '../errors/TicketValidationError';
import type { CreateTicketModel } from '../models/CreateTicketModel';
import type { ListTicketsModel } from '../models/ListTicketsModel';
import {
  MAX_PAGE,
  VALIDATION_MESSAGES,
  parsePositiveInteger,
  validateListQuery,
  validateNewTicket,
  validateStatus,
} from './TicketValidation';
import { countCodePoints } from '../functions/codePoints';

/** Runtime values that the model types forbid but a caller could still send. */
const rawTicket = (input: Record<string, unknown>) => input as unknown as CreateTicketModel;
const rawList = (input: Record<string, unknown>) => input as unknown as ListTicketsModel;

function fieldErrorsOf(action: () => unknown) {
  try {
    action();
  } catch (error) {
    if (error instanceof TicketValidationError) return error.fieldErrors;
    throw error;
  }
  throw new Error('Expected a TicketValidationError');
}

describe('validateNewTicket title', () => {
  it.each([
    ['2 characters', 'ab', false],
    ['3 characters', 'abc', true],
    ['100 characters', 'א'.repeat(100), true],
    ['101 characters', 'א'.repeat(101), false],
    ['3 after trimming padded input', '   abc   ', true],
    ['2 after trimming padded input', '  ab  ', false],
    ['100 code points of emoji', '😀'.repeat(100), true],
    ['101 code points of emoji', '😀'.repeat(101), false],
  ])('%s', (_label, title, valid) => {
    if (valid) {
      expect(validateNewTicket({ title }).title).toBe(title.trim());
    } else {
      expect(fieldErrorsOf(() => validateNewTicket({ title }))).toEqual({ title: VALIDATION_MESSAGES.titleLength });
    }
  });

  it('rejects blank and missing titles as required', () => {
    expect(fieldErrorsOf(() => validateNewTicket({ title: '   ' }))).toEqual({ title: VALIDATION_MESSAGES.titleRequired });
    expect(fieldErrorsOf(() => validateNewTicket(rawTicket({ title: undefined })))).toEqual({ title: VALIDATION_MESSAGES.titleRequired });
    expect(fieldErrorsOf(() => validateNewTicket(rawTicket({ title: 42 })))).toEqual({ title: VALIDATION_MESSAGES.titleRequired });
  });
});

describe('validateNewTicket description', () => {
  it('normalizes missing, empty and whitespace-only descriptions to null', () => {
    expect(validateNewTicket({ title: 'abc' }).description).toBeNull();
    expect(validateNewTicket({ title: 'abc', description: '' }).description).toBeNull();
    expect(validateNewTicket({ title: 'abc', description: ' \n\t ' }).description).toBeNull();
  });

  it('accepts 2000 and rejects 2001 code points', () => {
    expect(validateNewTicket({ title: 'abc', description: 'ת'.repeat(2000) }).description).toHaveLength(2000);
    expect(fieldErrorsOf(() => validateNewTicket({ title: 'abc', description: 'ת'.repeat(2001) }))).toEqual({
      description: VALIDATION_MESSAGES.descriptionLength,
    });
  });

  it('checks raw length before blank normalization', () => {
    expect(fieldErrorsOf(() => validateNewTicket({ title: 'abc', description: ' '.repeat(2001) }))).toEqual({
      description: VALIDATION_MESSAGES.descriptionLength,
    });
  });

  it('rejects explicit null and non-strings', () => {
    expect(fieldErrorsOf(() => validateNewTicket(rawTicket({ title: 'abc', description: null })))).toEqual({
      description: VALIDATION_MESSAGES.descriptionType,
    });
    expect(fieldErrorsOf(() => validateNewTicket(rawTicket({ title: 'abc', description: 5 })))).toEqual({
      description: VALIDATION_MESSAGES.descriptionType,
    });
  });

  it('reports every invalid field at once', () => {
    expect(Object.keys(fieldErrorsOf(() => validateNewTicket(rawTicket({ title: 'a', description: null }))))).toEqual([
      'title',
      'description',
    ]);
  });

  it('keeps inner text of a valid description unchanged', () => {
    expect(validateNewTicket({ title: 'abc', description: '  שורה\nשנייה ' }).description).toBe('  שורה\nשנייה ');
  });
});

describe('countCodePoints', () => {
  it('counts surrogate pairs as one character', () => {
    expect(countCodePoints('😀a')).toBe(2);
  });
});

describe('parsePositiveInteger', () => {
  it.each([1, 10, Number.MAX_SAFE_INTEGER])('accepts %s', (value) => {
    expect(parsePositiveInteger(value, 'id')).toBe(value);
  });

  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN, Number.POSITIVE_INFINITY])('rejects the number %s', (value) => {
    expect(fieldErrorsOf(() => parsePositiveInteger(value, 'id'))).toEqual({ id: VALIDATION_MESSAGES.id });
  });

  it.each(['1', '01', '1e2', '', null, undefined, true, [1]])('rejects the non-number %j', (value) => {
    expect(fieldErrorsOf(() => parsePositiveInteger(value, 'id'))).toEqual({ id: VALIDATION_MESSAGES.id });
  });

  it('applies the given upper bound', () => {
    expect(parsePositiveInteger(MAX_PAGE, 'page', MAX_PAGE)).toBe(MAX_PAGE);
    expect(() => parsePositiveInteger(MAX_PAGE + 1, 'page', MAX_PAGE)).toThrow(TicketValidationError);
  });
});

describe('validateListQuery', () => {
  it('defaults to page 1 without filters', () => {
    expect(validateListQuery({})).toEqual({ page: 1, search: null, status: null, limit: 10, offset: 0 });
  });

  it('computes offsets at page boundaries', () => {
    expect(validateListQuery({ page: 2 }).offset).toBe(10);
    expect(validateListQuery({ page: MAX_PAGE }).offset).toBe((MAX_PAGE - 1) * 10);
    expect(fieldErrorsOf(() => validateListQuery({ page: MAX_PAGE + 1 }))).toEqual({ page: VALIDATION_MESSAGES.page });
    expect(fieldErrorsOf(() => validateListQuery({ page: 0 }))).toEqual({ page: VALIDATION_MESSAGES.page });
  });

  it('treats blank search as no restriction and allows short searches', () => {
    expect(validateListQuery({ search: '   ' }).search).toBeNull();
    expect(validateListQuery({ search: 'א' }).search).toBe('א');
    expect(validateListQuery({ search: ' חשבונית ' }).search).toBe('חשבונית');
  });

  it('rejects unsupported statuses and non-string search', () => {
    expect(fieldErrorsOf(() => validateListQuery(rawList({ status: 'pending', search: ['a'] })))).toEqual({
      status: VALIDATION_MESSAGES.status,
      search: VALIDATION_MESSAGES.search,
    });
  });
});

describe('validateStatus', () => {
  it.each(['open', 'in_progress', 'closed'])('accepts %s', (status) => {
    expect(validateStatus(status)).toBe(status);
  });

  it.each(['OPEN', '', null, 1])('rejects %j', (status) => {
    expect(fieldErrorsOf(() => validateStatus(status))).toEqual({ status: VALIDATION_MESSAGES.status });
  });
});
