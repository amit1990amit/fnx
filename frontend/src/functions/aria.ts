/** The id of the error message shown under the control, for its aria-describedby. */
export function fieldErrorId(inputId: string): string {
  return `${inputId}-error`;
}
