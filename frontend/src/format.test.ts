import { describe, expect, it } from 'vitest';
import { STATUS_LABELS } from './format';
import { displayDescription, formatDate } from './functions/format';

describe('STATUS_LABELS', () => {
  it('maps every status to Hebrew', () => {
    expect(STATUS_LABELS).toEqual({ open: 'פתוחה', in_progress: 'בטיפול', closed: 'סגורה' });
  });
});

describe('formatDate', () => {
  it('formats as DD/MM/YYYY', () => {
    expect(formatDate('2026-11-16T10:00:00.000Z')).toBe('16/11/2026');
  });

  it('uses Israel time, not UTC, near midnight', () => {
    // 23:30 UTC on 16 Nov is already 17 Nov in Israel (UTC+2).
    expect(formatDate('2026-11-16T23:30:00.000Z')).toBe('17/11/2026');
    // Summer time (UTC+3).
    expect(formatDate('2026-07-31T21:30:00.000Z')).toBe('01/08/2026');
  });
});

describe('displayDescription', () => {
  it('shows a dash for missing or blank text', () => {
    expect(displayDescription(null)).toBe('—');
    expect(displayDescription('   ')).toBe('—');
    expect(displayDescription('טקסט')).toBe('טקסט');
  });
});
