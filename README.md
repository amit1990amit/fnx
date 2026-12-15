# פניות שירות

מסך אחד לניהול פניות שירות בעברית: רשימה עם חיפוש בכותרת, סינון לפי סטטוס, דפדוף (10 פניות בעמוד), שינוי סטטוס מיידי ויצירת פנייה.

**טכנולוגיות:** React 19 + Vite + TanStack Query + CSS Modules · Node.js 24 + Express 5 + tsoa (OpenAPI 3) · MySQL 8.4 + TypeORM · Nginx · Docker Compose.

## הפעלה

דרוש רק Docker Desktop (כולל Windows). אין צורך ב־Node, ב־MySQL מקומי, ב־SQL ידני או בקובץ `.env`.

```bash
git clone https://github.com/amit1990amit/fnx.git
cd fnx
docker compose up --build
```

ההפעלה הראשונה לוקחת כמה דקות, כי Docker מוריד ובונה את כל מה שצריך.

- **Node או MySQL שכבר מותקנים במחשב לא משפיעים.** הפקודה זהה. Docker מריץ גרסאות קבועות משלו (Node 24.24, MySQL 8.4) בתוך קונטיינרים. ה־MySQL של הפרויקט לא פותח פורט במחשב, כך שאין התנגשות עם MySQL מקומי, גם לא על 3306.
- **פורט 8080 תפוס:** אפשר לבחור פורט אחר. ב־Bash: `WEB_PORT=9090 docker compose up --build`. ב־PowerShell: `$env:WEB_PORT=9090` ואחריו `docker compose up --build`. במקרה כזה הכתובות שבטבלה למטה עוברות לפורט החדש.

| כתובת | מה יש שם |
| --- | --- |
| http://localhost:8080 | המסך |
| http://localhost:8080/api/docs/ | Swagger UI (כולל Try it out) |
| http://localhost:8080/api/openapi.json | מפרט OpenAPI |

סדר העלייה: ‏MySQL תקין ← `migrate` (משתמש ה־owner: מריץ migrations ומכניס 25 פניות לדוגמה פעם אחת, ואז מסתיים) ← `db-init` (‏root: יוצר את משתמש ה־runtime עם הרשאות מינימליות, ואז מסתיים) ← ‏backend (משתמש runtime בלבד) ← ‏web. שני השלבים החד־פעמיים רצים בכל הפעלה, ואין להם השפעה כשאין מה לשנות. אם אחד מהם נכשל, ה־backend לא עולה, והסיבה מופיעה ב־`docker compose logs migrate db-init`. רק פורט 8080 נפתח, ורק ל־`127.0.0.1`.

ערכי ברירת המחדל (סיסמאות מקומיות בלבד) נמצאים ב־[compose.yaml](compose.yaml). כדי לשנות אותם, העתיקו את [.env.example](.env.example) ל־`.env`. ‏`DB_USER` חייב להיות שונה מ־`DB_MIGRATION_USER`, ובסיסמאות אסור שיהיה גרש. ‏volume קיים מגרסה שלא הפרידה בין המשתמשים עובר לגרסה הזו בלי פעולה ידנית ובלי לאבד נתונים.

### עצירה, נתונים ואיפוס

```bash
docker compose down        # עצירה בטוחה. הנתונים נשמרים ב־volume בשם mysql-data
docker compose up -d       # הפעלה מחדש. הנתונים וה־seed לא משתנים
```

`docker compose up --build` בלי `-d` משאיר את הטרמינל פתוח עם הלוגים. לעצירה לוחצים `Ctrl+C` באותו טרמינל, ואחר כך מריצים `docker compose down` כדי להסיר את הקונטיינרים ואת הרשת.

> ⚠️ **איפוס הרסני:** `docker compose down -v` מוחק את ה־volume ואת **כל** הפניות, כולל פניות שנוצרו ידנית. בהפעלה הבאה ייווצרו שוב 25 פניות הדמו. האפליקציה עצמה אף פעם לא מוחקת נתונים.

### הגדרות לפי סביבה (env.js)

ה־frontend קורא הגדרות בזמן ריצה מהקובץ [frontend/public/environment/env.js](frontend/public/environment/env.js). הקובץ לא נכנס ל־bundle: `index.html` טוען אותו לפני האפליקציה, הוא מגדיר `window.__ENV__`, ו־[frontend/src/environment/env.ts](frontend/src/environment/env.ts) בודק אותו בעלייה ונכשל עם שם המפתח החסר. לכן image אחד משרת את כל הסביבות, ובכל deploy מחליפים רק את הקובץ. Nginx מגיש אותו עם `Cache-Control: no-store`, כך שערך חדש נקלט בטעינה הבאה של הדף.

החלפה ב־Compose:

```yaml
  web:
    volumes:
      - ./deploy/staging/env.js:/usr/share/nginx/html/environment/env.js:ro
```

ב־GitOps (למשל Kubernetes) שומרים `env.js` לכל סביבה ב־repo של ה־deploy, יוצרים ממנו ConfigMap ומרכיבים אותו לאותו נתיב עם `subPath: env.js`. בקובץ הזה שמים רק ערכים ציבוריים: כל דפדפן יכול לקרוא אותו, ולכן אסור לשים בו סודות.

## מבנה

```
compose.yaml            אפליקציה: mysql, migrate, db-init, backend, web (Nginx)
compose.test.yaml       בדיקות backend ו־frontend מול MySQL זמני
compose.e2e.yaml        בדיקות דפדפן: שתי סביבות מבודדות ו־Playwright
contracts/              מקרי אימות משותפים לבדיקות הדפדפן ולבדיקות ה־API
backend/src/
  controllers/ dto/ models/ services/ repositories/ entities/ errors/ validation/
  interfaces/ types/    ממשקים וטיפוסי עזר שאינם DTO או מודל (config, DI, לוג, שדות שגיאה)
  functions/ classes/   פונקציות עזר לפי נושא ומחלקות עזר (ConfigError, ControllerContainer...)
  main.ts               הפעלת ה־API (משתמש runtime)
  migrate.ts            הכנת המסד: migrations ו־seed (משתמש owner, שירות migrate)
  infrastructure/       config, database (DataSource, migrations, seed), di (ioc), http (app, middleware, swagger)
  generated/            נוצר ע"י tsoa (לא ב־git)
frontend/src/
  App.tsx main.tsx format.ts
  api/ hooks/ components/ validation/
  utils/                httpClient.ts: מופע axios יחיד עם timeout וסיווג שגיאות
  environment/          ENV: הגדרות זמן ריצה מ־public/environment/env.js
  lang/                 טקסטים בעברית
  constants/            ערכים קבועים: מגבלות אורך, הודעות, שאילתה התחלתית, timeout
  enums/ interfaces/ types/   ‏enums (const objects), ממשקי API, שאילתה ו־props, טיפוסי עזר
  functions/ classes/   פונקציות עזר (שגיאות HTTP, פורמט, עימוד, מפתחות cache) ומחלקת ApiError
e2e/tests/              תרחישי Playwright
```

‏`main.ts` ו־`migrate.ts` נמצאים בכוונה ישירות תחת `backend/src/`. אלה נקודות הכניסה של התהליכים (`node dist/main.js`, `node dist/migrate.js`). הם רק מחברים את התשתית, וטבלת התיקיות ב־AGENTS.md לא מקצה להם תיקייה.

## החלטות תכנון

- **חוזה אחד ל־API.** ה־DTOs וה־controller של tsoa הם מקור האמת לנתיבים, לאימות הבסיסי ולתיעוד ב־Swagger. כללים שהאימות הגנרי לא מכסה (כותרת שנחתכת לפני בדיקת אורך, ספירת code points, מספר שלם בטוח) נבדקים ב־`validation/TicketValidation.ts`, שה־service קורא לה.
- **כל הפרמטרים בגוף הבקשה.** אין פעולות GET ואין פרמטרים ב־URL (לא path ולא query). הרשימה היא `POST /api/tickets/search` ומזהה הפנייה לשינוי סטטוס נשלח בגוף. כך ערכי חיפוש ומזהים לא נשמרים ביומני גישה, בהיסטוריית הדפדפן או ב־cache של proxy. ‏tsoa מוגדר עם `bodyCoercion: false`, ולכן `"2"` לא מתקבל כמספר.
- **מודלים בין controller ל־service.** ה־controller לא מעביר DTO ל־service. הוא יוצר מחלקת מודל מ־`models/` (`CreateTicketModel`, `ListTicketsModel`, `UpdateTicketStatusModel`) עם השדות המותרים בלבד, ומעביר אותה.
- **שכבות.** ‏controller ← service ← ממשק repository ← מימוש TypeORM. ה־service לא מכיר HTTP ולא מכיר את מסד הנתונים, ולכן נבדק עם repository מזויף. התלויות מוזרקות בבנאי מתוך composition root קטן (`infrastructure/di/ioc.ts`), ונוצר controller חדש לכל בקשה.
- **שגיאות.** middleware אחד ב־Express מתרגם את כל הכשלים ל־`{code, message, fieldErrors?}` עם הודעות בעברית. שגיאה בלתי צפויה נרשמת בלוג פעם אחת עם request ID, בלי SQL, stack או תוכן הבקשה.
- **מסד נתונים.** הסכמה נוצרת רק ב־migrations (`synchronize` כבוי). המסד מוגדר ב־utf8mb4, יש אינדקס על `(created_at, id)` והמיון הוא `created_at DESC, id DESC`. מחרוזת החיפוש עוברת escape, כך ש־`%`, `_` ו־`\` נחשבים לתווים רגילים. ה־seed רץ בטרנזקציה יחד עם סמן שנשמר במסד, ולכן לא משכפל נתונים ולא מאפס אותם.
- **צד לקוח.** הטיוטה של החיפוש מופרדת מהשאילתה שהופעלה. מפתח הרשימה ב־cache הוא `[search, status, page]`. ה־AbortSignal מועבר ל־axios instance ‏(`frontend/src/utils/httpClient.ts`), כך שתשובה ישנה לא דורסת חיפוש חדש. ‏mutations לא מנסות שוב אוטומטית. שינוי סטטוס מנוהל בכל שורה בנפרד ומבוטל בכשל. אחרי כל כתיבה מוצלחת הרשימה הנוכחית נטענת מחדש.
- **אימות בשני הצדדים.** אותם כללים ואותן הודעות בדפדפן ובשרת. [contracts/validation-cases.json](contracts/validation-cases.json) מריץ את אותם מקרים מול הוולידטור בדפדפן ומול ה־API.

## דוגמאות API

```bash
curl -X POST http://localhost:8080/api/tickets/search -H "Content-Type: application/json" \
  -d '{"page":1,"search":"חשבונית","status":"open"}'
# {"items":[{"id":14,"title":"חשבונית חסרה","description":"…","status":"open","created_at":"2026-11-16T10:00:00.000Z"}],"page":1,"pageSize":10,"total":1}
# כל השדות אופציונליים: '{}' מחזיר את עמוד 1 בלי סינון

curl -X POST http://localhost:8080/api/tickets -H "Content-Type: application/json" \
  -d '{"title":"חשבונית חסרה","description":"לא קיבלתי חשבונית"}'
# 201 {"id":26,"title":"חשבונית חסרה","description":"לא קיבלתי חשבונית","status":"open","created_at":"…"}

curl -X PATCH http://localhost:8080/api/tickets/status -H "Content-Type: application/json" -d '{"id":26,"status":"closed"}'
# 200 {"id":26,…,"status":"closed",…}

curl -X POST http://localhost:8080/api/tickets -H "Content-Type: application/json" -d '{"title":"ab"}'
# 400 {"code":"VALIDATION_ERROR","message":"יש לתקן את השדות המסומנים","fieldErrors":{"title":"הכותרת חייבת להכיל בין 3 ל־100 תווים"}}
```

קודי שגיאה: `VALIDATION_ERROR` (400), `INVALID_JSON` (400), `TICKET_NOT_FOUND` (404), `PAYLOAD_TOO_LARGE` (413, מעל 16KB), `UNSUPPORTED_MEDIA_TYPE` (415), `INTERNAL_ERROR` (500).

## בדיקות

כל הפקודות רצות ב־Docker בלבד. לכל אחת מהן יש פקודת ניקוי, והן לא נוגעות במסד הדמו.

```bash
# Backend: lint, typecheck, unit ואינטגרציה מול MySQL זמני (service_tickets_test)
docker compose -f compose.test.yaml run --rm --build backend-test

# Frontend: lint, typecheck ובדיקות רכיבים (Vitest, Testing Library, MSW)
docker compose -f compose.test.yaml run --rm --build frontend-test

docker compose -f compose.test.yaml down

# דפדפן (Playwright מול שתי סביבות מבודדות עם מסדי נתונים בזיכרון)
docker compose -f compose.e2e.yaml run --rm --build playwright
docker compose -f compose.e2e.yaml down
```

תוצאות הריצה האחרונה של כל הבדיקות, כולל בדיקת smoke ושמירת נתונים אחרי `down`/`up`: [docs/verification.md](docs/verification.md).

| רמה | מה נבדק |
| --- | --- |
| Unit (backend) | גבולות כותרת 2/3/100/101 אחרי trim, כותרת ריקה, תיאור חסר, 2000/2001, emoji, סטטוסים, עמודים ו־offset, ‏service עם repository מזויף (קלט לא תקין לא מגיע לשמירה) |
| אינטגרציה | Supertest מול MySQL אמיתי עם אותן migrations: מיפוי ישויות, rollback, ‏seed פעמיים, שוויון זמנים, חיפוש בעברית בכותרת בלבד, תווים מיוחדים, סינון משולב, כל מעברי הסטטוס, קלט לא תקין, 404, 500 בלי פרטים פנימיים, Swagger |
| React | Enter ולחיצה, טיוטה מול שאילתה שהופעלה, תשובות בסדר הפוך, נסה שוב, מצב ריק, מניעת שליחה כפולה, שמירת קלט בכשל, איפוס אחרי הצלחה, ביטול שינוי בשורה, חזרה לעמוד קודם, שגיאות שדה מהשרת |
| דפדפן | 10/10/5, ‏"חשבונית" + "פתוחה" ← רק "חשבונית חסרה" וסגירתה מסירה אותה, יצירה מעמוד מסונן מאפסת, שליחה לא תקינה = 0 בקשות, פריסה במסך רחב ובמסך צר, Swagger Try it out, ‏11 פניות פתוחות ← חזרה מעמוד 2 לעמוד 1 |

### סקירת קוד מת וכפילויות (Fallow, לא חובה)

הסקירה רצה ב־Docker עם גרסה מוצמדת, על תיקייה שמחוברת לקריאה בלבד, ולא משנה קבצים:

```bash
docker run --rm -v "$PWD/backend:/repo:ro" -w /repo node:24.24.0-alpine npx -y fallow@3.58.0 dead-code
docker run --rm -v "$PWD/backend:/repo:ro" -w /repo node:24.24.0-alpine npx -y fallow@3.58.0 dupes
# אותו דבר עבור frontend ו־e2e
```

תוצאות הריצה האחרונה (15/12/2026), אחרי בדיקה ידנית: אין קוד מת ואין תלויות שלא בשימוש. ב־frontend וב־e2e אין כפילויות, ו־e2e נקי לגמרי. הממצאים שנשארו מוסברים כאן:
- ‏`src/migrate.ts` מסומן כקובץ שלא בשימוש. זו נקודת כניסה ש־Compose מריץ (`node dist/migrate.js`), ו־Fallow לא קורא את compose.yaml.
- ‏exports שמסומנים כ"לא בשימוש" (קבועי אורך, פונקציות עזר וטיפוסים של חתימות) משמשים בתוך הקובץ שלהם, ולכן אין בהם קוד מת.
- ‏`up`, ‏`down` ו־`name` ב־migration נקראים על ידי TypeORM, ולכן Fallow לא רואה מי משתמש בהם.
- כפילות ב־`src/generated/routes.ts`, קובץ שנוצר על ידי tsoa ולא עורכים אותו ידנית.
- כפילות של 9 שורות בין `main.ts` ל־`migrate.ts`: טעינת ההגדרות וההתחברות למסד עם אותם ניסיונות חוזרים. נשארה בכוונה, כי יש רק שתי נקודות כניסה ופונקציה משותפת לא הייתה מפשטת את הקוד.

לפיתוח מקומי בלי Docker נדרש Node 22.12 ומעלה: `npm ci` בכל תיקייה, ואז `npm run dev` ב־frontend (עם proxy ל־`localhost:3000`).

## סקירת אבטחה (OWASP Top 10 2025)

זו רשימת בדיקה לפרויקט דמו מקומי. אין כאן הסמכה.

| סיכון | מה מומש | מגבלות |
| --- | --- | --- |
| A01 Access control | רק שלוש פעולות. שדות שניתן לכתוב מוגדרים ב־whitelist (`throw-on-extras`), ושדות עודפים נדחים | אין זהות: כל מי שמגיע לשרת יכול לקרוא ולעדכן |
| A02 Misconfiguration | proxy מאותו origin, ‏CSP ו־nosniff/DENY על התשובות, `x-powered-by` כבוי, MySQL ללא פורט חיצוני, רק 127.0.0.1:8080. שני משתמשי מסד: ה־owner (`DB_MIGRATION_USER`) משמש רק את שלב `migrate`. ה־API מתחבר כ־`DB_USER`, עם `SELECT, INSERT` ו־`UPDATE (status)` על `tickets` בלבד, בלי DELETE, ‏DDL, ‏`seed_markers` או טבלת ה־migrations. ‏`db-init` מאפס את ההרשאות האלה בכל הפעלה. החיבור למסד מוצפן ב־TLS | פרטי ה־owner ו־root נמצאים בהגדרות ה־Compose של השלבים החד־פעמיים. ה־TLS משתמש בתעודה ש־MySQL יוצר לעצמו, בלי אימות, מה שמספיק לרשת Compose פרטית. מסד מרוחק ידרוש CA אמין. דפי 502/504 ש־Nginx מייצר בעצמו (כשה־backend לא זמין) הם HTML בלי כותרות האבטחה של ה־API, והלקוח מציג במקומם הודעה כללית. ל־`/assets/` יש רק `nosniff`. ב־Swagger UI ה־CSP מתיר `style-src 'unsafe-inline'`, ש־Swagger UI צריך |
| A03 Supply chain | lockfiles, ‏`npm ci`, גרסאות מוצמדות ו־images מוצמדים לפי tag. ‏`npm audit` (14/12/2026): ‏frontend ו־e2e ‏0 ממצאים | ‏backend: ‏5 ממצאי moderate, מתוכם 3 ב־runtime: ‏typeorm 0.3.31 → glob/minimatch (‏GHSA-3g3m-2fjr-6pw4, ‏GHSA-c6wh-w8c3-cv3g, ‏GHSA-g3hv-75wg-m249, ‏GHSA-c859-jr93-m5j4). נתיב ה־glob לא מופעל, כי entities ו־migrations מוגדרים כמחלקות ולא כתבניות נתיב. השאר ב־@tsoa/cli (כולל ts-deepmerge, ‏GHSA-87mf-gv2c-c62c), כלי build שלא נכלל ב־image. התיקון זמין רק ב־typeorm 1.x או ב־@tsoa/cli 7 RC, שינויים שוברים שלא בוצעו. אין הצמדה לפי digest |
| A04 Cryptography | אין סודות בקוד או בבנדל. ערכי הדמו מוגדרים ב־compose ונועדו לשימוש מקומי בלבד | HTTP בלבד. לפני כל שימוש מרוחק נדרש TLS |
| A05 Injection | כל ערכי ה־SQL נשלחים כפרמטרים, ה־LIKE עובר escape, המיון קבוע בשרת, React מציג טקסט בלבד | — |
| A06 Insecure design | גוף בקשה עד 16KB, ‏`pageSize` קבוע 10, תקרה למספר עמוד, אימות בשרת, מניעת שליחה כפולה | אין הגבלת קצב (rate limiting). לפני שימוש מחוץ למחשב המקומי צריך להוסיף אחת |
| A07 Authentication | לא נדרש במטלה | אין בידוד בין משתמשים. אסור לפרסום ציבורי |
| A08 Integrity | migrations ו־seed נבדקים בבדיקות. שדות שהשרת מנהל (`id`, `status`, `created_at`) נדחים ביצירה | — |
| A09 Logging | שורת JSON לכל בקשה: request ID, ‏route, ‏status ומשך. שגיאות נרשמות בלי תוכן הבקשה, בלי טקסט החיפוש ובלי פרטי התחברות. הלוג של TypeORM כבוי (הוא כתב פרמטרים) | אין התראות חיצוניות |
| A10 Exceptional conditions | טיפול שגיאות מרכזי, המתנה מוגבלת למסד, טרנזקציות עם rollback, ‏500 גנרי. שאילתות הרשימה (שורות וספירה) מוגבלות ל־5 שניות עם `MAX_EXECUTION_TIME`, ו־Nginx מנתק את הבקשה אחרי 15 שניות | ‏`MAX_EXECUTION_TIME` חל ב־MySQL רק על SELECT. כתיבות קצרות ומוגבלות רק ב־timeout של Nginx |

## מגבלות ידועות

- ‏Swagger UI פתוח (`API_DOCS_ENABLED=true`) כי זו סביבת דמו מקומית.
- העמוד הנוכחי והחיפוש לא נשמרים בכתובת, ולכן רענון הדף מחזיר לעמוד 1.
- מניעת יצירה כפולה קיימת בצד הלקוח בלבד: הכפתור מושבת והגשה נוספת נחסמת עד שהבקשה מסתיימת. השרת לא מזהה שתי בקשות POST זהות, ולכן קריאה כפולה ישירה ל־API (למשל מ־Swagger) תיצור שתי פניות. אחרי תקלת רשת ביצירה הלקוח לא שולח שוב אוטומטית ומציג אזהרה שייתכן שהפנייה נשמרה. פתרון מלא דורש מפתח idempotency שנשמר בשרת עם אינדקס ייחודי. הוא לא מומש כי המשימה לא דורשת אותו, והוא מוסיף עמודה, migration ושינוי בחוזה ה־API.
- tsoa 6.6 מתקין את Express ואת hapi כתלויות runtime של `@tsoa/runtime`. בפועל רק Express בשימוש.
