/** Props of the `ErrorMessage` component, an inline Hebrew error with an optional retry action. */
export interface ErrorMessageProps {
  /** The safe, user-facing Hebrew message to display. */
  message: string;
  /** When given, a retry button is shown next to the message. */
  onRetry?: () => void;
}
