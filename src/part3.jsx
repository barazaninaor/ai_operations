import { useMemo, useState } from "react";
import * as E from "./engine.js";
import { TERMS } from "./data.js";
import { Copy, Field, Head, Input, Say, Select, Tag, useForm, useSaved } from "./ui.jsx";

const ET = `מח"מ מתוקן של 6 שנים פירושו שעלייה של 1% בתשואה תוריד את המחיר בכ-0.6%.
המניה התפצלה 4:1 ולכן שווי ההחזקה גדל פי ארבעה.
עסקאות במניות אמריקאיות מסולקות ב-T+2.
דיבידנד של 8,000 דולר נחשב הפקדה ולכן הופחת מהתשואה.
קרן סל על זהב היא קרן סל, ולכן סווגה כמניות.`;
export function Review() {
  const [t, set] = useSaved("review", ET);
  const rows = useMemo(() => E.reviewText(t), [t]);
  return <>
    <Head title="ביקורת על פלט AI" onExample={() => set(ET)} onClear={() => set("")}>מפרק טקסט לטענות, מסמן כל מספר, ומציג את הכלל שמולו צריך לבדוק.</Head>
    <Field label="הטקסט לבדיקה"><textarea id="review-text" rows={8} dir="auto" value={t} onChange={(e) => set(e.target.value)} /></Field>
    <ol className="claims">{rows.map((r, i) => <li key={i}><p className="q" dir="auto">{r.s}</p>
      {r.numbers.length > 0 && <p className="nums">מספרים לאימות: <bdi dir="ltr">{r.numbers.join("  ·  ")}</bdi></p>}
      {r.checks.map((c) => <p key={c.k}><Tag t="timing">{c.k}</Tag> {c.why}</p>)}
      {!r.checks.length && !r.numbers.length && <p className="note">לא זוהתה טענה מספרית. לקרוא בכל זאת.</p>}</li>)}</ol>
    <p className="warn">הכלי מציג את הכלל הנכון ולא פוסק אם המשפט שגוי. ההשוואה היא שלך, וגם משפט בלי סימון יכול להיות שגוי.</p>
    <h3>חמש שאלות לכל טענה</h3>
    <ul><li>האם המספר מופיע במקור שקיבלתי, או שהכלי הוסיף אותו?</li><li>האם החישוב חוזר על עצמו כשאני עושה אותו לבד?</li><li>האם סדר הגודל, הסימן והיחידות הגיוניים?</li><li>לאיזה תאריך הנתון נכון?</li><li>האם המסקנה נובעת מהנתון, או רק נשמעת טוב?</li></ul>
    <Say><p>בדקתי כל משפט בנפרד מול המקור. טקסט של AI נכשל בעיקר בסדרי גודל, במידע ישן שנשמע עדכני ובניסוח בטוח מדי.</p></Say>
  </>;
}
const EP = { text: "הלקוח משה כהן, ת.ז. 123456782, חשבון 12-345-678901 בבנק הגליל, מחזיק 500 מניות Northwind בשווי 91,200 דולר. טלפון 052-1234567.", names: "משה כהן, בנק הגליל" };
export function Privacy() {
  const [v, on, set] = useForm("privacy", EP);
  const r = E.redact(v.text, v.names.split(/[,\n]/));
  return <>
    <Head title="סודיות: ניקוי לפני שליחה ל-AI" onExample={() => set(EP)} onClear={() => set({ text: "", names: "" })}>מחליף פרטים מזהים בסימונים. הכול קורה בדפדפן, ושום דבר לא נשלח.</Head>
    <Field label="הטקסט המקורי"><textarea id="privacy-text" rows={5} dir="auto" value={v.text} onChange={(e) => on("text")(e.target.value)} /></Field>
    <Input id="privacy-names" label="שמות להסתרה" hint="מופרדים בפסיק: לקוחות, חברות, בנקים. שמות לא מזוהים אוטומטית" value={v.names} onChange={on("names")} />
    <h3>הטקסט הנקי</h3><p className="out" dir="auto">{r.text}</p><div className="bar"><Copy text={r.text} /><small>הוסתרו {r.found.length} פרטים.</small></div>
    <p className="warn">לקרוא לפני שליחה. גם בלי שם, שילוב של סכום חריג, נייר נדיר ותאריך יכול לזהות לקוח.</p>
    <Say><p>לכלי AI חיצוני לא מכניסים שם, תעודת זהות, מספר חשבון או קובץ מלא של לקוח. שולחים מבנה ומספרים כלליים, או עובדים בכלי שהמשרד אישר בהסכם שמונע אימון על המידע. אם אין מדיניות כתובה, שואלים לפני ולא אחרי.</p></Say>
  </>;
}

const MSG = {
  internal: ["הודעה פנימית על פער", (v) => `נושא: פער בהתאמה, ${v.sec}, ${v.date}\n\nהיי ${v.to},\n\nבהתאמה מול ${v.bank} ל-${v.date} מצאתי פער ב-${v.sec}: ${v.gap}.\nהסיבה: ${v.cause}.\nמה עשיתי: ${v.done}.\nמה נדרש ממך: ${v.ask}, עד ${v.by}.\n\nהאסמכתאות מצורפות.\n${v.me}`],
  bank: ["Email to a bank: a break", (v) => `Subject: Position discrepancy – ${v.sec} – as of ${v.date}\n\nDear ${v.to},\n\nWhile reconciling the account as of ${v.date}, we found a discrepancy in ${v.sec}: ${v.gap}.\nOur records indicate the following cause: ${v.cause}.\n\nCould you please ${v.ask} by ${v.by}? Please attach the supporting confirmation.\n\nThank you,\n${v.me}`],
  trade: ["Email to a bank: a trade order", (v) => `Subject: Trade instruction – ${v.sec}\n\nDear ${v.to},\n\nPlease execute the following order, as approved by the client:\n\nSecurity: ${v.sec}\nInstruction: ${v.gap}\nOrder type / limit: ${v.cause}\nValidity: ${v.by}\n\nPlease confirm receipt, and send the execution confirmation once completed, including price, commission and settlement date.\n\nKind regards,\n${v.me}`],
  chase: ["Email to a bank: a reminder", (v) => `Subject: Follow-up – ${v.sec} – response needed by ${v.by}\n\nDear ${v.to},\n\nI am following up on my message regarding ${v.sec} (${v.gap}). The item is still open on our side.\n\nCould you please ${v.ask} by ${v.by}? If this is handled by another team, kindly let me know whom to contact.\n\nThank you,\n${v.me}`],
};
const HE = { to: "דנה", bank: "הבנק", sec: "Bluepeak Software", date: "30/11/2026", gap: "1,200 מניות בבנק מול 300 בספרים, בלי פער בשווי", cause: "פיצול 4:1 שלא נרשם בספרים", done: "אימתתי מול הודעת הבנק והכנתי תיקון של כמות ומחיר עלות", ask: "אישור לעדכון", by: "מחר ב-12:00", me: "נאור" };
const EN = { ...HE, to: "Sir or Madam", bank: "the bank", gap: "1,200 shares in your statement versus 300 in our records", cause: "a 4-for-1 stock split", ask: "confirm the split ratio and the ex-date", by: "2 December 2026", me: "Naor" };
const TR = { ...EN, sec: "Crestline World ETF (ISIN IE00CL000055)", gap: "Buy 250 units", cause: "Limit USD 62.00", by: "Day order" };
export function Message() {
  const [kind, setKind] = useSaved("msgkind", "internal");
  const [all, set] = useSaved("msg", {});
  const v = { ...(kind === "internal" ? HE : kind === "trade" ? TR : EN), ...all[kind] };
  const on = (k) => (x) => set({ ...all, [kind]: { ...v, [k]: x } });
  const L = { to: "אל", bank: "שם הבנק", sec: "נייר או נושא", date: "תאריך הדוח", gap: kind === "trade" ? "הוראה" : "הפער", cause: kind === "trade" ? "סוג פקודה ולימיט" : "סיבת השורש", done: "מה כבר נעשה", ask: "מה נדרש", by: kind === "trade" ? "תוקף" : "עד מתי", me: "חתימה" };
  const use = { internal: Object.keys(L), bank: ["to", "sec", "date", "gap", "cause", "ask", "by", "me"], trade: ["to", "sec", "gap", "cause", "by", "me"], chase: ["to", "sec", "gap", "ask", "by", "me"] }[kind];
  const text = MSG[kind][1](v);
  return <>
    <Head title="ניסוח הודעות" onClear={() => set({ ...all, [kind]: undefined })}>פער, סיבה, מה נעשה, מה נדרש ועד מתי. בלי הקדמות.</Head>
    <div className="grid"><Select label="סוג ההודעה" value={kind} onChange={setKind} options={Object.entries(MSG).map(([k, x]) => [k, x[0]])} />{use.map((k) => <Input key={k} id={"msg-" + k} label={L[k]} value={v[k]} onChange={on(k)} />)}</div>
    <pre className="out" dir={kind === "internal" ? "rtl" : "ltr"}>{text}</pre><div className="bar"><Copy text={text} /></div>
    <section><h3>לתיקון אנגלית: הטעויות הנפוצות</h3><div className="scroll"><table><thead><tr><th>במקום</th><th>לכתוב</th><th>למה</th></tr></thead><tbody dir="auto">{[
      ["We didn't got the money", "We have not received the funds", "זמן נכון ומשלב מקצועי"], ["Please do the needful", "Please confirm the settlement by 3 December", "בקשה מדויקת ותאריך"],
      ["informations, moneys", "information, funds", "אין צורת רבים"], ["until Thursday (כדדליין)", "by Thursday", "until הוא משך, by הוא מועד אחרון"],
      ["The dividend was payed", "The dividend was paid", "כתיב"], ["the difference is because of tax", "The difference is due to withholding tax", "מונח מדויק"],
      ["We ask you to check why you did a mistake", "Could you please review this item?", "לא להאשים"], ["Dear Mr. David", "Dear David / Dear Mr. Cohen", "Mr. עם שם משפחה"]].map((r) => <tr key={r[0]}><td dir="auto">{r[0]}</td><td dir="ltr" className="en">{r[1]}</td><td>{r[2]}</td></tr>)}</tbody></table></div></section>
  </>;
}
export function Glossary() {
  const [q, set] = useState("");
  const rows = TERMS.filter((t) => t.join(" ").toLowerCase().includes(q.toLowerCase().trim()));
  return <><Head title="מונחים">חיפוש בעברית או באנגלית.</Head><Input id="gloss" label="חיפוש" value={q} onChange={set} type="search" />
    <dl className="terms">{rows.map(([e, h, d]) => <div key={e}><dt><bdi>{e}</bdi><span>{h}</span></dt><dd>{d}</dd></div>)}</dl>{!rows.length && <p>לא נמצא מונח.</p>}</>;
}

const SITE = "אתר מחשבונים אישי שבניתי מראש בעזרת Claude";
const PRE = [
  { part: "התאמה", tool: SITE, use: "זיהוי ראשוני של פערים וסיווגם", check: "חישבתי מחדש כל פער באקסל ואימתתי כל סיבה מול התנועות" },
  { part: "תשואה", tool: SITE, use: "חישוב TWR ו-MWR", check: "סיווגתי את התזרימים בעצמי, ובדקתי את התוצאה בטבלת עזר עם נוסחאות" },
];
export function Declare() {
  const [rows, set] = useSaved("declare", PRE);
  const upd = (i, k) => (e) => set(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));
  const L = { part: "חלק במבדק", tool: "כלי", use: "לאיזו מטרה", check: "מה בדקתי אחרי הכלי" };
  const tsv = () => [Object.values(L), ...rows.map((r) => Object.keys(L).map((k) => r[k]))].map((r) => r.join("\t")).join("\n");
  return <><Head title="הצהרת שימוש ב-AI" onClear={() => set([])}>ההצהרה היא חלק מהציון. למלא תוך כדי עבודה ולא בסוף.</Head>
    <p className="warn">השורות כאן הן טיוטה. להשאיר רק מה שבאמת עשית, ולתאר בדיקה שבאמת ביצעת.</p>
    <div className="flows decl">{rows.map((r, i) => <fieldset key={i}><legend className="sr">שורה {i + 1}</legend>{Object.keys(L).map((k) => <Field key={k} label={L[k]}><textarea rows={2} value={r[k]} onChange={upd(i, k)} /></Field>)}<button type="button" className="ghost x" onClick={() => set(rows.filter((_, j) => j !== i))}>מחיקה</button></fieldset>)}</div>
    <div className="bar"><button type="button" onClick={() => set([...rows, { part: "", tool: SITE, use: "", check: "" }])}>הוספת שורה</button><Copy text={tsv}>העתקה לאקסל</Copy></div></>;
}
