# דוח אימות

- **תאריך:** 2026-12-15
- **Commit:** `b4d5abc` (‏main). אין שינויים שלא נכנסו ל־commit, והבדיקות רצו על הקוד שב־main.
- **Docker Compose:** v2.13.0
- **מערכת הפעלה:** Windows 11 Home (Docker Desktop)

## תוצאות

לא נמדדו משכי זמן בריצה הזאת.

| שלב | פקודה | תוצאה | הערה |
| --- | --- | --- | --- |
| 1. backend lint | `npm run lint` | עבר | |
| 1. backend typecheck | `npm run typecheck` | עבר | כולל `tsoa spec-and-routes` |
| 1. backend build | `npm run build` | עבר | |
| 1. backend unit | `npm test` | עבר | 3 קבצים, 77 בדיקות |
| 1. frontend lint | `npm run lint` | עבר | |
| 1. frontend typecheck | `npm run typecheck` | עבר | |
| 1. frontend build | `npm run build` | עבר | |
| 1. frontend React | `npm test` | עבר | 16 קבצים, 104 בדיקות |
| 1. e2e typecheck | `npx tsc -p tsconfig.json --noEmit` | עבר | |
| 2. אינטגרציה backend | `docker compose -f compose.test.yaml run --rm --build backend-test` | עבר | lint, typecheck, unit 77/77, אינטגרציה מול MySQL נפרד 76/76 |
| 2. frontend בקונטיינר | `docker compose -f compose.test.yaml run --rm --build frontend-test` | עבר | lint, typecheck ו־104/104 |
| 2. ניקוי | `docker compose -f compose.test.yaml down` | עבר | |
| 3. דפדפן | `docker compose -f compose.e2e.yaml run --rm --build playwright` | עבר | 7/7, כולל פריסה במסך רחב ובמסך צר ו־Swagger Try it out |
| 3. ניקוי | `docker compose -f compose.e2e.yaml down` | עבר | |
| 4. עלייה נקייה | `WEB_PORT=8090 docker compose -p service-tickets-verify up --build -d --wait` | עבר | volume חדש. הפרויקט של הדמו לא נגעו בו |
| 4. HTML | `GET /` | עבר | 200, ‏`text/html`, ‏`<html lang="he" dir="rtl">` |
| 4. דפדוף | `POST /api/tickets/search` עמודים 1, 2, 3 | עבר | 200, total 25, ‏10/10/5 פריטים |
| 4. סינון | `POST /api/tickets/search` עם `{"search":"חשבונית","status":"open"}` | עבר | total 1, רק "חשבונית חסרה" (נשלח מ־Node כ־UTF-8) |
| 4. OpenAPI | `GET /api/openapi.json`, `GET /api/docs/` | עבר | בדיוק שלוש הפעולות, השרת `/api`, docs מחזיר 200 |
| 5. כתיבה | `POST /api/tickets`, `PATCH /api/tickets/status` | עבר | 201 (id 27, ‏"בדיקת שמירה"), ‏200 (id 24 → closed) |
| 5. הפעלה מחדש | `down` בלי `-v`, ואז `up -d --wait` | עבר | |
| 5. שמירת נתונים | `POST /api/tickets/search` | עבר | total 27, פנייה 27 קיימת עם אותו `created_at`, פנייה 24 נשארה closed. בלוג של migrate: `Demo data already present; seed skipped` |
| 5. ניקוי | `docker compose -p service-tickets-verify down -v` | עבר | |
| 6. תלויות | `npm audit` בכל חבילה | עבר | frontend ו־e2e: ‏0. ‏backend: ‏5 moderate, אותם ממצאים שמתועדים ב־README (typeorm, ‏@tsoa/cli) |

**סיכום:** 24 עברו, 0 נכשלו, 0 דולגו.

## כשלים

אין.

## מגבלות ידועות

- בבדיקת ה־smoke, בקשות עם עברית שנשלחו ב־curl מתוך Git Bash הגיעו בקידוד שגוי: הסינון החזיר 0 ופנייה 26 נשמרה עם הכותרת `?????`. אותן בקשות שנשלחו מ־Node כ־UTF-8 עברו (שורות הסינון והכתיבה למעלה). זו בעיה בפקודת הבדיקה, לא באפליקציה. בדיקות האינטגרציה ו־Playwright שולחות ומאמתות עברית ועברו. הפנייה השגויה נמחקה עם המסד הזמני.
- לא נבדקה בדפדפן החלפה של env.js בזמן deploy.
- תצוגת מחשב ותצוגה צרה נבדקו רק ב־Playwright, לא ידנית.
- Fallow לא נכלל בדוח הזה. זו סקירת רשות, והממצאים הידועים מוסברים ב־README.
