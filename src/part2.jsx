import { useMemo } from "react";
import * as E from "./engine.js";
import { cell } from "./clean.js";
import { CLASSES, classify } from "./data.js";
import { Ask, Big, Box, Cell, Copy, Field, Head, Input, Run, Say, Select, Tag, useForm, useSaved } from "./ui.jsx";

const n = E.num, f = E.fmt, ex = (t) => { const d = new Date(t); return `=DATE(${d.getUTCFullYear()},${d.getUTCMonth() + 1},${d.getUTCDate()})`; };
const EX = {
  d0: "2026-03-31", v0: "800,000", d1: "2026-06-30", v1: "1,020,000",
  rows: [
    { d: "2026-04-10", name: "קופון מאג״ח", amount: "6,000", before: "", type: "" },
    { d: "2026-05-20", name: "הפקדת לקוח", amount: "160,000", before: "840,000", type: "" },
    { d: "2026-06-02", name: "קניית קרן סל", amount: "-90,000", before: "", type: "" },
    { d: "2026-06-15", name: "דמי ניהול", amount: "-2,000", before: "", type: "" },
  ],
};
const SIDE = { ext: "תנועה חיצונית", int: "תנועה פנימית", ask: "צריך לבחור" };
const blank = { d: "", name: "", amount: "", before: "", type: "" };
// How the MWR is found: every sum grows by one rate for as long as it was inside, and together they must reach the closing value
function HowMwr({ R, v0, v1, t1, ext }) {
  const T = R.days, L = [["שווי הפתיחה", v0, T], ...ext.map((r) => [r.name || "תנועה", r.a, Math.round((t1 - r.t) / E.DAY)])];
  const end = (r) => L.map(([, a, d]) => a * (1 + r) ** (d / T)), sum = (r) => end(r).reduce((x, y) => x + y, 0), p = (x) => (x < 0 ? `(${f(x)})` : f(x));
  const lo = Math.max(-0.99, Math.floor(R.mwr * 100) / 100), last = end(R.mwr), base = R.dietz.base;
  const say = (r) => (Math.abs(sum(r) - v1) < 0.5 ? "בדיוק" : sum(r) < v1 ? "נמוך מדי" : "גבוה מדי");
  return <section><h3>איך מחשבים את ה-MWR</h3>
    <p>מחפשים אחוז אחד לכל התקופה. כל סכום גדל לפיו רק בימים שבהם היה בתיק, וביחד הסכומים צריכים להגיע לשווי הסיום: <bdi>{f(v1)}</bdi>.</p>
    <ol className="how">
      <li>כמה זמן כל סכום היה בתיק, מתוך {T} ימים: {L.map(([k, a, d]) => `${k} (${f(a, 0)}): ${d} ימים`).join(". ")}.</li>
      <li>אין נוסחה שנותנת את האחוז ישר, ולכן מנסים אחוזים עד שהסכום מתאים:</li>
    </ol>
    <div className="scroll"><table><thead><tr><th>האחוז שמנסים</th>{L.map(([k], i) => <th key={i}>{k}, בסוף</th>)}<th>ביחד</th><th>התוצאה</th></tr></thead>
      <tbody>{[lo, lo + 0.01, R.mwr].map((r, i) => <tr key={i}><Cell>{E.pct(r)}</Cell>{end(r).map((x, j) => <Cell key={j}>{f(x)}</Cell>)}<Cell>{f(sum(r))}</Cell><td>{say(r)}</td></tr>)}</tbody></table></div>
    <ol className="how" start={3}>
      <li>החישוב של השורה האחרונה: {L.map(([k, a, d], i) => <span key={i}><br />{k}: <Run>{p(a)} × (1 + {R.mwr < 0 ? `(${E.pct(R.mwr)})` : E.pct(R.mwr)}) ^ ({d} ÷ {T}) = {p(last[i])}</Run></span>)}<br />לכן ה-MWR הוא <b dir="ltr">{E.pct(R.mwr)}</b>.</li>
      <li>באקסל: XIRR עושה את הניסיונות לבד, אבל נותן אחוז שנתי, {E.pct(R.irr)}. ממירים אותו ל-{T} ימים: <Run>(1 + {R.irr < 0 ? `(${E.pct(R.irr)})` : E.pct(R.irr)}) ^ ({T} ÷ 365) − 1 = {E.pct(R.mwr)}</Run></li>
      <li>בדיקה מהירה ביד (קירוב, Modified Dietz): הרווח חלקי הכסף הממוצע שהיה בתיק. הכסף הממוצע: <Run>{L.map(([, a, d], i) => (i ? `${p(a)} × ${d} ÷ ${T}` : f(a))).join(" + ")} = {f(base)}</Run>. התשואה: <Run>{p(R.gain)} ÷ {f(base)} = {E.pct(R.dietz.r)}</Run></li>
    </ol></section>;
}
export function Returns() {
  const [v, on, set] = useForm("flows", EX);
  const upd = (i, k) => (x) => on("rows")(v.rows.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
  const rows = v.rows.map((r) => ({ ...r, auto: E.classifyFlow(r.name), t: E.date(r.d), a: n(r.amount) })).map((r) => ({ ...r, use: r.type || r.auto.type }));
  const t0 = E.date(v.d0), t1 = E.date(v.d1), v0 = n(v.v0), v1 = n(v.v1);
  const ext = rows.filter((r) => r.use === "ext" && Number.isFinite(r.a) && r.t >= t0 && r.t <= t1);
  const lost = rows.filter((r) => r.use === "ext" && !ext.includes(r));
  const ask = rows.filter((r) => r.use === "ask" && r.name);
  const ok = t1 > t0 && v0 > 0 && Number.isFinite(v1);
  const R = ok ? E.returns({ t0, v0, t1, v1, flows: ext.map((r) => ({ t: r.t, amount: r.a, before: n(r.before) })) }) : null;
  const odd = R ? R.steps.filter((x) => Math.abs(x.r) > 0.4) : [];
  const sheet = () => {
    const L = [];
    if (R.exact) {
      const F = [...R.steps.slice(0, -1)].filter((s) => s.flow !== undefined);
      L.push(["תאריך", "שווי לפני תזרים", "תזרים חיצוני", "שווי אחרי תזרים", "תשואת תת-תקופה", "מקדם", "תזרים ל-XIRR"]);
      L.push([ex(t0), cell(v0), cell(R.steps[0].start - v0), "=B2+C2", "", "", "=-D2"]); // a flow on the first day joins the opening value
      F.forEach((s, i) => { const k = i + 3; L.push([ex(s.to), cell(s.end), cell(s.flow), `=B${k}+C${k}`, `=B${k}/D${k - 1}-1`, `=1+E${k}`, `=-C${k}`]); });
      const k = F.length + 3;
      L.push([ex(t1), cell(v1), cell(0), `=B${k}+C${k}`, `=B${k}/D${k - 1}-1`, `=1+E${k}`, `=B${k}`], [], ["TWR", `=PRODUCT(F3:F${k})-1`], ["IRR שנתי", `=XIRR(G2:G${k},A2:A${k})`], ["MWR לתקופה", `=(1+B${k + 3})^((A${k}-A2)/365)-1`]);
    } else {
      L.push(["תאריך", "תזרים חיצוני", "משקל", "תזרים משוקלל", "תזרים ל-XIRR"], [ex(t0), cell(v0), 1, "=B2*C2", "=-B2"]);
      ext.forEach((r, i) => { const k = i + 3; L.push([ex(r.t), cell(r.a), `=(A$${ext.length + 3}-A${k})/(A$${ext.length + 3}-A$2)`, `=B${k}*C${k}`, `=-B${k}`]); });
      const k = ext.length + 3;
      L.push([ex(t1), cell(v1), "", "", `=B${k}`], [], ["Modified Dietz", `=(B${k}-SUM(B2:B${k - 1}))/SUM(D2:D${k - 1})`], ["IRR שנתי", `=XIRR(E2:E${k},A2:A${k})`]);
    }
    return L.map((r) => r.join("\t")).join("\n");
  };
  return <>
    <Head title="תשואת תיק עם תנועות: TWR ו-MWR" onExample={() => set(EX)} onClear={() => set({ d0: "", v0: "", d1: "", v1: "", rows: [blank] })}>כותבים כל תנועה, והמחשבון אומר אם היא פנימית או חיצונית, ולמה. רק תנועה חיצונית, כלומר כסף שהלקוח הכניס או הוציא, משנה את החישוב.</Head>
    <Ask onReset={JSON.stringify(v) === JSON.stringify(EX) ? null : () => set(EX)}>התיק נפתח ב-31/03/2026 עם 800,000 ונסגר ב-30/06/2026 עם 1,020,000. בדרך היו קופון של 6,000, הפקדת לקוח של 160,000 (רגע לפניה התיק היה שווה 840,000), קניית קרן סל ב-90,000 ודמי ניהול של 2,000. לסווג כל תנועה, ולחשב TWR ו-MWR לתקופה.</Ask>
    <div className="grid"><Input label="תאריך פתיחה" type="date" value={v.d0} onChange={on("d0")} /><Input label="שווי פתיחה" value={v.v0} onChange={on("v0")} /><Input label="תאריך סיום" type="date" value={v.d1} onChange={on("d1")} /><Input label="שווי סיום" value={v.v1} onChange={on("v1")} /></div>
    <h3>תנועות בתקופה</h3>
    <div className="flows">{rows.map((r, i) => <fieldset key={i}><legend>תנועה {i + 1}</legend>
      <Input label="תאריך" type="date" value={r.d} onChange={upd(i, "d")} />
      <Input label="תיאור" words placeholder="למשל: הפקדת לקוח" value={r.name} onChange={upd(i, "name")} />
      <Input label="סכום (משיכה במינוס)" dir="ltr" value={r.amount} onChange={upd(i, "amount")} />
      <Input label="שווי תיק רגע לפני" dir="ltr" value={r.before} onChange={upd(i, "before")} disabled={r.use !== "ext"} placeholder={r.use === "ext" ? "אם ידוע" : "לא נדרש"} />
      <Field label="סיווג"><select value={r.type} onChange={(e) => upd(i, "type")(e.target.value)}><option value="">לפי התיאור</option><option value="ext">חיצונית</option><option value="int">פנימית</option></select></Field>
      <button type="button" className="ghost x" aria-label="מחיקת תנועה" onClick={() => on("rows")(v.rows.filter((_, j) => j !== i))}>מחיקה</button>
      {(r.name || r.type) && <p className="side"><Tag t={r.use === "ext" ? "real" : r.use === "int" ? "ok" : "check"}>{SIDE[r.use]}</Tag> {r.type && r.type !== r.auto.type ? "כך בחרת." : r.auto.why}{r.use === "ext" && !Number.isFinite(n(r.before)) && " כדי שה-TWR יהיה מדויק, צריך גם את שווי התיק רגע לפני התנועה."}</p>}
    </fieldset>)}</div>
    <button type="button" onClick={() => on("rows")([...v.rows, blank])}>+ הוספת תנועה</button>
    {ask.length > 0 && <p className="warn">{ask.length === 1 ? "תנועה אחת מסומנת" : `${ask.length} תנועות מסומנות`} "צריך לבחור" ולא נכללות בחישוב. לבחור פנימית או חיצונית: {ask.map((r) => r.name).join(", ")}.</p>}
    {lost.length > 0 && <p className="warn">התוצאה עוד לא נכונה, כי תנועה חיצונית לא נכללה בה: {lost.map((r) => `תנועה ${rows.indexOf(r) + 1}, ${r.name || "ללא שם"} (${!Number.isFinite(r.t) ? "חסר תאריך" : !Number.isFinite(r.a) ? "חסר סכום" : "התאריך מחוץ לתקופה"})`).join("; ")}.</p>}
    {odd.length > 0 && <p className="warn">כדאי לבדוק: בין {odd.map((x) => `${E.dmy(x.from)} ל-${E.dmy(x.to)} יצאה תשואה של ${E.pct(x.r)}`).join(", ובין ")}. תשואה כזאת היא כמעט תמיד סימן שחסרה תנועה, שנשארה תנועה מהדוגמה, או ש"שווי תיק רגע לפני" לא נכון.</p>}
    {R && <>
      <Big items={[["TWR לתקופה", E.pct(R.twr), lost.length + ask.length ? "חלקי: יש תנועה שלא נכללה" : R.exact ? "מדויק: יש שווי לפני כל תזרים" : "קירוב: חסר שווי לפני תזרים, ולכן שולב Modified Dietz"], ["MWR לתקופה", E.pct(R.mwr), `IRR שנתי: ${E.pct(R.irr)}`], ["Modified Dietz", E.pct(R.dietz.r)], ["רווח בכסף", f(R.gain), `תזרים חיצוני נטו: ${f(R.net)}`]]} />
      <div className="bar"><Copy sheet text={sheet}>העתקה כטבלת אקסל עם נוסחאות</Copy><small>להדביק בתא A1 של גיליון ריק.</small></div>
      <h3>הדרך לתשובה</h3>
      <div className="scroll"><table><thead><tr><th>תת-תקופה</th><th>שווי בתחילה</th><th>שווי בסוף</th><th>תשואה</th></tr></thead><tbody>{R.steps.map((s, i) => <tr key={i}><td className="name">{E.dmy(s.from)} – {E.dmy(s.to)}{s.dietz && <small>Modified Dietz, בסיס {f(s.base)}</small>}</td><Cell>{f(s.start)}</Cell><Cell>{f(s.end)}</Cell><Cell>{E.pct(s.r, 3)}</Cell></tr>)}</tbody></table></div>
      <ol className="how">
        <li>חיצוניות, נכנסות לחישוב: {ext.length ? ext.map((r) => `${r.name || "ללא שם"} (${f(r.a, 0)})`).join(", ") : "אין"}</li>
        <li>פנימיות, כבר נמצאות בשווי התיק ולא מחשבים אותן שוב: {rows.filter((r) => r.use === "int").map((r) => r.name || "ללא שם").join(", ") || "אין"}</li>
        <li>הרווח בכסף: <Run>{f(v1)} − {f(v0)} − {R.net < 0 ? `(${f(R.net)})` : f(R.net)} = {f(R.gain)}</Run></li>
        <li>TWR: מחלקים את התקופה בכל תנועה חיצונית, כמו בטבלה, וכופלים: <Run>{R.steps.map((s) => `(1 ${s.r < 0 ? "−" : "+"} ${f(Math.abs(s.r) * 100, 3)}%)`).join(" × ")} − 1 = {E.pct(R.twr, 3)}</Run></li>
        <li>MWR: <b dir="ltr">{E.pct(R.mwr)}</b>. {ext.length ? "החישוב המלא מופיע מתחת." : "לא היו תנועות חיצוניות, ולכן הוא שווה ל-TWR."}</li>
      </ol>
      {ext.length > 0 && Number.isFinite(R.mwr) && <HowMwr {...{ R, v0, v1, t1, ext }} />}
      {ext.length > 0 && <p>חלוקה פשוטה של שווי סיום בשווי פתיחה הייתה נותנת {E.pct(R.naive)}, וזו טעות: היא סופרת את התזרים של הלקוח כרווח או כהפסד.</p>}
      {ext.length > 0 && Math.abs(R.twr - R.mwr) > 0.0005 && <p>ה-MWR {R.mwr > R.twr ? "גבוה" : "נמוך"} מה-TWR, כלומר עיתוי התזרימים {R.mwr > R.twr ? "עזר ללקוח" : "פגע בלקוח"}: {R.mwr > R.twr ? "יותר" : "פחות"} כסף היה בתיק בתקופות הטובות.</p>}
      {R.days > 366 ? <p>התקופה ארוכה משנה. TWR בגילום שנתי: {E.pct(R.twrYear)}.</p> : <p className="note">התקופה אינה ארוכה משנה, ולכן ה-TWR מוצג לתקופה ולא מגולם לשנה.</p>}
    </>}
    <Say><p>בחרתי TWR כי השאלה היא איך התיק נוהל, והלקוח הוא שקובע מתי להפקיד ולמשוך. MWR עונה על שאלה אחרת: כמה הלקוח הרוויח על הכסף שלו בפועל.</p><p>קופון או דיבידנד לא סווגו כהפקדה כי הכסף נוצר בתוך התיק. אם הייתי מסווג אותם כהפקדה, הייתי מוחק תשואה אמיתית.</p></Say>
  </>;
}

const EC = `SPDR Gold Shares ETF
iShares Bitcoin Trust
Vanguard S&P 500 UCITS ETF
iShares 0-3 Month Treasury Bond ETF
HSBC USD Money Market Fund
Barclays Autocallable Note on Euro Stoxx 50
Oak Hill CLO 2025-1 Class A
Direct Lending Fund III L.P.
Siemens Financieringsmaatschappij Finance 3.25% 2031
VanEck Gold Miners ETF`;
export function Classify() {
  const [t, set] = useSaved("classify", EC);
  const rows = t.split("\n").map((s) => s.trim()).filter(Boolean).map((name) => ({ name, ...classify(name) }));
  const tsv = () => [["נייר", "אפיק", "הסבר", "מה הייתי בודק ואצל מי"], ...rows.map((r) => [r.name, r.cls + (r.sure === "policy" ? " (מזומן או אג\"ח, מדיניות בית)" : ""), r.why, r.check])].map((r) => r.map((c) => c.replace(/\t/g, " ")).join("\t")).join("\n");
  return <>
    <Head title="סיווג נכסים לאפיקים" onExample={() => set(EC)} onClear={() => set("")}>נייר בכל שורה. התשובה אומרת מה בפנים, ומה לבדוק כשלא בטוחים.</Head>
    <Field label="שמות הניירות"><Box text={t}><textarea id="classify-names" aria-label="שמות הניירות" rows={8} dir="auto" value={t} onChange={(e) => set(e.target.value)} /></Box></Field>
    <div className="bar"><Copy text={tsv}>העתקה לאקסל</Copy><small>האפיקים: {CLASSES.join(", ")}.</small></div>
    <div className="cards">{rows.map((r, i) => <article key={i}><h3 dir="auto">{r.name}</h3><p><Tag t={r.sure === "yes" ? "ok" : r.sure === "check" ? "timing" : "check"}>{r.cls}</Tag> {r.sure === "policy" ? "מזומן או אג\"ח: שאלת מדיניות" : r.sure === "check" ? "סיווג מקובל, תלוי במדיניות" : r.sure === "none" ? "לא מזוהה" : ""}</p><p>{r.why}</p><p className="do">לבדוק {r.check}</p></article>)}</div>
    <p className="note">הזיהוי הוא לפי השם בלבד. שם יכול להטעות, ולכן מאמתים לפי ISIN מול הפקטשיט.</p>
    <Say><p>שאלתי בכל שורה מה הנכס שמוחזק בפועל, לא מה העטיפה. דירוג משנה סיכון ולא אפיק. בקרן כספית כתבתי "לא ודאי" כי התשובה היא מדיניות של המשרד, וציינתי את מי הייתי שואל.</p></Say>
  </>;
}

const BOND = { settle: "2026-11-30", mat: "2031-07-30", coupon: "5.25", freq: "2", basis: "30/360", by: "clean", clean: "99.60", ytm: "5.35", face: "200,000", dy: "1" };
export function Bond() {
  const [v, on, set0] = useForm("bond", BOND);
  const b = E.bond({ settle: E.date(v.settle), maturity: E.date(v.mat), coupon: n(v.coupon) / 100, freq: +v.freq, basis: v.basis, clean: v.by === "clean" ? n(v.clean) : undefined, ytm: v.by === "ytm" ? n(v.ytm) / 100 : undefined });
  const face = n(v.face), dy = n(v.dy) / 100, s = b?.shock(dy);
  const [p, set] = useSaved("pdur", "שם\tשווי\tמח\"מ\nקרן אג\"ח ממשלתי\t400,000\t6.1\nקרן ריבית משתנה\t250,000\t0.1\nקונצרני\t350,000\t4.2");
  const rows = useMemo(() => p.split("\n").slice(1).map((l) => l.split(/\t| {2,}|;/)).map((c) => ({ name: c[0], value: n(c[1]), duration: n(c[2]) })).filter((r) => Number.isFinite(r.value) && Number.isFinite(r.duration)), [p]);
  const W = rows.length ? E.weightedDuration(rows) : null;
  return <>
    <Head title="אג״ח מלאה">ריבית צבורה, מחיר נקי ומלוכלך, תשואה לפדיון, מח״מ ורגישות לריבית.</Head>
    <Ask onReset={Object.keys(BOND).every((k) => v[k] === BOND[k]) ? null : () => set0(BOND)}>אג״ח בערך נקוב 200,000, קופון 5.25% פעמיים בשנה, לפירעון ב-30/07/2031. נקנתה לסליקה ב-30/11/2026 במחיר נקי 99.60. כמה משלמים בפועל, מה התשואה, ומה יקרה למחיר אם התשואה תעלה ב-1%?</Ask>
    <div className="grid">
      <Input label="תאריך סליקה" type="date" value={v.settle} onChange={on("settle")} /><Input label="מועד פירעון" type="date" value={v.mat} onChange={on("mat")} />
      <Input label="קופון שנתי, %" value={v.coupon} onChange={on("coupon")} />
      <Select label="תשלומים בשנה" value={v.freq} onChange={on("freq")} options={[["2", "חצי שנתי"], ["1", "שנתי"], ["4", "רבעוני"], ["0", "ללא קופון"]]} />
      <Select label="בסיס ימים" value={v.basis} onChange={on("basis")} options={[["30/360", "30/360 (קונצרני ארה״ב)"], ["act/act", "Act/Act (ממשלתי)"], ["act/365", "Act/365"]]} />
      <Select label="מה ידוע" value={v.by} onChange={on("by")} options={[["clean", "מחיר נקי"], ["ytm", "תשואה לפדיון"]]} />
      {v.by === "clean" ? <Input label="מחיר נקי, ל-100" value={v.clean} onChange={on("clean")} /> : <Input label="תשואה לפדיון, %" value={v.ytm} onChange={on("ytm")} />}
      <Input label="ערך נקוב" value={v.face} onChange={on("face")} /><Input label="שינוי בתשואה, נק׳ אחוז" value={v.dy} onChange={on("dy")} />
    </div>
    {b && Number.isFinite(b.dirty) ? <>
      <Big items={[["ריבית צבורה", f(b.accrued, 4), `${b.passed} ימים מתוך ${b.period}`], ["מחיר נקי", f(b.clean, 4)], ["מחיר מלוכלך", f(b.dirty, 4)], ["סכום לתשלום", f((b.dirty * face) / 100), `מתוכו ריבית: ${f((b.accrued * face) / 100)}`], ["תשואה לפדיון", E.pct(b.ytm, 3)], ["מח״מ Macaulay", f(b.mac, 3), "שנים"], ["מח״מ מתוקן", f(b.mod, 3)], ["קמירות", f(b.conv, 2)]]} />
      {Number.isFinite(dy) && <p>אם התשואה {dy >= 0 ? "תעלה" : "תרד"} ב-{f(Math.abs(dy) * 100)} נקודות אחוז, המחיר {s.exact < 0 ? "ירד" : "יעלה"} בכ-{E.pct(Math.abs(s.linear))} לפי המח״מ המתוקן ({f(b.mod, 2)} × {f(Math.abs(dy) * 100)}%). עם קמירות: {E.pct(Math.abs(s.full))}. בחישוב מלא: {E.pct(Math.abs(s.exact))}. על הערך הנקוב שהזנת זה {f(Math.abs((s.exact * b.dirty * face) / 100))}.</p>}
      <p>הקופון האחרון היה ב-{E.dmy(b.prev)} והבא ב-{E.dmy(b.next)}.</p>
    </> : <p className="warn">חסר נתון, או שמועד הפירעון אינו אחרי הסליקה.</p>}
    <section><h3>מח״מ משוקלל של תיק</h3><Field label="שם, שווי, מח״מ (שורת כותרת ואז נייר בכל שורה)"><Box text={p}><textarea id="pdur" aria-label="שם, שווי, מח״מ" rows={5} dir="auto" value={p} onChange={(e) => set(e.target.value)} /></Box></Field>
      {W && <><Big items={[["מח״מ התיק", f(W.duration, 3)], ["שווי", f(W.total, 0)], ["השפעה של עלייה ב-1%", `−${f(W.duration)}%`]]} /><p>כל מח״מ מוכפל במשקל הנייר בתיק: <bdi dir="ltr">{rows.map((r) => `${E.pct(r.value / W.total, 1)} × ${r.duration}`).join(" + ")}</bdi>. ליד כל מח״מ צריך לרשום מקור ותאריך נתון.</p></>}</section>
    <Say><p>מח״מ מתוקן של 6 אומר שעלייה של 1% בתשואה מורידה את המחיר בכ-6%. בריבית משתנה המח״מ קרוב לאפס, כי הקופון מתעדכן לשוק והמחיר כמעט לא צריך לזוז. נשאר סיכון האשראי.</p><p>את המח״מ של קרן זרה לקחתי מהפקטשיט של המנהל, עם תאריך. הוא ברמת הקרן ולא של מחלקת היחידות.</p></Say>
  </>;
}
