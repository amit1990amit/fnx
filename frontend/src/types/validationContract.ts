/** A literal string, or a repeated unit with optional padding on both sides, as written in contracts/validation-cases.json. */
export type ContractValue = string | { repeat: string; times: number; pad?: string };
