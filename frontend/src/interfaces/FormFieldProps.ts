import type { ReactNode } from 'react';

export interface FormFieldProps {
  inputId: string;
  label: string;
  error: string | undefined;
  /** The control itself; it must use `inputId` as its id and `fieldErrorId(inputId)` for aria-describedby. */
  children: ReactNode;
}
