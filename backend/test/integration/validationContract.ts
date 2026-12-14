import { readFileSync } from 'node:fs';
import path from 'node:path';

type ContractValue = string | { repeat: string; times: number; pad?: string };

export interface ContractCase {
  name: string;
  title: ContractValue;
  description?: ContractValue;
  valid: boolean;
  invalidFields?: Array<'title' | 'description'>;
  storedTitle?: string;
  storedDescription?: string | null;
}

export function expandValue(value: ContractValue): string {
  if (typeof value === 'string') return value;
  const pad = value.pad ?? '';
  return pad + value.repeat.repeat(value.times) + pad;
}

/** Shared with the frontend tests. In the test container the folder is mounted at /contracts. */
export function loadValidationCases(): ContractCase[] {
  const file = path.resolve(__dirname, '../../../contracts/validation-cases.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { cases: ContractCase[] }).cases;
}
