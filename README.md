# תפעול השקעות

אתר React סטטי: חומר לימוד, מושגים, מבדקים ותרגילים, ומחשבונים שמראים כל שלב. כל החישובים מתבצעים בדפדפן, ושום נתון לא נשלח.

- `npm install`, `npm run dev` ואז http://localhost:5190
- `npm test` בודק את החישובים ואת התשובות של המבדקים
- `npm run build` בונה ל-`dist`

`src/engine.js` מכיל את כל החישובים, `src/data.js` את כללי הסיווג והמונחים, ו-`src/learn` את חומר הלימוד. הקריינות של הסרטונים נמצאת ב-`public/voice`.

התיקייה `skill/investment-operations` היא סקיל ל-AI. `npm run skill` אורז אותה ל-`public/skill` (ZIP וקובץ טקסט אחד), וזה קורה לבד לפני `dev` ו-`build`.
