/*
 * Every user-visible string of the screen, in one place. Components, hooks, validators and the HTTP
 * client read their text from here instead of embedding it. The app is Hebrew-only by contract, so
 * this is a plain const object, not an i18n library.
 */
export const TEXTS = {
  app: {
    title: 'פניות שירות',
    subtitle: 'צפייה, פתיחה ועדכון פניות',
  },
  list: {
    label: 'רשימת פניות',
    loading: 'טוען פניות…',
    empty: 'לא נמצאו פניות',
    loadFailed: 'טעינת הפניות נכשלה',
    retry: 'נסה שוב',
  },
  table: {
    caption: 'רשימת פניות',
    id: 'מספר',
    title: 'כותרת',
    createdAt: 'תאריך יצירה',
    status: 'סטטוס',
    emptyDescription: '—',
  },
  pagination: {
    label: 'דפדוף בין עמודים',
    previous: 'הקודם',
    next: 'הבא',
    page: (page: number) => `עמוד ${page}`,
    pageOf: (page: number, totalPages: number) => `עמוד ${page} מתוך ${totalPages}`,
  },
  search: {
    label: 'חיפוש בכותרת',
    placeholder: 'חיפוש בכותרת',
    statusLabel: 'סינון לפי סטטוס',
    allStatuses: 'כל הסטטוסים',
    submit: 'חפש',
    tooLong: 'טקסט החיפוש ארוך מדי (עד 200 תווים)',
  },
  status: {
    open: 'פתוחה',
    in_progress: 'בטיפול',
    closed: 'סגורה',
    selectLabel: (ticketId: number) => `סטטוס פנייה ${ticketId}`,
    updateFailed: 'עדכון הסטטוס נכשל. הסטטוס הקודם הוחזר',
  },
  createForm: {
    heading: 'פנייה חדשה',
    title: 'כותרת',
    description: 'תיאור',
    submit: 'צור פנייה',
    created: 'הפנייה נוצרה בהצלחה',
    failed: 'יצירת הפנייה נכשלה. הנתונים נשמרו בטופס וניתן לנסות שוב',
    uncertain: 'לא התקבל אישור מהשרת. ייתכן שהפנייה נשמרה: בדקו ברשימה לפני שליחה חוזרת',
    titleRequired: 'יש להזין כותרת',
    titleLength: 'הכותרת חייבת להכיל בין 3 ל־100 תווים',
    descriptionLength: 'התיאור יכול להכיל עד 2,000 תווים',
  },
  httpErrors: {
    network: 'לא ניתן להתחבר לשרת. בדקו את החיבור ונסו שוב',
    timeout: 'השרת לא הגיב בזמן. נסו שוב',
    invalidResponse: 'התקבלה תשובה לא צפויה מהשרת',
    http: 'אירעה שגיאה בשרת. נסו שוב מאוחר יותר',
  },
} as const;
