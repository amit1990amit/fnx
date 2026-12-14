export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'TICKET_NOT_FOUND'
  | 'NOT_FOUND'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'INTERNAL_ERROR';

/** Hebrew messages keyed by public field name. Only known fields appear. */
export interface ApiFieldErrorsDto {
  title?: string;
  description?: string;
  status?: string;
  search?: string;
  page?: string;
  id?: string;
}

/**
 * Error body for every failed request.
 * @example {
 *   "code": "VALIDATION_ERROR",
 *   "message": "יש לתקן את השדות המסומנים",
 *   "fieldErrors": { "title": "הכותרת חייבת להכיל בין 3 ל־100 תווים" }
 * }
 */
export interface ApiErrorDto {
  code: ApiErrorCode;
  message: string;
  fieldErrors?: ApiFieldErrorsDto;
}
