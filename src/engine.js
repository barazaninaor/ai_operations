// All the calculations of the site. Pure functions, no React, tested in tests/.

export const DAY = 86400000;

export function num(s) {
  if (typeof s === "number") return s;
  if (s == null) return NaN;
  let t = String(s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\s,₪$€£%]/g, "").replace(/[−–]/g, "-");
  t = t.replace(/^(USD|ILS|EUR|GBP|NIS)|(USD|ILS|EUR|GBP|NIS)$/gi, "");
  if (/^\(.*\)$/.test(t)) t = "-" + t.slice(1, -1);
  if (/^[\d.]+-$/.test(t)) t = "-" + t.slice(0, -1);
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}

// Dates are kept as UTC midnights so that day counts never slip.
export function date(s) {
  if (s == null || s === "") return NaN;
  if (typeof s === "number") return s;
  const t = String(s).trim();
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  let y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) [d, mo, y] = [+m[1], +m[2], +m[3]];
  else return NaN;
  if (y < 100) y += 2000;
  const v = Date.UTC(y, mo - 1, d);
  const c = new Date(v);
  return c.getUTCMonth() === mo - 1 && c.getUTCDate() === d ? v : NaN;
}
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
export const dmy = (t) => (Number.isFinite(t) ? iso(t).split("-").reverse().join("/") : "");
export const fmt = (n, d = 2) =>
  Number.isFinite(n) ? n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "–";
export const pct = (n, d = 2) => (Number.isFinite(n) ? fmt(n * 100, d) + "%" : "–");
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-12);

// ---------- Pasted tables ----------
const HEAD = {
  id: /^(id|ref|reference|מזהה|אסמכתא|מספר תנועה)/i,
  isin: /isin|מספר נייר|מס.? ?נייר|security id/i,
  accrued: /accrued|צבורה/i,
  qty: /qty|quantity|nominal|units|shares|כמות|יחידות|ע\.?נ|ערך נקוב|par/i,
  ccy: /ccy|curr|מטבע/i,
  date: /date|תאריך/i,
  amount: /amount|סכום|credit|debit/i,
  value: /value|שווי/i,
  price: /price|שער|מחיר/i,
  name: /name|security|instrument|description|desc|details|asset|שם|נייר|תיאור|פרטים|סעיף/i,
};
export function parseTable(text) {
  const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = lines[0].includes("\t") ? /\t/ : lines[0].includes("|") ? /\|/ : lines[0].includes(";") ? /;/ : / {2,}|,(?!\d{3}(\D|$))/;
  const rows = lines.map((l) => (sep.source.includes("(") ? splitCsv(l) : l.split(sep)).map((c) => c.trim()));
  const map = {};
  rows[0].forEach((h, i) => {
    const k = Object.keys(HEAD).find((k) => !(k in map) && HEAD[k].test(h.replace(/value date/i, "date")));
    if (k) map[k] = i;
  });
  const out = rows.slice(1).map((r) => {
    const o = {};
    for (const k in map) o[k] = ["name", "isin", "ccy", "id"].includes(k) ? r[map[k]] || "" : k === "date" ? date(r[map[k]]) : num(r[map[k]]);
    return o;
  });
  out.columns = Object.keys(map);
  return out;
}
function splitCsv(l) {
  if (/ {2,}/.test(l) && !l.includes(",")) return l.trim().split(/ {2,}/);
  return (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, l.split(",").length);
}

// ---------- Reconciliation of holdings ----------
const words = (s) => (s || "").toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 1);
function similar(a, b) {
  const x = new Set(words(a)), y = new Set(words(b));
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size);
}
const isCash = (r) => /cash|מזומן|יתרת|עו.?ש|current account/i.test(r.name || "") && !/fund|etf|קרן/i.test(r.name || "");
const isAgorot = (c) => /^(ila|ilx|אג|agorot|gbx|gbp?enc|pence)/i.test((c || "").trim());
const isBond = (r) => /bond|note\b|t-?bill|treasury|אג.?ח|\d(\.\d+)?%/i.test(r.name || "") && !/etf|fund|קרן|structured/i.test(r.name || "");
export function valueOf(r) {
  if (Number.isFinite(r.value)) return r.value;
  if (isCash(r) && Number.isFinite(r.qty)) return r.qty * (Number.isFinite(r.price) ? r.price : 1);
  return (r.qty * r.price) / (isAgorot(r.ccy) || isBond(r) ? 100 : 1);
}
const FRACTIONS = [[3, 2], [4, 3], [5, 4], [5, 2], [5, 3]];
export function splitRatio(r) {
  const x = r >= 1 ? r : 1 / r;
  if (x < 1.2) return null;
  const n = Math.round(x);
  let f = n >= 2 && n <= 200 && near(x, n, 0.0005) ? [n, 1] : FRACTIONS.find(([a, b]) => near(x, a / b, 0.0005));
  if (!f) return null;
  return r >= 1 ? f : [f[1], f[0]];
}
export function reconcile(bank, books, tol = 0.0005) {
  const left = books.map((b) => b), pairs = [];
  const take = (a, i, how) => pairs.push({ bank: a, book: left.splice(i, 1)[0], how });
  let rest = [];
  for (const a of bank) {
    const i = a.isin ? left.findIndex((b) => b.isin && b.isin.trim().toUpperCase() === a.isin.trim().toUpperCase()) : -1;
    i >= 0 ? take(a, i, "isin") : rest.push(a);
  }
  const rest2 = [];
  for (const a of rest) {
    let best = -1, s = 0.59;
    left.forEach((b, i) => {
      if (isCash(a) !== isCash(b)) return;
      if (isCash(a) && a.ccy && b.ccy && a.ccy !== b.ccy) return;
      const v = similar(a.name, b.name);
      if (v > s) (s = v), (best = i);
    });
    best >= 0 ? take(a, best, "name") : rest2.push(a);
  }
  const rows = pairs.map((p) => ({ ...p, ...diagnose(p, tol) }));
  for (const a of rest2) rows.push({ bank: a, book: null, ...missing(a, "bank") });
  for (const b of left) rows.push({ bank: null, book: b, ...missing(b, "book") });
  return rows;
}
function missing(r, side) {
  const v = valueOf(r), s = side === "bank" ? 1 : -1;
  return {
    dq: s * (r.qty || 0), dv: s * v, type: "check", sure: "low",
    cause: side === "bank"
      ? "הנייר מופיע רק בבנק. ייתכן שקנייה לא נרשמה בספרים, שנייר נולד מפעולה תאגידית (ספין-אוף, מיזוג), או שהוא רשום בספרים תחת ISIN אחר."
      : "הנייר מופיע רק בספרים. ייתכן שזו קנייה שטרם סולקה (עיתוי), מכירה או מיזוג שלא נרשמו בספרים, או נכס שמוחזק מחוץ לקסטודיאן הזה.",
    action: side === "bank" ? "לבדוק בתנועות הבנק מתי הנייר נכנס ומאיזו פעולה, ולחפש בספרים שם דומה." : "לבדוק את תאריך העסקה מול תאריך הסליקה, ולחפש הודעת פעולה תאגידית.",
  };
}
export function diagnose({ bank: a, book: b, how }, tol = 0.0005) {
  const va = valueOf(a), vb = valueOf(b), dq = (a.qty || 0) - (b.qty || 0), dv = va - vb;
  const R = (type, sure, cause, action) => ({ type, sure, cause, action, dq, dv });
  const sameV = near(va, vb, tol);
  if (isCash(a)) {
    if (Math.abs(dv) < 0.01) return R("ok", "high", "יתרת המזומן זהה בשני הצדדים.", "אין צורך בפעולה.");
    return R("check", "low", `פער מזומן של ${fmt(dv)}. פער מזומן הוא תוצאה של תנועות, ולכן ההסבר נמצא בתנועות ולא ביתרה: עסקה שטרם סולקה, ניכוי מס, עמלה או תנועה כפולה.`, "להדביק את התנועות של שני הצדדים בלשונית התנועות ולבדוק שסכום הפערים שם מסביר בדיוק את הסכום הזה.");
  }
  const rq = a.qty / b.qty, rp = a.price / b.price, sameQ = near(a.qty, b.qty, 1e-6), sameP = near(a.price, b.price, tol);
  const diffIsin = a.isin && b.isin && a.isin.trim().toUpperCase() !== b.isin.trim().toUpperCase();
  if (diffIsin) return R("real", "mid", `ה-ISIN שונה (${a.isin} בבנק, ${b.isin} בספרים) אף שהשם דומה. ייתכן שמדובר במחלקת יחידות אחרת של אותה קרן, או בנייר שהוחלף בפעולה תאגידית.`, "לאמת את ה-ISIN מול אישור העסקה והפקטשיט, ולתקן את הנייר בספרים.");
  if (sameQ && sameP && sameV) return R("ok", "high", "כמות, מחיר ושווי זהים.", "אין צורך בפעולה.");
  if (sameQ && (near(rp, 100, 0.002) || near(rp, 0.01, 0.002))) {
    const s = rp > 1 ? "הבנק מצטט באגורות והספרים בשקלים" : "הספרים מצטטים באגורות והבנק בשקלים";
    if (sameV) return R("conv", "high", `${s}. המחיר שונה פי 100 אבל השווי זהה, ולכן זו מוסכמת ציטוט בלבד.`, "אין פער. לציין את ההבדל ולוודא שהמערכת מחלקת ב-100.");
    return R("real", "high", `${s}, והשווי עצמו שונה פי ${fmt(Math.max(va / vb, vb / va), 0)}. הצד שבו השווי גבוה חישב כמות × אגורות בלי לחלק ב-100.`, "לתקן את יחידת הציטוט של הנייר בצד השגוי ולהפיק מחדש את השווי.");
  }
  const sp = splitRatio(rq);
  if (sp && near(rq * rp, 1, 0.02)) {
    const rev = rq < 1;
    return R("real", "high", `${rev ? "פיצול הפוך" : "פיצול"} ביחס ${sp[0]}:${sp[1]} שנרשם בבנק ולא בספרים (או להפך). הכמות השתנתה, המחיר השתנה ביחס הפוך, והשווי ${sameV ? "זהה" : "כמעט זהה"}. התאמה לפי שווי בלבד לא הייתה מגלה זאת.`, "לאמת מול הודעת הפעולה התאגידית (Ex-Date ויחס), ולעדכן בספרים כמות ומחיר עלות ליחידה. העלות הכוללת לא משתנה.");
  }
  if (sameQ && sameP) {
    if (Number.isFinite(a.accrued) && near(dv, a.accrued, 0.002)) return R("conv", "high", "הפער שווה לריבית הצבורה: הבנק כולל אותה בשווי והספרים לא.", "לקבוע מוסכמה אחת (עם או בלי ריבית צבורה) ולהציג את הצבורה בשורה נפרדת.");
    const r = va / vb;
    if (near(r, 100, 0.002) || near(r, 0.01, 0.002)) return R("real", "high", "כמות ומחיר זהים אבל השווי שונה פי 100: צד אחד לא חילק ב-100 (אגורות, או אג\"ח שמצוטטת באחוזים מהערך הנקוב).", "לתקן את מכפיל המחיר של הנייר בצד השגוי.");
    if (Math.abs(r - 1) < 0.1) return isBond(a) ? R("conv", "mid", `כמות ומחיר זהים והשווי שונה ב-${pct(r - 1)}. באג"ח ההסבר הסביר הוא ריבית צבורה שנכללת רק בצד אחד.`, "לחשב את הריבית הצבורה במחשבון האג\"ח ולוודא שהיא שווה לפער.")
      : R("real", "mid", `כמות ומחיר זהים והשווי שונה ב-${pct(r - 1)}. ההסבר הסביר הוא שער חליפין שונה: תאריך אחר או מקור אחר.`, "להשוות את השער שיושם בכל צד (שווי ÷ כמות ÷ מחיר) ולקבוע לפי איזה תאריך משערכים.");
    return R("check", "low", "כמות ומחיר זהים אבל השווי שונה מהותית.", "לבדוק את נוסחת השווי, המטבע והמכפיל בכל צד.");
  }
  if (sameQ) {
    if (isBond(a) || isBond(b)) {
      const d = a.price - b.price;
      if (Math.abs(d) < 6) return R("conv", "mid", `אותו ערך נקוב, ומחיר שונה ב-${fmt(d)} נקודות. באג"ח זה בדרך כלל מחיר מלוכלך (עם ריבית צבורה) מול מחיר נקי.`, "לחשב את הריבית הצבורה במחשבון האג\"ח. אם היא שווה להפרש, זו מוסכמה. אם לא, המחירים מתאריכים שונים.");
    }
    return R("real", "mid", `אותה כמות, ומחיר שונה ב-${pct(rp - 1)}. ההסבר הסביר הוא מחיר לא מעודכן באחד הצדדים, או תאריך או מקור מחיר שונים. אם הנייר עבר ספין-אוף, המחיר ירד והנייר החדש צריך להופיע בנפרד.`, "לאמת את מחיר הסגירה בתאריך הדוח ממקור שלישי, ולבדוק פעולות תאגידיות.");
  }
  if (sp && sameP && Math.max(...sp) === 2 && Math.min(...sp) === 1) return R("check", "mid", "הכמות כפולה במחיר זהה. ייתכן שזו רשומה כפולה, או פיצול 2:1 שבו המחיר עוד לא עודכן.", "לבדוק אם יש שתי תנועות באותו סכום ותאריך עם מזהה שונה, ולבדוק הודעת פיצול.");
  return R("timing", "mid", `פער של ${fmt(Math.abs(dq), 0)} יחידות. ${sameP ? "המחיר זהה, ולכן" : "גם המחיר שונה, אבל קודם"} כדאי לחפש עסקה בכמות הזאת סמוך לתאריך הדוח: הספרים רושמים לפי תאריך עסקה והבנק לפי סליקה.`, "לאתר את העסקה ולחשב את תאריך הסליקה. אם הסליקה אחרי תאריך הדוח, זה עיתוי. אם היא לפניו, זו עסקה שנכשלה או שלא נרשמה.");
}

// ---------- Reconciliation of cash movements ----------
export const WHT = [0.25, 0.3, 0.15, 0.1, 0.2, 0.35, 0.26375];
export function reconcileMoves(bank, books, maxDays = 5) {
  const A = bank.map((r, i) => ({ ...r, i })), B = books.map((r, i) => ({ ...r, i })), out = [];
  const days = (a, b) => (Number.isFinite(a.date) && Number.isFinite(b.date) ? Math.round(Math.abs(a.date - b.date) / DAY) : 0);
  const cc = (a, b) => !a.ccy || !b.ccy || a.ccy.toUpperCase() === b.ccy.toUpperCase();
  const pull = (test) => {
    for (let i = 0; i < A.length; i++) {
      let best = -1, bd = 1e9;
      B.forEach((b, j) => { if (cc(A[i], b) && test(A[i], b) && days(A[i], b) < bd) (best = j), (bd = days(A[i], b)); });
      if (best >= 0) { const a = A.splice(i--, 1)[0], b = B.splice(best, 1)[0]; push(a, b); }
    }
  };
  let push;
  const add = (type, sure, f) => (a, b) => { const r = f(a, b); out.push({ bank: a, book: b, diff: (a?.amount || 0) - (b?.amount || 0), type: r.type || type, sure, cause: r.cause, action: r.action }); };
  push = add("ok", "high", (a, b) => days(a, b)
    ? { type: "timing", cause: `אותו סכום בהפרש של ${days(a, b)} ימים: תאריך עסקה מול תאריך ערך.`, action: "אם תאריך הדוח נופל בין שני התאריכים, זה מסביר פער ביתרה. אחרת אין פער." }
    : { cause: "סכום ותאריך זהים.", action: "אין צורך בפעולה." });
  pull((a, b) => Math.abs(a.amount - b.amount) < 0.005 && days(a, b) <= maxDays);
  // leftovers that copy a movement on their own side
  for (const [S, all, side] of [[A, bank, "bank"], [B, books, "book"]])
    for (let i = 0; i < S.length; i++) {
      const r = S[i], twin = all.findIndex((x, k) => k !== r.i && Math.abs(x.amount - r.amount) < 0.005 && cc(x, r) && days(x, r) === 0);
      if (twin >= 0) {
        S.splice(i--, 1);
        out.push({ bank: side === "bank" ? r : null, book: side === "book" ? r : null, diff: side === "bank" ? r.amount : -r.amount, type: "real", sure: "mid",
          cause: `תנועה כפולה ${side === "bank" ? "בבנק" : "בספרים"}: אותו סכום ואותו יום מופיעים פעמיים${r.id ? ` עם מזהה שונה (${all[twin].id}, ${r.id})` : ""}, ובצד השני רק פעם אחת.`,
          action: side === "bank" ? "לבקש מהבנק אסמכתה לשתי התנועות, ואם זו כפילות לבקש ביטול." : "לאמת שאין שתי עסקאות אמיתיות, ולבטל את הרישום הכפול בספרים." });
      }
    }
  const rate = (a, b) => WHT.find((w) => near(a.amount / b.amount, 1 - w, 0.0015));
  push = add("real", "high", (a, b) => ({ cause: `הבנק זיכה נטו אחרי ניכוי מס במקור של ${fmt(rate(a, b) * 100, rate(a, b) === 0.26375 ? 3 : 0)}% והספרים רשמו ברוטו. ההפרש, ${fmt(Math.abs(a.amount - b.amount))}, הוא המס.`, action: "לרשום בספרים הכנסה ברוטו ומס במקור בשורה נפרדת, כדי שדוח המס ללקוח יהיה נכון." }));
  pull((a, b) => a.amount > 0 && b.amount > 0 && days(a, b) <= 10 && rate(a, b) !== undefined);
  push = add("real", "high", () => ({ cause: "אותו סכום בסימן הפוך: חיוב שנרשם כזיכוי או להפך.", action: "לתקן את כיוון התנועה בצד השגוי. שים לב שהפער הוא פי שניים מהסכום." }));
  pull((a, b) => Math.abs(a.amount + b.amount) < 0.005 && a.amount !== 0 && days(a, b) <= maxDays);
  push = add("real", "mid", (a, b) => ({ cause: `סכומים קרובים (הפרש ${pct(a.amount / b.amount - 1)}). ההסבר הסביר: שער חליפין מתאריך אחר, או עמלה שנוכתה מהסכום בצד אחד.`, action: "לחשב את השער המשתמע בכל צד. אם השערים זהים, לחפש עמלה בסכום ההפרש." }));
  pull((a, b) => a.amount * b.amount > 0 && days(a, b) <= maxDays && Math.abs(a.amount / b.amount - 1) < 0.04);
  for (const r of A) out.push({ bank: r, book: null, diff: r.amount, type: "check", sure: "low", cause: "התנועה מופיעה רק בבנק: עמלה, ריבית או הוראה שלא נרשמה בספרים.", action: "לאתר אסמכתה ולרשום בספרים בסיווג הנכון." });
  for (const r of B) out.push({ bank: null, book: r, diff: -r.amount, type: "timing", sure: "mid", cause: "התנועה מופיעה רק בספרים: כנראה עסקה שטרם סולקה בתאריך הדוח.", action: "לחשב את תאריך הסליקה. אם הוא אחרי תאריך הדוח זה עיתוי, ואם לפניו יש לפנות לבנק." });
  return out;
}

// ---------- Returns ----------
export const FLOW = { ext: "חיצוני", int: "פנימי", ask: "לבירור" };
const RULES = [
  [/בין.*(חשבונות|תיקים)|between.*accounts|internal transfer/i, "ask", "תלוי בהיקף המדידה: אם שני החשבונות נמדדים יחד זו תנועה פנימית, ואם מודדים רק חשבון אחד היא חיצונית."],
  [/מס.*(נדל|פרטי|שבח)|הוצאה פרטית|private expense|personal/i, "ext", "הכסף שילם הוצאה פרטית של הלקוח שאינה קשורה לתיק, ולכן דינו כמשיכה."],
  [/קריאה לכסף|capital call|קפיטל קול|distribution|חלוקה.*קרן/i, "ask", "אם הקרן הפרטית נכללת בתיק הנמדד זו תנועה פנימית: מזומן הפך להחזקה. אם היא מחוץ לתיק זו משיכה."],
  [/דיבידנד|dividend/i, "int", "הדיבידנד הוא חלק מהתשואה: הכסף נוצר בתוך התיק ולא הגיע מהלקוח."],
  [/קופון|ריבית|coupon|interest/i, "int", "ריבית וקופון הם תשואה שנוצרה בתוך התיק."],
  [/המרת|המרה|conversion|\bfx\b|מט.?ח/i, "int", "המרת מטבע מחליפה נכס בנכס בתוך התיק."],
  [/דמי (ניהול|משמרת)|עמל|fee|commission|custody/i, "int", "עמלה מקטינה את התשואה נטו. אם נדרשת תשואה ברוטו, מוסיפים אותה חזרה. זו לא משיכה של הלקוח."],
  [/מס במקור|ניכוי מס|withholding|מס רווח/i, "int", "מס על התיק מקטין את התשואה נטו ואינו משיכה."],
  [/הפקד|deposit|contribution|העברה נכנסת|העברת ניירות|in.?kind|הזרמ/i, "ext", "הלקוח הכניס נכסים לתיק. גם העברת ניירות ערך (ולא מזומן) היא תזרים חיצוני, לפי שווי השוק ביום ההעברה."],
  [/משיכ|withdraw|העברה יוצאת|העברה ללקוח|תשלום ללקוח|העברה ל(בנק|חשבון).*של הלקוח/i, "ext", "הלקוח הוציא כסף מהתיק."],
  [/קני|רכיש|מכיר|buy|sell|purchase|sale|פדיון|redemption|maturity/i, "int", "קנייה, מכירה או פדיון משנים את הרכב התיק ולא את הכסף שבתוכו."],
  [/פיצול|split|הטבה|spin/i, "int", "פעולה תאגידית לא מכניסה כסף ולא מוציאה אותו."],
];
export function classifyFlow(desc) {
  const r = RULES.find(([re]) => re.test(desc || ""));
  return r ? { type: r[1], why: r[2] } : { type: "ask", why: "התיאור לא מזוהה. המבחן: האם הלקוח החליט להכניס או להוציא כסף?" };
}

export function xirr(flows) {
  // flows: [{t, cf}] from the client's side: money in is negative, money out is positive
  if (!flows.some((f) => f.cf > 0) || !flows.some((f) => f.cf < 0)) return NaN;
  const t0 = Math.min(...flows.map((f) => f.t));
  const npv = (r) => flows.reduce((s, f) => s + f.cf / (1 + r) ** ((f.t - t0) / DAY / 365), 0);
  let lo = -0.9999, hi = 0.1;
  while (npv(lo) * npv(hi) > 0 && hi < 1e6) hi = hi * 2 + 0.1;
  if (npv(lo) * npv(hi) > 0) return NaN;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; npv(lo) * npv(m) <= 0 ? (hi = m) : (lo = m); }
  return (lo + hi) / 2;
}
export function dietz(v0, v1, t0, t1, flows) {
  const T = (t1 - t0) / DAY;
  const net = flows.reduce((s, f) => s + f.amount, 0);
  const w = flows.reduce((s, f) => s + (f.amount * (t1 - f.t)) / DAY / T, 0);
  return { r: (v1 - v0 - net) / (v0 + w), gain: v1 - v0 - net, base: v0 + w, net };
}
// flows: external only [{t, amount (+ in, − out), before (value just before the flow, may be NaN)}]
export function returns({ t0, v0, t1, v1, flows }) {
  const by = new Map();
  for (const f of [...flows].sort((a, b) => a.t - b.t)) {
    const g = by.get(f.t);
    g ? ((g.amount += f.amount), Number.isFinite(g.before) || (g.before = f.before)) : by.set(f.t, { ...f });
  }
  const F = [...by.values()], steps = [];
  let s = t0, v = v0, open = [], growth = 1, exact = true;
  const close = (t, end) => {
    const d = dietz(v, end, s, t, open);
    if (open.length) exact = false;
    growth *= 1 + d.r;
    steps.push({ from: s, to: t, start: v, end, r: d.r, dietz: open.length > 0, base: d.base });
  };
  for (const f of F) {
    if (Number.isFinite(f.before)) {
      if (f.t > s) close(f.t, f.before);
      steps.length && (steps[steps.length - 1].flow = f.amount);
      s = f.t; v = f.before + f.amount; open = [];
    } else if (f.t <= s && !open.length) v += f.amount; // on the first day: part of the opening value
    else open.push(f);
  }
  close(t1, v1);
  const twr = growth - 1, days = (t1 - t0) / DAY, md = dietz(v0, v1, t0, t1, F);
  const irr = xirr([{ t: t0, cf: -v0 }, ...F.map((f) => ({ t: f.t, cf: -f.amount })), { t: t1, cf: v1 }]);
  return { twr, exact, steps, days, dietz: md, irr, mwr: (1 + irr) ** (days / 365) - 1, twrYear: (1 + twr) ** (365 / days) - 1, naive: v1 / v0 - 1, net: md.net, gain: md.gain };
}

// ---------- Bonds ----------
function addMonths(t, n) {
  const d = new Date(t), day = d.getUTCDate(), x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), Math.min(day, last));
}
export function days360(a, b) {
  const x = new Date(a), y = new Date(b);
  let d1 = x.getUTCDate(), d2 = y.getUTCDate();
  if (d1 === 31) d1 = 30;
  if (d2 === 31 && d1 === 30) d2 = 30;
  return (y.getUTCFullYear() - x.getUTCFullYear()) * 360 + (y.getUTCMonth() - x.getUTCMonth()) * 30 + d2 - d1;
}
// coupon and yield are fractions (0.05). Prices are per 100. basis: "30/360" | "act/act" | "act/365"
export function bond({ settle, maturity, coupon, freq, basis = "30/360", ytm, clean }) {
  if (!(maturity > settle)) return null;
  const f = freq || 1, step = 12 / f, dates = [];
  let k = 0, d = maturity;
  while (d > settle) { dates.unshift(d); d = addMonths(maturity, -step * ++k); }
  const prev = d, next = dates[0], c = freq ? (coupon * 100) / f : 0;
  const passed = basis === "30/360" ? days360(prev, settle) : Math.round((settle - prev) / DAY);
  const period = basis === "30/360" ? 360 / f : Math.round((next - prev) / DAY);
  const accrued = !freq ? 0 : basis === "act/365" ? (coupon * 100 * passed) / 365 : (c * passed) / period;
  const w = 1 - passed / period;
  const flows = dates.map((t, i) => ({ t, n: i + w, cf: c + (i === dates.length - 1 ? 100 : 0) }));
  const priceAt = (y) => flows.reduce((s, x) => s + x.cf / (1 + y / f) ** x.n, 0);
  let y = ytm;
  if (!Number.isFinite(y)) {
    let lo = -0.5, hi = 2;
    const target = clean + accrued;
    if (!Number.isFinite(target)) return null;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; priceAt(m) > target ? (lo = m) : (hi = m); }
    y = (lo + hi) / 2;
  }
  const dirty = priceAt(y);
  const mac = flows.reduce((s, x) => s + ((x.n / f) * x.cf) / (1 + y / f) ** x.n, 0) / dirty;
  const mod = mac / (1 + y / f);
  const conv = flows.reduce((s, x) => s + (x.cf * x.n * (x.n + 1)) / (1 + y / f) ** (x.n + 2), 0) / dirty / f / f;
  return { prev, next, passed, period, accrued, dirty, clean: dirty - accrued, ytm: y, mac, mod, conv, dv01: mod * dirty * 0.0001, flows, shock: (dy) => ({ linear: -mod * dy, full: -mod * dy + 0.5 * conv * dy * dy, exact: priceAt(y + dy) / dirty - 1 }) };
}
export function weightedDuration(rows) {
  const V = rows.reduce((s, r) => s + r.value, 0);
  return { total: V, duration: rows.reduce((s, r) => s + (r.value / V) * r.duration, 0) };
}

// ---------- Settlement ----------
// Checked in December 2026: Tel Aviv trades Mon–Fri since 5.1.2026, a Friday trade settles on Sunday;
// US T+1 since 28.5.2024; EU, UK and Switzerland move from T+2 to T+1 on 11.10.2027.
export const EU_T1 = Date.UTC(2027, 9, 11);
export const MARKETS = {
  il: { name: "תל אביב", lag: () => 1, trade: [1, 2, 3, 4, 5], settle: [0, 1, 2, 3, 4, 5], note: "T+1. מסחר בימים שני עד שישי, ועסקה מיום שישי מסולקת ביום ראשון. יש לבדוק חגי ישראל בנפרד." },
  us: { name: "ארה\"ב וקנדה", lag: () => 1, trade: [1, 2, 3, 4, 5], settle: [1, 2, 3, 4, 5], note: "T+1 מאז 28/05/2024 (קנדה יום קודם). גם אג\"ח ממשלת ארה\"ב ב-T+1." },
  eu: { name: "אירופה, בריטניה ושווייץ", lag: (t) => (t >= EU_T1 ? 1 : 2), trade: [1, 2, 3, 4, 5], settle: [1, 2, 3, 4, 5], note: "T+2 כיום. המעבר ל-T+1 מתוכנן ל-11/10/2027." },
  t2: { name: "שוק אחר ב-T+2, או המרת מט\"ח Spot", lag: () => 2, trade: [1, 2, 3, 4, 5], settle: [1, 2, 3, 4, 5], note: "T+2 היא ברירת מחדל. את המחזור של כל שוק אחר צריך לאמת מול הברוקר." },
};
export function settlement(market, trade, holidays = []) {
  const m = MARKETS[market], hol = new Set(holidays);
  const wd = (t) => new Date(t).getUTCDay();
  if (!m.trade.includes(wd(trade)) || hol.has(trade)) return { error: "ביום הזה אין מסחר בשוק שנבחר." };
  let left = m.lag(trade), t = trade;
  while (left) { t += DAY; if (m.settle.includes(wd(t)) && !hol.has(t)) left--; }
  return { date: t, lag: m.lag(trade) };
}

// ---------- Corporate actions ----------
export const split = ({ qty, price, cost, a, b }) => ({ qty: (qty * a) / b, price: (price * b) / a, cost, unitBefore: cost / qty, unitAfter: (cost * b) / (qty * a), whole: Math.floor((qty * a) / b + 1e-9), value: qty * price });
export function rights({ qty, price, sub, a, b }) { // a new shares for every b held
  const terp = (b * price + a * sub) / (a + b);
  return { terp, right: price - terp, newShares: Math.floor((qty * a) / b), pay: Math.floor((qty * a) / b) * sub, bonus: price / terp };
}
export function spinoff({ qty, cost, parent, child, ratio }) { // ratio: child shares per parent share
  const pv = qty * parent, cq = qty * ratio, cv = cq * child, s = pv / (pv + cv);
  return { childQty: cq, parentValue: pv, childValue: cv, parentCost: cost * s, childCost: cost * (1 - s), share: s };
}
export const merger = ({ qty, cost, ratio, cash }) => ({ newQty: qty * ratio, cash: qty * cash, cost });

// ---------- Text checks ----------
export const PRIVATE = [
  ["מספר זהות", /(?<![\d.,])\d{9}(?![\d.,]*\d)/g, "[ת.ז.]"],
  ["IBAN", /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g, "[IBAN]"],
  ["אימייל", /[\w.+-]+@[\w-]+\.[\w.-]+/g, "[אימייל]"],
  ["טלפון", /(?<!\d)(?:\+972[- ]?|0)(?:5\d|[2-9]|7\d)[- ]?\d{3}[- ]?\d{4}(?!\d)/g, "[טלפון]"],
  ["מספר חשבון", /(?<!\d)\d{2,3}[-/]\d{3}[-/]\d{5,9}(?!\d)|(?<=(?:חשבון|account|a\/c)[^\d\n]{0,12})\d{5,12}/gi, "[חשבון]"],
];
export function redact(text, names = []) {
  const found = [];
  let t = String(text || "");
  names.map((n) => n.trim()).filter(Boolean).sort((a, b) => b.length - a.length).forEach((n, i) => {
    const c = t.split(n).length - 1;
    if (c) { found.push({ kind: "שם", value: n, count: c }); t = t.split(n).join(`[לקוח ${i + 1}]`); }
  });
  for (const [kind, re, to] of PRIVATE) t = t.replace(re, (m) => (found.push({ kind, value: m, count: 1 }), to));
  return { text: t, found };
}
const CLAIMS = [
  [/(מח.?מ|duration)/i, "מח\"מ", "עליית תשואה מורידה מחיר. מח\"מ מתוקן 6 ועלייה של 1% פירושם ירידה של כ-6%, לא 0.6% ולא 60%. צריך גם מקור ותאריך לכל נתון מח\"מ."],
  [/פיצול|split/i, "פיצול", "פיצול משנה כמות ומחיר, ולא שווי ולא עלות כוללת. כל טענה לרווח מפיצול שגויה."],
  [/T\s?\+\s?\d|סליקה|settle/i, "סליקה", "ארה\"ב וישראל: T+1. אירופה, בריטניה ושווייץ: T+2 עד 11/10/2027."],
  [/TWR|MWR|IRR|תשואה|return/i, "תשואה", "לבדוק מה סווג כתזרים חיצוני, ואם המספר לתקופה או שנתי. TWR מודד מנהל, MWR מודד את חוויית הלקוח. תקופה קצרה משנה לא מגלמים לשנה."],
  [/דיבידנד|dividend|קופון|coupon/i, "הכנסה", "דיבידנד וקופון הם הכנסה בתוך התיק ולא הפקדה. לבדוק ברוטו מול נטו אחרי מס במקור."],
  [/ETF|קרן סל|קרן/i, "עטיפה", "הסיווג נקבע לפי הנכס שבפנים. קרן סל על זהב היא סחורות, לא מניות."],
  [/high yield|דירוג|BB|junk/i, "דירוג", "דירוג נמוך משנה סיכון ולא אפיק: זו עדיין אג\"ח."],
  [/אגורות|agorot|ILA/i, "אגורות", "מחיר באגורות מחולק ב-100 לפני הכפלה בכמות."],
  [/בטוח|מובטח|ללא סיכון|guarantee|risk.?free|תמיד|always|never|לעולם/i, "ניסוח מוחלט", "ניסוח נחרץ דורש מסמך מקור. במוצר מובנה יש גם סיכון מנפיק."],
  [/לפי הידוע|ככל הנראה|as of my|approximately|בערך/i, "אין מקור", "אין כאן מקור. מספר בלי מקור לא נכנס לקובץ."],
];
export function reviewText(text) {
  return String(text || "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean).map((s) => ({
    s,
    numbers: (s.match(/[+-]?\d[\d,]*\.?\d*\s?%?/g) || []).map((x) => x.trim()),
    checks: CLAIMS.filter(([re]) => re.test(s)).map(([, k, why]) => ({ k, why })),
  }));
}
