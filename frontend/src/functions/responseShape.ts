export function invalidShape(): never {
  throw new Error('Unexpected response shape');
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}
