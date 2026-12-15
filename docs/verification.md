# דוח אימות

- **תאריך:** 2026-12-15
- **Commit:** `89aac78`. ב־working tree היו 53 קבצים עם שינויים שלא נכנסו ל־commit (המעבר ל־axios, הסרת קוד מת ו־env.js), והבדיקות רצו על המצב הזה.
- **Docker Compose:** v2.13.0
- **מערכת הפעלה:** Windows 11 Home (Docker Desktop)

## תוצאות

| שלב | פקודה | תוצאה | משך | הערה |
| --- | --- | --- | --- | --- |
| 1. backend lint | `npm run lint` | עבר | 9s | |
| 1. backend typecheck | `npm run typecheck` | עבר | 13s | |
| 1. backend build | `npm run build` | עבר | 10s | |
| 1. backend unit | `npm test` | עבר | 4s | 3 קבצים, 77 בדיקות |
| 1. frontend lint | `npm run lint` | עבר | 12s | |
| 1. frontend typecheck | `npm run typecheck` | עבר | 9s | |
| 1. frontend build | `npm run build` | עבר | 11s | |
| 1. frontend React | `npm test` | עבר | 28s | 15 קבצים, 104 בדיקות |
| 2. אינטגרציה backend | `docker compose -f compose.test.yaml run --rm --build backend-test` | עבר | 72s | unit 77/77, אינטגרציה מול MySQL נפרד 76/76 |
| 2. frontend בקונטיינר | `docker compose -f compose.test.yaml run --rm --build frontend-test` | עבר | 59s | lint, typecheck ו־104/104 |
| 2. ניקוי | `docker compose -f compose.test.yaml down` | עבר | | |
| 3. דפדפן | `docker compose -f compose.e2e.yaml run --rm --build playwright` | עבר | 176s | 7/7 |
| 3. ניקוי | `docker compose -f compose.e2e.yaml down` | עבר | | |
| 4. עלייה נקייה | `WEB_PORT=8090 docker compose -p service-tickets-verify up --build -d` | עבר | 68s | volume חדש, הפרויקט של הדמו לא נגעו בו |
| 4. HTML | `GET /` | עבר | | `<html lang="he" dir="rtl">` |
| 4. דפדוף | `POST /api/tickets/search` עמודים 1, 2, 3 | עבר | | 200, total 25, ‏10/10/5 פריטים |
| 4. OpenAPI | `GET /api/openapi.json`, `GET /api/docs/` | עבר | | בדיוק שלוש הפעולות, docs מחזיר 200 |
| 4. הגדרות זמן ריצה | `GET /environment/env.js` | עבר | | 200 |
| 5. כתיבה | `POST /api/tickets`, `PATCH /api/tickets/status` | עבר | | 201 (id 26), ‏200 (id 24 → closed) |
| 5. הפעלה מחדש | `down` בלי `-v`, ואז `up -d` | עבר | 37s | |
| 5. שמירת נתונים | `POST /api/tickets/search` | עבר | | total 26, הפנייה החדשה קיימת עם אותו `created_at`, id 24 נשאר closed, בלוג של migrate: `Demo data already present; seed skipped` |
| 5. ניקוי | `docker compose -p service-tickets-verify down`, `docker volume rm service-tickets-verify_mysql-data` | עבר | | |

**סיכום:** 22 עברו, 0 נכשלו, 0 דולגו.

## כשלים

אין.

## מגבלות ידועות

- הכותרת העברית של הפנייה שנוצרה בבדיקת השמירה נשמרה כ־`?????`. הסיבה היא ש־Git Bash ב־Windows העביר ל־curl את הארגומנט העברי בקידוד הלא נכון, לפני שהבקשה יצאה. זו בעיה בפקודת הבדיקה, לא באפליקציה: בדיקות האינטגרציה ו־Playwright שולחות ומאמתות עברית ועברו. הבדיקה עצמה (שמירה אחרי down/up) תקפה.
- לא נבדקה בדפדפן החלפה של env.js בזמן deploy. נבדק רק שקובץ מוחלף מוגש (בבדיקה ידנית קודמת עם override של Compose) ושהאפליקציה עובדת עם קובץ ברירת המחדל (Playwright).
- לא נבדקו ידנית תצוגת מחשב ותצוגה צרה.
- Fallow לא נכלל בבדיקה הזאת. הוא רץ קודם בנפרד, והממצאים שנשארו מוסברים בדיון על הסרת הקוד המת.
