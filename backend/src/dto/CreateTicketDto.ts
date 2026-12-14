/**
 * Body for creating a ticket. Only these two fields are accepted; any other property is rejected.
 * The server sets id, status ("open") and created_at.
 * @example {
 *   "title": "חשבונית חסרה",
 *   "description": "לא קיבלתי חשבונית עבור ההזמנה האחרונה"
 * }
 */
export interface CreateTicketDto {
  /**
   * Required string. Surrounding whitespace is trimmed before validation and storage;
   * the trimmed value must contain 3–100 Unicode code points.
   * @example "חשבונית חסרה"
   */
  title: string;
  /**
   * Optional string of up to 2,000 Unicode code points (checked before trimming).
   * Omit it or send blank text to store no description. Explicit null is rejected.
   * @example "לא קיבלתי חשבונית עבור ההזמנה האחרונה"
   */
  description?: string;
}
