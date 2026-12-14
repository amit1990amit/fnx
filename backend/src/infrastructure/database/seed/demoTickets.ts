import type { TicketStatus } from '../../../models/TicketStatus';

export interface DemoTicket {
  title: string;
  description: string | null;
  status: TicketStatus;
  createdAt: string;
}

/**
 * 25 demo tickets: 9 open, 8 in progress, 8 closed, spread over past dates.
 * Rows 16 and 17 share a timestamp to show the id tie-breaker.
 * Only one open title contains "חשבונית".
 */
export const DEMO_TICKETS: readonly DemoTicket[] = [
  { title: 'לא מצליח להתחבר לאזור האישי', description: 'מופיעה הודעת שגיאה לאחר הזנת הסיסמה', status: 'closed', createdAt: '2026-10-20T07:10:00.000Z' },
  { title: 'חשבונית כפולה', description: 'חויבתי פעמיים עבור אותה הזמנה', status: 'closed', createdAt: '2026-10-22T08:25:00.000Z' },
  { title: 'בקשה להחזר כספי', description: 'המוצר הוחזר לפני שבועיים וטרם התקבל זיכוי', status: 'in_progress', createdAt: '2026-10-24T09:40:00.000Z' },
  { title: 'שינוי מספר טלפון', description: null, status: 'closed', createdAt: '2026-10-27T11:05:00.000Z' },
  { title: 'הנחה של 10% לא חושבה', description: 'קוד הקופון הוזן אך המחיר לא השתנה', status: 'open', createdAt: '2026-10-29T12:30:00.000Z' },
  { title: 'המוצר אזל מהמלאי', description: 'מתי צפוי להגיע מלאי חדש?', status: 'closed', createdAt: '2026-11-02T06:50:00.000Z' },
  { title: 'תקלה באפליקציה', description: 'האפליקציה נסגרת בעת פתיחת עגלת הקניות', status: 'in_progress', createdAt: '2026-11-04T13:15:00.000Z' },
  { title: 'ביטול הזמנה', description: 'מבקש לבטל את ההזמנה לפני המשלוח', status: 'closed', createdAt: '2026-11-06T09:00:00.000Z' },
  { title: 'חיוב לא מזוהה', description: 'מופיע חיוב שאינני מכיר בכרטיס האשראי', status: 'in_progress', createdAt: '2026-11-09T10:20:00.000Z' },
  { title: 'שאלה על אחריות', description: null, status: 'open', createdAt: '2026-11-11T07:45:00.000Z' },
  { title: 'פריט פגום', description: 'המוצר הגיע עם פגם באריזה', status: 'open', createdAt: '2026-11-13T08:15:00.000Z' },
  { title: 'עדכון כתובת', description: 'מבקש לעדכן את כתובת המשלוח בחשבון', status: 'closed', createdAt: '2026-11-14T09:30:00.000Z' },
  { title: 'משלוח מתעכב', description: 'ההזמנה טרם הגיעה', status: 'in_progress', createdAt: '2026-11-15T10:45:00.000Z' },
  { title: 'חשבונית חסרה', description: 'לא קיבלתי חשבונית עבור ההזמנה האחרונה', status: 'open', createdAt: '2026-11-16T10:00:00.000Z' },
  { title: 'בקשה לחשבונית מס מתוקנת', description: 'שם החברה בחשבונית שגוי', status: 'in_progress', createdAt: '2026-11-18T11:10:00.000Z' },
  { title: 'החלפת מידה', description: 'הנעליים קטנות במידה אחת', status: 'open', createdAt: '2026-11-20T12:00:00.000Z' },
  { title: 'שגיאה בשדה user_id בטופס', description: 'הטופס לא נשלח בגלל שדה מזהה המשתמש', status: 'open', createdAt: '2026-11-20T12:00:00.000Z' },
  { title: 'עדכון פרטי תשלום', description: null, status: 'closed', createdAt: '2026-11-23T08:35:00.000Z' },
  { title: 'מוצר שגוי נשלח', description: 'קיבלתי צבע שונה מזה שהוזמן', status: 'in_progress', createdAt: '2026-11-25T14:05:00.000Z' },
  { title: 'בקשה לשיחה חוזרת', description: 'אשמח שנציג יחזור אליי בשעות הבוקר', status: 'open', createdAt: '2026-11-27T09:55:00.000Z' },
  { title: 'קוד קופון לא עובד', description: null, status: 'open', createdAt: '2026-11-30T10:40:00.000Z' },
  { title: 'הזמנה לא התקבלה', description: 'הסטטוס מראה שנמסר אך החבילה לא הגיעה', status: 'in_progress', createdAt: '2026-12-02T11:25:00.000Z' },
  { title: 'שאלה על משלוח לחו״ל', description: 'האם אפשר לשלוח לקפריסין?', status: 'closed', createdAt: '2026-12-04T07:15:00.000Z' },
  { title: 'תקלה בהתראות מייל', description: 'לא מתקבלות הודעות על סטטוס ההזמנה', status: 'open', createdAt: '2026-12-07T13:50:00.000Z' },
  { title: 'החזרת מוצר', description: 'איך מחזירים מוצר שנרכש בחנות?', status: 'in_progress', createdAt: '2026-12-09T08:05:00.000Z' },
];
