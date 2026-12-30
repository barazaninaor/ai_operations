import { useMemo } from "react";
import * as E from "./engine.js";
import { cell } from "./clean.js";
import { TAX } from "./data.js";
import { Ask, Big, Box, Cell, Copy, Field, Head, Input, KIND, Say, Select, Tag, useForm } from "./ui.jsx";

const n = E.num, f = E.fmt;
const EX = {
  bank: `Security	ISIN	Quantity	Price	Currency	Market Value
Northwind Corp	US00NW000011	500	182.40	USD	91,200.00
Bluepeak Software	US00BP000027	1,200	45.10	USD	54,120.00
בנק הגליל	IL0000000333	8,000	4,215	ILA	337,200.00
Harbor 5.25% 30/07/2031	US00HB000044	200,000	101.35	USD	202,700.00
Crestline World ETF	IE00CL000055	400	62.00	USD	24,800.00
Cash USD		48,114.00	1	USD	48,114.00`,
  books: `נייר	ISIN	כמות	שער	מטבע	שווי
Northwind Corp	US00NW000011	500	182.40	USD	91,200.00
Bluepeak Software	US00BP000027	300	180.40	USD	54,120.00
בנק הגליל	IL0000000333	8,000	42.15	ILS	337,200.00
Harbor 5.25% 30/07/2031	US00HB000044	200,000	99.60	USD	199,200.00
Crestline World ETF	IE00CL000055	650	62.00	USD	40,300.00
Cash USD		32,871.50	1	USD	32,871.50`,
};
const Paste = ({ label, value, onChange, rows, id }) => (
  <Field label={label} hint={value.trim() ? `זוהו ${rows.length} שורות. עמודות: ${(rows.columns || []).map((c) => COL[c]).join(", ") || "לא זוהו, בדוק את שורת הכותרת"}` : "להעתיק מאקסל כולל שורת הכותרת ולהדביק כאן"}>
    <Box text={value}><textarea id={id} aria-label={label} rows={8} dir="ltr" spellCheck={false} wrap="off" value={value} onChange={(e) => onChange(e.target.value)} /></Box>
  </Field>
);
const COL = { id: "מזהה", isin: "ISIN", accrued: "ריבית צבורה", qty: "כמות", ccy: "מטבע", date: "תאריך", amount: "סכום", value: "שווי", price: "מחיר", name: "שם" };
const SURE = { high: "ודאות גבוהה", mid: "השערה סבירה, לאמת", low: "לא ידוע, לברר" };
const clean = (s) => String(s ?? "").replace(/[\t\n]/g, " ");

export function Recon() {
  const [v, on, set] = useForm("recon", EX);
  const bank = useMemo(() => E.parseTable(v.bank), [v.bank]), books = useMemo(() => E.parseTable(v.books), [v.books]);
  const rows = useMemo(() => E.reconcile(bank, books), [bank, books]);
  const count = (t) => rows.filter((r) => r.type === t).length;
  const tsv = () => [["נייר", "כמות בנק", "כמות ספרים", "פער כמות", "מחיר בנק", "מחיר ספרים", "פער מחיר", "שווי בנק", "שווי ספרים", "פער שווי", "סיווג", "סיבת שורש", "פעולה"],
    ...rows.map((r, i) => { const k = i + 2, a = r.bank, b = r.book, d = [a?.qty, b?.qty].every((x) => !Number.isFinite(x) || Number.isInteger(x)) ? 0 : 2; return [clean((a || b).name), cell(a?.qty, d), cell(b?.qty, d), `=B${k}-C${k}`, cell(a?.price), cell(b?.price), `=E${k}-F${k}`, a ? cell(E.valueOf(a)) : "", b ? cell(E.valueOf(b)) : "", `=H${k}-I${k}`, KIND[r.type], clean(r.cause), clean(r.action)]; })].map((r) => r.join("\t")).join("\n");
  return <>
    <Head title="התאמת החזקות" onExample={() => set(EX)} onClear={() => set({ bank: "", books: "" })}>דוח הבנק מול ספרי המשרד, באותו תאריך. כל פער מקבל סיווג, סיבת שורש ופעולה.</Head>
    <div className="two"><Paste id="recon-bank" label="דוח הבנק" value={v.bank} onChange={on("bank")} rows={bank} /><Paste id="recon-books" label="ספרי המשרד" value={v.books} onChange={on("books")} rows={books} /></div>
    {rows.length > 0 && <>
      <Big items={["real", "timing", "conv", "check", "ok"].map((t) => [KIND[t], count(t)])} />
      <div className="bar"><Copy sheet text={tsv}>העתקה לאקסל עם נוסחאות</Copy><small>להדביק בתא A1 של גיליון ריק.</small></div>
      <div className="scroll"><table><thead><tr><th>נייר</th><th>פער כמות</th><th>פער שווי</th><th>סיווג</th><th>סיבת שורש ופעולה</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td className="name">{(r.bank || r.book).name}<small>{(r.bank || r.book).isin}</small></td><Cell>{r.dq ? f(r.dq, Number.isInteger(r.dq) ? 0 : 2) : "0"}</Cell><Cell>{f(r.dv)}</Cell><td><Tag t={r.type} /><small>{SURE[r.sure]}</small></td><td className="why"><p>{r.cause}</p><p className="do">{r.action}</p></td></tr>)}</tbody></table></div>
      <p className="note">פער = בנק פחות ספרים. האתר מזהה דפוסים במספרים ואינו רואה את האסמכתה, ולכן כל סיבה היא השערה עד שבדקת מול תנועה, הודעה תאגידית או אישור עסקה.</p>
    </>}
    <Say><p>התאמתי לפי ISIN ולא לפי שם, ובדקתי שלושה דברים בנפרד: כמות, מחיר ושווי. פער בכמות בלי פער בשווי מצביע על פיצול. פער במחיר פי 100 בלי פער בשווי הוא אגורות מול שקלים. פער בכמות במחיר זהה הוא לרוב עסקה שטרם סולקה.</p><p>בסוף חזרתי למזומן וּוידאתי שהפערים בניירות ובתנועות מסבירים אותו עד הסנט האחרון.</p></Say>
  </>;
}

const EM = {
  bank: `ID	Date	Description	Amount	Currency
B-101	16/11/2026	Dividend Northwind	412.50	USD
B-102	18/11/2026	Custody fee	-120.00	USD
B-103	18/11/2026	Custody fee	-120.00	USD
B-104	24/11/2026	Sale Orion Ltd	18,240.00	USD`,
  books: `מזהה	תאריך	תיאור	סכום	מטבע
S-1	16/11/2026	דיבידנד Northwind	550.00	USD
S-2	18/11/2026	דמי משמרת	-120.00	USD
S-3	23/11/2026	מכירת Orion	18,240.00	USD
S-4	30/11/2026	קניית Crestline ETF	-15,500.00	USD`,
  target: "15,242.50",
};
export function Moves() {
  const [v, on, set] = useForm("moves", EM);
  const bank = useMemo(() => E.parseTable(v.bank), [v.bank]), books = useMemo(() => E.parseTable(v.books), [v.books]);
  const rows = useMemo(() => E.reconcileMoves(bank.filter((r) => Number.isFinite(r.amount)), books.filter((r) => Number.isFinite(r.amount))), [bank, books]);
  const per = {};
  rows.forEach((r) => { const c = (r.bank || r.book).ccy || "ללא מטבע"; per[c] = (per[c] || 0) + r.diff; });
  const ks = Object.keys(per), target = n(v.target), gap = ks.length === 1 && Number.isFinite(target) ? target - per[ks[0]] : NaN;
  const tsv = () => [["תיאור", "תאריך בנק", "תאריך ספרים", "סכום בנק", "סכום ספרים", "פער", "סיווג", "סיבת שורש"], ...rows.map((r, i) => [clean((r.bank || r.book).name), E.dmy(r.bank?.date), E.dmy(r.book?.date), cell(r.bank?.amount), cell(r.book?.amount), `=D${i + 2}-E${i + 2}`, KIND[r.type], clean(r.cause)]), ["סך הכול", "", "", `=SUM(D2:D${rows.length + 1})`, `=SUM(E2:E${rows.length + 1})`, `=SUM(F2:F${rows.length + 1})`]].map((r) => r.join("\t")).join("\n");
  return <>
    <Head title="התאמת תנועות ומזומן" onExample={() => set(EM)} onClear={() => set({ bank: "", books: "", target: "" })}>מסביר פער ביתרת המזומן דרך התנועות: עיתוי, ברוטו מול נטו, כפילות או סימן הפוך.</Head>
    <div className="two"><Paste id="moves-bank" label="תנועות הבנק" value={v.bank} onChange={on("bank")} rows={bank} /><Paste id="moves-books" label="תנועות הספרים" value={v.books} onChange={on("books")} rows={books} /></div>
    <div className="grid"><Input id="moves-target" label="פער המזומן שצריך להסביר" hint="יתרת בנק פחות יתרת ספרים" value={v.target} onChange={on("target")} inputMode="decimal" /></div>
    {rows.length > 0 && <>
      <Big items={[...ks.map((c) => [`סך הפערים, ${c}`, f(per[c])]), Number.isFinite(gap) && [Math.abs(gap) < 0.01 ? "הפער מוסבר במלואו" : "נשאר לא מוסבר", f(gap)]]} />
      <div className="bar"><Copy sheet text={tsv}>העתקה לאקסל עם נוסחאות</Copy></div>
      <div className="scroll"><table><thead><tr><th>תנועה</th><th>בנק</th><th>ספרים</th><th>פער</th><th>סיווג</th><th>סיבת שורש ופעולה</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td className="name">{(r.bank || r.book).name}<small>{[r.bank?.id, r.book?.id].filter(Boolean).join(" · ")}</small></td><Cell>{r.bank ? f(r.bank.amount) : "–"}<small>{E.dmy(r.bank?.date)}</small></Cell><Cell>{r.book ? f(r.book.amount) : "–"}<small>{E.dmy(r.book?.date)}</small></Cell><Cell>{f(r.diff)}</Cell><td><Tag t={r.type} /></td><td className="why"><p>{r.cause}</p><p className="do">{r.action}</p></td></tr>)}</tbody></table></div>
    </>}
    <Say><p>פער במזומן הוא תוצאה ולא סיבה. לכן לא תיקנתי את היתרה, אלא זיהיתי את התנועות שמסבירות אותה ובדקתי שהסכום שלהן שווה לפער.</p></Say>
  </>;
}

const CORP = { kind: "split", qty: "300", price: "180.40", cost: "42,000", a: "4", b: "1", sub: "140", child: "24", ratio: "0.25", newRatio: "0.5", cash: "12", newPrice: "90" }, SETTLE = { market: "us", trade: "2026-11-30", report: "2026-11-30", hol: "" }, TAXFX = { gross: "550", net: "412.50", rate: "25", amt: "250,000", r1: "3.62", r2: "3.58", qty: "8,000", ag: "4,215", v1: "", v2: "" };
const ASK = {
  split: "ללקוח 300 מניות במחיר 180.40, שעלו לו 42,000. קרה פיצול 4:1. מה צריך להופיע בספרים אחרי הפיצול?",
  rights: "ללקוח 300 מניות במחיר 180.40. הנפקת זכויות: מניה חדשה ב-140 על כל 4 שמחזיקים. מה המחיר הצפוי אחרי ההנפקה, וכמה כסף צריך למימוש?",
  spin: "ללקוח 300 מניות שעלו לו 42,000. החברה פיצלה חברה חדשה: רבע מניה חדשה לכל מניה. אחרי הפיצול מניית האם ב-180.40 והחדשה ב-24. איך מתחלקת העלות?",
  merger: "ללקוח 300 מניות במחיר 180.40. במיזוג מקבלים על כל מניה חצי מניה של הרוכשת, במחיר 90, ועוד 12 במזומן. מה הלקוח מקבל?",
};
const RATIO = { split: { a: "4", b: "1" }, rights: { a: "1", b: "4" } };
const same = (v, init, keys) => keys.every((k) => v[k] === init[k]);
export function Corporate() {
  const [v, on, set] = useForm("corp", CORP), base = { ...CORP, kind: v.kind, ...(RATIO[v.kind] || RATIO.split) };
  const q = n(v.qty), p = n(v.price), c = n(v.cost), a = n(v.a), b = n(v.b);
  let out = null;
  if (v.kind === "split") {
    const r = E.split({ qty: q, price: p, cost: c, a, b });
    out = <><Big items={[["כמות אחרי", f(r.qty, r.qty % 1 ? 4 : 0)], ["מחיר אחרי", f(r.price, 4)], ["שווי, לפני ואחרי", f(r.value)], ["עלות ליחידה אחרי", f(r.unitAfter, 4), `לפני: ${f(r.unitBefore, 4)}`]]} />
      <p>הכמות מוכפלת ב-{v.a}/{v.b} והמחיר מחולק באותו יחס, ולכן השווי והעלות הכוללת לא משתנים. {r.qty % 1 ? `יש שבר מניה: ${f(r.whole, 0)} מניות שלמות, והשבר משולם לרוב במזומן (Cash in Lieu).` : ""}</p></>;
  } else if (v.kind === "rights") {
    const r = E.rights({ qty: q, price: p, sub: n(v.sub), a, b });
    out = <><Big items={[["מחיר תאורטי אחרי ההנפקה", f(r.terp, 4)], ["שווי זכות למניה קיימת", f(r.right, 4)], ["מניות חדשות", f(r.newShares, 0)], ["תשלום למימוש", f(r.pay)]]} />
      <p>המחיר התאורטי הוא ממוצע משוקלל: ({v.b} × {v.price} + {v.a} × {v.sub}) ÷ ({v.a} + {v.b}). המימוש דורש כסף מהתיק והחלטת לקוח עד המועד האחרון. מי שלא מממש ולא מוכר את הזכות נשאר עם דילול.</p></>;
  } else if (v.kind === "spin") {
    const r = E.spinoff({ qty: q, cost: c, parent: p, child: n(v.child), ratio: n(v.ratio) });
    out = <><Big items={[["מניות החברה החדשה", f(r.childQty, r.childQty % 1 ? 4 : 0)], ["שווי כולל", f(r.parentValue + r.childValue)], ["עלות שנשארת בחברת האם", f(r.parentCost), E.pct(r.share)], ["עלות שעוברת לחדשה", f(r.childCost), E.pct(1 - r.share)]]} />
      <p>העלות המקורית מתחלקת לפי שווי השוק היחסי ביום הראשון למסחר. אם הספרים לא רשמו את החברה החדשה, הירידה במחיר חברת האם תיראה כהפסד. את יחס הפיצול לצורכי מס יש לקחת מהודעת החברה.</p></>;
  } else {
    const r = E.merger({ qty: q, cost: c, ratio: n(v.newRatio), cash: n(v.cash) });
    out = <><Big items={[["מניות הרוכשת", f(r.newQty, r.newQty % 1 ? 4 : 0)], ["מזומן שמתקבל", f(r.cash)], ["תמורה כוללת", f(r.newQty * n(v.newPrice) + r.cash)], ["שווי לפני, להשוואה", f(q * p)]]} />
      <p>הנייר הישן יוצא מהספרים ונכנס נייר עם ISIN חדש. המזומן נרשם כתמורה מהמיזוג ולא כהפקדת לקוח. חלק המזומן עשוי ליצור אירוע מס, ויש לבדוק זאת עם יועץ המס.</p></>;
  }
  return <>
    <Head title="פעולות תאגידיות">כמה יחידות, באיזה מחיר ובאיזו עלות צריכים להופיע בספרים אחרי הפעולה.</Head>
    <Ask onReset={same(v, base, Object.keys(CORP)) ? null : () => set(base)}>{ASK[v.kind]}</Ask>
    <div className="grid">
      <Select label="סוג הפעולה" value={v.kind} onChange={(kind) => set({ ...v, kind, ...(RATIO[kind] || RATIO.split) })} options={[["split", "פיצול או פיצול הפוך"], ["rights", "הנפקת זכויות"], ["spin", "ספין-אוף"], ["merger", "מיזוג"]]} />
      <Input label="כמות לפני" value={v.qty} onChange={on("qty")} /><Input label={v.kind === "spin" ? "מחיר חברת האם אחרי" : "מחיר לפני"} value={v.price} onChange={on("price")} />
      {v.kind !== "rights" && <Input label="עלות כוללת" value={v.cost} onChange={on("cost")} />}
      {(v.kind === "split" || v.kind === "rights") && <><Input label={v.kind === "split" ? "מניות חדשות" : "זכויות חדשות"} hint={v.kind === "split" ? "בפיצול 4:1 כותבים 4. בפיצול הפוך 1:10 כותבים 1" : "כמה מניות חדשות"} value={v.a} onChange={on("a")} /><Input label={v.kind === "split" ? "על כל מניות ישנות" : "על כל מניות קיימות"} value={v.b} onChange={on("b")} /></>}
      {v.kind === "rights" && <Input label="מחיר מימוש" value={v.sub} onChange={on("sub")} />}
      {v.kind === "spin" && <><Input label="מחיר החברה החדשה" value={v.child} onChange={on("child")} /><Input label="מניות חדשות לכל מניית אם" value={v.ratio} onChange={on("ratio")} /></>}
      {v.kind === "merger" && <><Input label="מניות רוכשת לכל מניה" value={v.newRatio} onChange={on("newRatio")} /><Input label="מזומן לכל מניה" value={v.cash} onChange={on("cash")} /><Input label="מחיר הרוכשת" value={v.newPrice} onChange={on("newPrice")} /></>}
    </div>
    {out}
    <Say><p>בפעולה תאגידית אני בודק מה נשמר ומה משתנה. בפיצול השווי והעלות נשמרים והכמות משתנה, ולכן התאמה לפי שווי בלבד תפספס אותו. תמיד מאמתים את היחס ואת ה-Ex-Date מול הודעת הבנק או החברה.</p></Say>
  </>;
}

export function Settle() {
  const [v, on, set] = useForm("settle", SETTLE);
  const t = E.date(v.trade), rep = E.date(v.report), hol = v.hol.split(/[\s,;]+/).map(E.date).filter(Number.isFinite), m = E.MARKETS[v.market];
  const r = Number.isFinite(t) ? E.settlement(v.market, t, hol) : null;
  const day = (x) => new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(x);
  const inBooks = t <= rep, inBank = r?.date <= rep;
  return <>
    <Head title="תאריך סליקה">מתי עסקה נכנסת לדוח הבנק, והאם פער בסוף חודש הוא עיתוי או תקלה.</Head>
    <Ask onReset={same(v, SETTLE, Object.keys(SETTLE)) ? null : () => set(SETTLE)}>קנייה בארה״ב ביום שני, 30/11/2026. באיזה תאריך היא מסולקת, והאם היא אמורה להופיע בדוח הבנק של אותו יום?</Ask>
    <div className="grid"><Select label="שוק" value={v.market} onChange={on("market")} options={Object.entries(E.MARKETS).map(([k, x]) => [k, x.name])} />
      <Input label="תאריך עסקה" type="date" value={v.trade} onChange={on("trade")} /><Input label="תאריך הדוח" type="date" value={v.report} onChange={on("report")} />
      <Input label="חגים בשוק" hint="למשל 26/11/2026. האתר לא יודע חגים לבד" value={v.hol} words onChange={on("hol")} /></div>
    {r?.error && <p className="warn">{r.error}</p>}
    {r?.date && <><Big items={[["תאריך סליקה", E.dmy(r.date), day(r.date)], ["מחזור", `T+${r.lag}`], ["בספרים בתאריך הדוח", inBooks ? "כן" : "לא"], ["בבנק בתאריך הדוח", inBank ? "כן" : "לא"]]} />
      <p>{!inBooks ? "העסקה אחרי תאריך הדוח, ולכן לא אמורה להופיע באף צד." : inBank ? "העסקה הייתה אמורה להסתלק עד תאריך הדוח. אם היא חסרה בבנק, זה פער אמיתי: סליקה שנכשלה או הוראה שלא בוצעה." : "העסקה נמצאת בספרים ועוד לא בבנק. זה פער עיתוי, והוא ייסגר בתאריך הסליקה."}</p></>}
    <p className="note">{m.note} נבדק בדצמבר 2026.</p>
    <Say><p>לא מספיק לומר "זה עיתוי". חישבתי את תאריך הסליקה: אם הוא אחרי תאריך הדוח, הפער ייסגר לבד. אם הוא לפני, מישהו צריך להתקשר לבנק.</p></Say>
  </>;
}

export function TaxFx() {
  const [v, on, set] = useForm("taxfx", TAXFX);
  const back = (...k) => (same(v, TAXFX, k) ? null : () => set({ ...v, ...Object.fromEntries(k.map((x) => [x, TAXFX[x]])) }));
  const g = n(v.gross), net = n(v.net), rate = n(v.rate) / 100, seen = 1 - net / g, a = n(v.amt), d = a * (n(v.r1) - n(v.r2));
  const match = TAX.find(([, x]) => Math.abs(x / 100 - seen) < 0.002);
  return <>
    <Head title="מס במקור, מט״ח ואגורות">שלושת ההפרשים הקטנים שיוצרים את רוב הפערים בסכומים.</Head>
    <section><h3>מס במקור: ברוטו מול נטו</h3>
      <Ask onReset={back("gross", "net", "rate")}>הספרים רשמו דיבידנד של 550, והבנק זיכה 412.50. המס הצפוי הוא 25%. האם זה מסביר את ההפרש?</Ask>
      <div className="grid"><Input label="ברוטו (ספרים)" value={v.gross} onChange={on("gross")} /><Input label="נטו (בנק)" value={v.net} onChange={on("net")} /><Input label="שיעור צפוי, %" value={v.rate} onChange={on("rate")} /></div>
      <Big items={[["מס שנוכה", f(g - net)], ["שיעור בפועל", E.pct(seen, 3)], ["נטו צפוי", f(g * (1 - rate))], ["הפרש מהצפוי", f(net - g * (1 - rate))]]} />
      <p>{Math.abs(net - g * (1 - rate)) < 0.02 ? "השיעור תואם לצפוי. הפער הוא מס במקור, ויש לרשום אותו בשורה נפרדת." : `השיעור בפועל שונה מהצפוי.${match ? ` הוא מתאים ל: ${match[0]}.` : ""} יש לבדוק מול הבנק טופס תושבות או עמלה שנוכתה.`}</p>
      <details><summary>שיעורים נפוצים</summary><ul>{TAX.map(([k, x]) => <li key={k}>{k}: {x}%</li>)}</ul><p className="note">לזיהוי ראשוני בלבד. השיעור הקובע מופיע באישור הדיבידנד של הבנק.</p></details></section>
    <section><h3>שער חליפין</h3>
      <Ask onReset={back("amt", "r1", "r2")}>החזקה של 250,000 דולר. הבנק חישב לפי שער 3.62 והספרים לפי 3.58. מה הפער בשקלים?</Ask>
      <div className="grid"><Input label="סכום במט״ח" value={v.amt} onChange={on("amt")} /><Input label="שער א׳ (בנק)" value={v.r1} onChange={on("r1")} /><Input label="שער ב׳ (ספרים)" value={v.r2} onChange={on("r2")} /></div>
      <Big items={[["לפי שער א׳", f(a * n(v.r1))], ["לפי שער ב׳", f(a * n(v.r2))], ["הפער", f(d)], ["הפרש בשער", E.pct(n(v.r1) / n(v.r2) - 1)]]} />
      <p>הפער נובע מהשער בלבד. השאלה היא איזה תאריך כל צד לקח: תאריך העסקה, תאריך הערך או תאריך הדוח. שווי החזקות משערכים לפי תאריך הדוח, ועסקה רושמים לפי השער שבו בוצעה.</p></section>
    <section><h3>אגורות לשקלים</h3>
      <Ask onReset={back("qty", "ag")}>8,000 מניות בתל אביב, במחיר 4,215. מה השווי בשקלים?</Ask>
      <div className="grid"><Input label="כמות" value={v.qty} onChange={on("qty")} /><Input label="מחיר באגורות" value={v.ag} onChange={on("ag")} /></div>
      <Big items={[["מחיר בשקלים", f(n(v.ag) / 100, 4)], ["שווי נכון", f((n(v.qty) * n(v.ag)) / 100)], ["שווי שגוי, בלי חלוקה", f(n(v.qty) * n(v.ag))]]} /></section>
  </>;
}
