# דוח אימות

- **תאריך:** 15/12/2026
- **Commit:** `a712f13` (‏main)
- **Docker Compose:** v2.13.0
- **מערכת הפעלה:** Windows 11 Home 10.0.26300, Docker Desktop
- **Node מקומי:** v26.15.0. הפרויקט דורש `>=22.12`. בתוך Docker רץ Node 24.24.0.

## תוצאות

| שלב | פקודה | תוצאה | משך | הערה |
| --- | --- | --- | --- | --- |
| 1. סטטי, backend | `npm run lint` | עבר | 6s | |
| 1. סטטי, backend | `npm run typecheck` | עבר | 6s | כולל `tsoa spec-and-routes` |
| 1. סטטי, backend | `npm run build` | עבר | 6s | |
| 1. סטטי, backend | `npm test` | עבר | 2s | 77/77 |
| 1. סטטי, frontend | `npm run lint` | עבר | 5s | |
| 1. סטטי, frontend | `npm run typecheck` | עבר | 4s | |
| 1. סטטי, frontend | `npm run build` | עבר | 5s | |
| 1. סטטי, frontend | `npm test` | עבר | 15s | 99/99 |
| 2. אינטגרציה | `docker compose -f compose.test.yaml run --rm --build backend-test` | עבר | 33s | lint, typecheck, unit: 77/77, אינטגרציה מול MySQL זמני: 76/76 |
| 2. אינטגרציה | `docker compose -f compose.test.yaml run --rm --build frontend-test` | עבר | 26s | lint, typecheck, React: 99/99 |
| 2. אינטגרציה | `docker compose -f compose.test.yaml down` | עבר | 4s | |
| 3. דפדפן | `docker compose -f compose.e2e.yaml run --rm --build playwright` | עבר | 58s | Playwright: 7/7 |
| 3. דפדפן | `docker compose -f compose.e2e.yaml down` | עבר | 6s | |
| 4. Smoke | `WEB_PORT=8090 docker compose -p service-tickets-verify up --build -d` | עבר | 28s | פרויקט נפרד עם volume חדש. מסד הדמו לא נגע |
| 4. Smoke | `GET http://localhost:8090/` | עבר | <1s | 200, `text/html`, `<html lang="he" dir="rtl">` |
| 4. Smoke | `POST /api/tickets/search` עם `{"page":1}`, `{"page":2}`, `{"page":3}` | עבר | <1s | 200, ‏`total=25`, ‏10/10/5 פניות |
| 4. Smoke | `POST /api/tickets/search` עם `{"search":"חשבונית","status":"open"}` | עבר | <1s | `total=1`, רק "חשבונית חסרה" |
| 4. Smoke | `GET /api/openapi.json` | עבר | <1s | בדיוק שלוש פעולות: `POST /tickets/search`, `POST /tickets`, `PATCH /tickets/status`. השרת הוא `/api` |
| 4. Smoke | `GET /api/docs/` | עבר | <1s | 200 |
| 5. שמירת נתונים | `POST /api/tickets`, `PATCH /api/tickets/status`, `down` (בלי `-v`), `up -d` | עבר | 19s | פנייה 26 נוצרה (201) ופנייה 24 שונתה ל־`closed` (200). אחרי ההפעלה מחדש פנייה 26 קיימת עם אותו `created_at` (`2026-12-15T18:59:50.917Z`), פנייה 24 נשארה `closed`, ‏`total=26`. ה־migrate דיווח `Demo data already present; seed skipped` |
| 5. ניקוי | `docker compose -p service-tickets-verify down`, `docker volume rm service-tickets-verify_mysql-data` | עבר | <5s | נמחק רק ה־volume של פרויקט הבדיקה. ה־volume `service-tickets_mysql-data` של הדמו נשאר |

**סיכום: 21 עברו, 0 נכשלו, 0 דולגו.**

גופי הבקשות בעברית נשלחו ל־curl מקבצי UTF-8 (`--data-binary @file`), כי curl ב־Windows ממיר עברית שמגיעה כארגומנט בשורת הפקודה לקידוד ANSI.

## מגבלות ידועות

- **Fallow** (סקירה אופציונלית): לא נכלל בריצה הזו. הריצה האחרונה שלו מתוארת ב־README.
- **פריסה רגילה ומסך צר:** נבדקו רק דרך Playwright, לא ידנית.
- **מסד הדמו:** לא נבדק בריצה הזו. ה־smoke ובדיקת שמירת הנתונים רצו על אותו `compose.yaml` בפרויקט Compose נפרד, עם volume משלו שנמחק בסוף.
- **מצב הדמו:** רץ לפני הבדיקה ונשאר רץ. הבדיקה לא עצרה אותו ולא שינתה את הנתונים שלו.
