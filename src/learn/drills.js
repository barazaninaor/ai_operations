import * as E from "../engine.js";
const R = (a, b, step = 1) => a + Math.floor(Math.random() * ((b - a) / step + 1)) * step;
const P = (a) => a[R(0, a.length - 1)];
const f = E.fmt, money = (x) => f(x, 0);
const NAMES = ["Alder", "Vega", "Lumen", "Kestrel", "Falcon", "Harbor", "Summit"];

// Every drill returns { q, a, unit, tol, why } and a new version each time.
export const DRILLS = [
  { name: "מס במקור", make() {
    const g = R(400, 9000, 50), t = P([15, 25, 30]);
    return P([0, 1]) ? { q: `הספרים רשמו דיבידנד ברוטו של ${money(g)} דולר, והבנק זיכה ${f(g * (1 - t / 100))}. מה שיעור המס שנוכה, באחוזים?`, a: t, tol: 0.1, unit: "%", why: `(${money(g)} − ${f(g * (1 - t / 100))}) ÷ ${money(g)} = ${t}%.` }
      : { q: `דיבידנד ברוטו ${money(g)} דולר, מס במקור ${t}%. כמה יזכה הבנק?`, a: g * (1 - t / 100), tol: 0.01, unit: "דולר", why: `${money(g)} × (1 − ${t}%) = ${f(g * (1 - t / 100))}. בספרים רושמים ברוטו ומס בשורה נפרדת.` };
  } },
  { name: "פיצול", make() {
    const q = R(100, 900, 100), k = P([2, 3, 4, 5]), p = R(60, 400, 20), c = q * R(30, 90, 5);
    return { q: `יש ${money(q)} מניות ${P(NAMES)} בעלות כוללת של ${money(c)} דולר ובמחיר ${p}. אחרי פיצול ${k}:1, מה העלות ליחידה?`, a: c / q / k, tol: 0.01, unit: "דולר", why: `הכמות ${money(q * k)}, והעלות הכוללת לא משתנה: ${money(c)} ÷ ${money(q * k)} = ${f(c / q / k)}. המחיר ${f(p / k)}, והשווי נשאר ${money(q * p)}.` };
  } },
  { name: "ריבית צבורה", make() {
    const c = P([3, 4, 4.5, 5, 6]), d = P([30, 45, 60, 90, 120, 150]), n = R(100, 500, 50) * 1000;
    return { q: `אג"ח עם קופון שנתי ${c}%, ערך נקוב ${money(n)}, ו-${d} ימים מהקופון האחרון לפי 30/360. מה הריבית הצבורה בכסף?`, a: (n * c * d) / 36000, tol: 0.5, unit: "", why: `${money(n)} × ${c}% × ${d}/360 = ${f((n * c * d) / 36000)}. זה גם ההפרש הצפוי בין שווי מלוכלך לנקי.` };
  } },
  { name: "מח\"מ", make() {
    const D = R(15, 95) / 10, dy = P([-1, -0.5, 0.25, 0.5, 1, 1.5]);
    return { q: `קרן אג"ח עם מח"מ מתוקן ${D}. התשואות ${dy > 0 ? "עולות" : "יורדות"} ב-${Math.abs(dy)} נקודות אחוז. מה השינוי המשוער במחיר, באחוזים? (ירידה במינוס)`, a: -D * dy, tol: 0.02, unit: "%", why: `−${D} × ${dy} = ${f(-D * dy)}%. תשואה ומחיר זזים בכיוונים הפוכים.` };
  } },
  { name: "מח\"מ משוקלל", make() {
    const w = P([20, 30, 40, 60, 70]), a = R(20, 90) / 10, b = R(1, 40) / 10, x = (w * a + (100 - w) * b) / 100;
    return { q: `${w}% מתיק האג"ח במח"מ ${a} והיתר במח"מ ${b}. מה המח"מ של התיק?`, a: x, tol: 0.02, unit: "", why: `${w}% × ${a} + ${100 - w}% × ${b} = ${f(x)}. לא ממוצע פשוט (${f((a + b) / 2)}).` };
  } },
  { name: "אגורות", make() {
    const q = R(10, 90) * 100, p = R(800, 9000, 10);
    return { q: `${money(q)} מניות בתל אביב במחיר ${money(p)} (כפי שמצוטט בבורסה). מה השווי בשקלים?`, a: (q * p) / 100, tol: 0.5, unit: "₪", why: `המחיר באגורות: ${money(q)} × ${money(p)} ÷ 100 = ${money((q * p) / 100)}.` };
  } },
  { name: "שער חליפין", make() {
    const a = R(50, 600, 10) * 1000, r1 = R(340, 380) / 100, d = P([-3, -2, 2, 3, 5]) / 100, r2 = Math.round((r1 + d) * 100) / 100;
    return { q: `החזקה של ${money(a)} דולר. הבנק שיערך לפי ${f(r1)} והספרים לפי ${f(r2)}. מה הפער בשקלים, בנק פחות ספרים?`, a: a * (r1 - r2), tol: 1, unit: "₪", why: `${money(a)} × (${f(r1)} − ${f(r2)}) = ${money(a * (r1 - r2))}. הסיבה: תאריך שער או מקור שער שונה.` };
  } },
  { name: "TWR", make() {
    const v0 = R(5, 30) * 100000, r1 = P([-0.04, -0.02, 0.02, 0.03, 0.05]), r2 = P([-0.03, 0.01, 0.02, 0.04]), fl = P([-1, 1]) * R(1, 4) * 100000;
    const b = v0 * (1 + r1), a = b + fl, v1 = a * (1 + r2), x = ((1 + r1) * (1 + r2) - 1) * 100;
    return { q: `שווי פתיחה ${money(v0)}. לפני ${fl > 0 ? "הפקדה" : "משיכה"} של ${money(Math.abs(fl))} השווי היה ${money(b)}. שווי סיום ${money(v1)}. מה ה-TWR, באחוזים?`, a: x, tol: 0.03, unit: "%", why: `(${money(b)} ÷ ${money(v0)}) × (${money(v1)} ÷ ${money(a)}) − 1 = ${f(1 + r1, 4)} × ${f(1 + r2, 4)} − 1 = ${f(x)}%.` };
  } },
  { name: "תאריך סליקה", make() {
    let m, t, s;
    do { m = P(["il", "us", "eu"]); t = Date.UTC(2026, P([1, 2, 5, 6, 7]), R(2, 26)); s = E.settlement(m, t); } while (s.error);
    const day = (x) => new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(x);
    return { q: `עסקה ב${{ il: "תל אביב", us: "ארה\"ב", eu: "פרנקפורט" }[m]} ב${day(t)}, ${E.dmy(t)}. באיזה תאריך היא מסולקת? (בהנחה שאין חג, בפורמט יום/חודש/שנה)`, a: E.dmy(s.date), why: `T+${s.lag}: ${day(s.date)}, ${E.dmy(s.date)}. ${E.MARKETS[m].note}` };
  } },
  { name: "ספין-אוף", make() {
    const q = R(4, 40) * 100, p = R(30, 90), c = R(10, 40), k = P([2, 4, 5]), cost = q * R(20, 60), s = E.spinoff({ qty: q, cost, parent: p, child: c, ratio: 1 / k });
    return { q: `${money(q)} מניות בעלות כוללת ${money(cost)}. בספין-אוף התקבלה מניה חדשה על כל ${k}. אחרי ההפרדה: מניית האם ${p}, החדשה ${c}. כמה מהעלות עובר לחברה החדשה?`, a: s.childCost, tol: 1, unit: "", why: `שווי האם ${money(s.parentValue)}, שווי החדשה ${money(s.childValue)}. חלק החדשה ${E.pct(1 - s.share)} מהעלות: ${f(s.childCost)}.` };
  } },
];
