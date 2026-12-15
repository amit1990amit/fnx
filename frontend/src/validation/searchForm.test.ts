import { describe, expect, it } from 'vitest';
import { SEARCH_MAX_LENGTH, SEARCH_MESSAGES } from '../constants/searchForm';
import { validateSearch } from './searchForm';

describe('validateSearch', () => {
  it('allows empty, blank and short partial searches', () => {
    expect(validateSearch('')).toBeUndefined();
    expect(validateSearch('   ')).toBeUndefined();
    expect(validateSearch('א')).toBeUndefined();
  });

  it('accepts 200 and rejects 201 code points', () => {
    expect(validateSearch('א'.repeat(SEARCH_MAX_LENGTH))).toBeUndefined();
    expect(validateSearch('א'.repeat(SEARCH_MAX_LENGTH + 1))).toBe(SEARCH_MESSAGES.tooLong);
  });

  it('counts emoji as one character', () => {
    expect(validateSearch('😀'.repeat(SEARCH_MAX_LENGTH))).toBeUndefined();
  });
});
