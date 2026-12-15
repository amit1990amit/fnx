/*
 * Every Hebrew message the API returns, in one place. Validation, the error middleware and the
 * OpenAPI examples in the controller read their text from here instead of embedding it.
 * The API is Hebrew-only by contract, so this is a plain const object, not an i18n library.
 */
export const ERROR_MESSAGES = {
  /** Top-level `message` of an error response, one per error code. */
  http: {
    validation: 'יש לתקן את השדות המסומנים',
    invalidJson: 'גוף הבקשה אינו JSON תקין',
    ticketNotFound: 'הפנייה לא נמצאה',
    notFound: 'הנתיב המבוקש לא נמצא',
    payloadTooLarge: 'הבקשה גדולה מדי',
    unsupportedMediaType: 'יש לשלוח את הבקשה בפורמט JSON',
    internal: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר',
  },
  /** Per-field messages placed in `fieldErrors`. */
  fields: {
    titleRequired: 'יש להזין כותרת',
    titleLength: 'הכותרת חייבת להכיל בין 3 ל־100 תווים',
    descriptionType: 'התיאור חייב להיות טקסט',
    descriptionLength: 'התיאור יכול להכיל עד 2,000 תווים',
    status: 'יש לבחור סטטוס תקין',
    search: 'טקסט החיפוש אינו תקין',
    page: 'מספר העמוד חייב להיות מספר שלם חיובי',
    id: 'מזהה הפנייה אינו תקין',
  },
} as const;
