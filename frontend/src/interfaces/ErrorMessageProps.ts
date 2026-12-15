export interface ErrorMessageProps {
  message: string;
  /** When given, a retry button is shown next to the message. */
  onRetry?: () => void;
}
