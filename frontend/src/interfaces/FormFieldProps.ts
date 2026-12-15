import type { ReactNode } from 'react';

/** Props of the `FormField` component, which wraps a control with its label and field error. */
export interface FormFieldProps {
  /** The id of the wrapped control; the label is associated with it through `htmlFor`. */
  inputId: string;
  /** The visible label text. */
  label: string;
  /** The field's error message, or undefined when the field is valid. */
  error: string | undefined;
  /** The control itself; it must use `inputId` as its id and `fieldErrorId(inputId)` for aria-describedby. */
  children: ReactNode;
}
