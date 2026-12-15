import type { ContractValue } from '../types/validationContract';

/** One case of the shared validation contract used by both the browser and the API tests. */
export interface ContractCase {
  name: string;
  title: ContractValue;
  description?: ContractValue;
  valid: boolean;
  invalidFields?: string[];
}
