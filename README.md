# מחשבוני תפעול השקעות

אתר React סטטי. כל החישובים מתבצעים בדפדפן, ושום נתון לא נשלח.

- `npm install`, `npm run dev` ואז http://localhost:5190
- `npm test` בודק את מנוע החישוב
- `npm run build` בונה ל-`dist`

`src/engine.js` מכיל את כל החישובים, `src/data.js` את כללי הסיווג והמונחים.

התיקייה `skill/investment-operations` היא סקיל ל-AI. `npm run skill` אורז אותה ל-`public/skill` (ZIP וקובץ טקסט אחד), וזה קורה לבד לפני `dev` ו-`build`.
