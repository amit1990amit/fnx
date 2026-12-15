import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countCodePoints } from '../functions/codePoints';
import { MESSAGES, validateDescription, validateTicketForm, validateTitle } from './ticketForm';

type ContractValue = string | { repeat: string; times: number; pad?: string };
interface ContractCase {
  name: string;
  title: ContractValue;
  description?: ContractValue;
  valid: boolean;
  invalidFields?: string[];
}

const expand = (value: ContractValue): string =>
  typeof value === 'string' ? value : (value.pad ?? '') + value.repeat.repeat(value.times) + (value.pad ?? '');

/** The same file drives backend/test/integration (direct API requests). Mounted at /contracts in containers. */
const contractFile = path.resolve(__dirname, '../../../contracts/validation-cases.json');
const contractCases = (JSON.parse(readFileSync(contractFile, 'utf8')) as { cases: ContractCase[] }).cases;

describe('shared validation contract (same cases as the API tests)', () => {
  it.each(contractCases.map((testCase) => [testCase.name, testCase] as const))('%s', (_name, testCase) => {
    const errors = validateTicketForm({
      title: expand(testCase.title),
      description: testCase.description === undefined ? '' : expand(testCase.description),
    });
    expect(Object.keys(errors).sort()).toEqual(testCase.valid ? [] : [...(testCase.invalidFields ?? [])].sort());
  });
});

describe('validateTitle', () => {
  it.each([
    ['ab', MESSAGES.titleLength],
    ['abc', undefined],
    ['א'.repeat(100), undefined],
    ['א'.repeat(101), MESSAGES.titleLength],
    ['  abc  ', undefined],
    ['', MESSAGES.titleRequired],
    ['   ', MESSAGES.titleRequired],
  ])('%j -> %s', (title, expected) => {
    expect(validateTitle(title)).toBe(expected);
  });
});

describe('validateDescription', () => {
  it('allows empty and exactly 2000 code points, rejects 2001', () => {
    expect(validateDescription('')).toBeUndefined();
    expect(validateDescription('😀'.repeat(2000))).toBeUndefined();
    expect(validateDescription('😀'.repeat(2001))).toBe(MESSAGES.descriptionLength);
  });

  it('counts raw length including surrounding whitespace', () => {
    expect(validateDescription(' '.repeat(2001))).toBe(MESSAGES.descriptionLength);
  });
});

describe('countCodePoints', () => {
  it('uses Unicode code points', () => {
    expect(countCodePoints('😀😀')).toBe(2);
    expect('😀😀'.length).toBe(4);
  });
});
