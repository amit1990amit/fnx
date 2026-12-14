# דוח אימות

- **תאריך:** 14/12/2026
- **Commit:** `f485fe3` (בנוסף, שינוי שלא נכנס ל־commit: `.claude/skills/verify-handoff/`, שלא משפיע על הקוד)
- **Docker Compose:** v2.13.0
- **מערכת הפעלה:** Windows 11 Home 10.0.26300, Docker Desktop
- **Node מקומי:** v26.15.0 (שודרג מ־v18.14.0 במהלך האימות). הפרויקט דורש `>=22.12`. Docker משתמש ב־24.24.0.

## תוצאות

| שלב | פקודה | תוצאה | משך | הערה |
| --- | --- | --- | --- | --- |
| 1. סטטי, backend | `npm run lint` | עבר | 7s | |
| 1. סטטי, backend | `npm run typecheck` | עבר | 10s | כולל `tsoa spec-and-routes` |
| 1. סטטי, backend | `npm run build` | עבר | 10s | |
| 1. סטטי, backend | `npm test` (מקומי) | עבר | 5s | 54/54 ב־Node 26. הריצה הקודמת נכשלה, ראו "כישלונות שנפתרו" |
| 1. סטטי, frontend | `npm run lint` | עבר | 8s | |
| 1. סטטי, frontend | `npm run typecheck` | עבר | 7s | |
| 1. סטטי, frontend | `npm run build` | עבר | 11s | |
| 1. סטטי, frontend | `npm test` (מקומי) | עבר | 18s | 81/81 ב־Node 26. הריצה ב־Node 18 נכשלה |
| 2. אינטגרציה | `docker compose -f compose.test.yaml run --rm --build backend-test` | עבר | 39s | lint, typecheck, unit: 54/54, integration מול MySQL זמני: 73/73 |
| 2. אינטגרציה | `docker compose -f compose.test.yaml run --rm --build frontend-test` | עבר | 24s | lint, typecheck, React: 81/81 |
| 2. אינטגרציה | `docker compose -f compose.test.yaml down` | עבר | 4s | |
| 3. דפדפן | `docker compose -f compose.e2e.yaml run --rm --build playwright` | עבר | 89s | Playwright: 7/7 |
| 3. דפדפן | `docker compose -f compose.e2e.yaml down` | עבר | 6s | |
| 4. Smoke | `docker compose up --build -d` | עבר | 17s | backend, web, migrate ו־db-init נוצרו מחדש. mysql והנתונים נשמרו, ה־volume לא נמחק |
| 4. Smoke | `GET http://localhost:8080/` | עבר | <1s | 200, `text/html`, `<html lang="he" dir="rtl">` |
| 4. Smoke | `GET /api/tickets?page=1..3` | עבר | <1s | 200 עם `total`. נתונים קיימים, לא seed נקי (`total=31`), ולכן לא נבדק 10/10/5 בשלב הזה |
| 4. Smoke | `GET /api/openapi.json` | עבר | <1s | שלוש פעולות: `GET /tickets`, `POST /tickets`, `PATCH /tickets/{id}/status`. השרת הוא `/api` |
| 4. Smoke | `GET /api/docs/` | עבר | <1s | 200 |
| 5. שמירת נתונים | `POST /api/tickets`, `PATCH /api/tickets/30/status`, `docker compose down` (בלי `-v`), `docker compose up -d` | עבר | 26s | ה־volume `service-tickets_mysql-data` נשמר. אחרי ההפעלה מחדש פנייה 32 קיימת עם אותו `created_at` (`2026-12-14T20:29:11.724Z`), ופנייה 30 נשארה `closed`. `total` נשאר 32. ה־migrate דיווח `Demo data already present; seed skipped` |

**סיכום: 19 עברו, 0 נכשלו, 0 דולגו.**

## כישלונות שנפתרו במהלך האימות

בריצה הראשונה עם Node 18.14 נכשלו שתי ריצות `npm test` מקומיות. הסיבה הייתה הסביבה, לא הקוד:

```
backend:  SyntaxError: The requested module 'node:util' does not provide an export named 'styleText'
frontend: SyntaxError: The requested module 'node:fs' does not provide an export named 'statfsSync'
```

אחרי השדרוג ל־Node 26.15 נכשל `npm test` ב־backend עם `Cannot find module '@rolldown/binding-win32-x64-msvc'`. תיקיית `node_modules` הותקנה לפני השדרוג, ולא הכילה את החבילה הנייטיבית של Windows, אף שהיא מופיעה ב־lockfile. אחרי `npm ci` שתי הריצות עוברות.

**לקח:** אחרי החלפת גרסת Node צריך להריץ `npm ci` בכל חבילה.

`npm ci` ב־npm 11 חוסם סקריפט התקנה אחד: `@scarf/scarf` (טלמטריה של `swagger-ui-dist`). החסימה רצויה ולא משפיעה על הפעולה.

## מגבלות ידועות

- **עימוד 10/10/5 במסד הדמו:** לא נבדק בשלב ה־smoke, כי המסד כבר מכיל 31 פניות. עימוד של seed נקי נבדק באינטגרציה ובבדיקת Playwright `fresh seed pages 10 / 10 / 5`, מול מסדים מבודדים.
- **מסד הדמו:** בשלב ה־smoke לא נוצרו ולא שונו בו פניות. בשלב 5, באישור המשתמש, נוצרה פנייה 32 ופנייה 30 שונתה ל־`closed`. השינויים נשארו במסד.
- **שלבים 2 עד 4 לא הורצו שוב ב־Node 26:** הם רצים בתוך Docker עם Node 24, ולכן החלפת Node המקומי לא משפיעה עליהם.
- **Fallow** (סקירה אופציונלית): לא הורץ.
- **פריסה רגילה ומסך צר:** נבדקו רק דרך בדיקת Playwright, לא ידנית.
- **מצב הדמו:** נשאר פועל, כמו לפני הבדיקה.
