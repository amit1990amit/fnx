import type { ContractValue } from '../types/validationContract';

/** Expands a contract value into the actual input string. */
export function expandContractValue(value: ContractValue): string {
  return typeof value === 'string' ? value : (value.pad ?? '') + value.repeat.repeat(value.times) + (value.pad ?? '');
}
