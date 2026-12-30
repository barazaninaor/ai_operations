import { useEffect, useMemo, useState } from "react";
import * as E from "../engine.js";
import { cell } from "../clean.js";
import { CLASSES } from "../data.js";
import { EXAMS, reconText, table } from "./exams.js";
import { Enrichment, Quiz, Topics } from "./quiz.jsx";
import { EXTRA, QUIZZES } from "./quizzes.js";
import { Copy, Field, Input, KIND, Tag, useSaved } from "../ui.jsx";

const f = E.fmt, TYPES = ["ok", "timing", "conv", "real"];
export const LIMIT = 80 * 60000;
function solve(r) {
  return E.returns({ t0: E.date(r.d0), v0: r.v0, t1: E.date(r.d1), v1: r.v1, flows: r.flows.filter((x) => x[4]).map((x) => ({ t: E.date(x[0]), amount: x[2], before: x[3] ?? NaN })) });
}
export function score(x, a) {
  const R = solve(x.ret), n = x.rows.length, hit = (o, k) => (o?.[k] ? 1 : 0), near = (v, t, tol) => Math.abs(E.num(v ?? "") - t * 100) <= tol;
  const ratio = (list, fn) => list.reduce((s, y, i) => s + (fn(y, i) ? 1 : 0), 0) / list.length;
  const tol = R.exact ? 0.05 : 0.15;
  const self = (key, list) => list.reduce((s, _, i) => s + hit(a[key], i), 0) / list.length;
  const parts = {
    recon: 24 * ratio(x.rows, (r, i) => a.type?.[i] === r.key[0]) + 16 * (x.rows.reduce((s, _, i) => s + hit(a.rootOk, i), 0) / n),
    ret: 8 * ratio(x.ret.flows, (r, i) => a.ext?.[i] === (r[4] ? "ext" : "int")) + (near(a.twr, R.twr, tol) ? 6 : 0) + (near(a.mwr, R.mwr, 0.15) ? 4 : 0),
    cls: 12 * ratio(x.cls, (c, i) => c[1].includes(a.cls?.[i])),
    ai: 12 * ratio(x.ai, (c, i) => a.ai?.[i] === (c[1] ? "bad" : "good")) + 6 * self("privOk", x.privacy[2]),
    msg: 6 * self("msgOk", x.msg[2]) + 6 * self("engOk", x.eng[2]),
  };
  return { ...parts, total: Object.values(parts).reduce((s, v) => s + v, 0), R };
}
const PARTS = [["recon", "התאמה", 40], ["ret", "תשואה", 18], ["cls", "סיווג", 12], ["ai", "ביקורת AI", 18], ["msg", "תקשורת", 12]];

function Clock({ start, stop }) {
  const [now, set] = useState(Date.now());
  useEffect(() => { if (stop) return; const i = setInterval(() => set(Date.now()), 1000); return () => clearInterval(i); }, [stop]);
  const left = LIMIT - ((stop || now) - start), s = Math.abs(Math.trunc(left / 1000));
  return <strong className={"clock" + (left < 0 ? " over" : "")} dir="ltr" role="timer">{left < 0 ? "+" : ""}{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</strong>;
}
const Table = ({ rows }) => (<div className="scroll"><table className="data" dir="ltr"><thead><tr>{["Security", "ISIN", "Quantity", "Price", "Ccy", "Value"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}><td dir="auto">{r[0]}</td><td>{r[1] || "–"}</td><td className="n">{f(r[2], 0)}</td><td className="n">{f(r[3])}</td><td>{r[4]}</td><td className="n">{f(r[5])}</td></tr>)}</tbody></table></div>);
const Open = ({ a, put, done, k, item, dir }) => (<div className="open">
  <Field label={item[0]}><textarea rows={6} dir={dir || "auto"} value={a[k] || ""} readOnly={done} onChange={(e) => put(k, null, e.target.value)} /></Field>
  {done && <div className="key"><h4>תשובה לדוגמה</h4><p className="pre" dir={dir || "auto"}>{item[1]}</p><h4>סמן מה הופיע אצלך</h4>
    {item[2].map((c, i) => <label className="chk" key={c}><input type="checkbox" checked={!!a[k + "Ok"]?.[i]} onChange={(e) => put(k + "Ok", i, e.target.checked)} />{c}</label>)}</div>}</div>);

function Exam({ x, back }) {
  const [a, set] = useSaved("exam." + x.id, {});
  const put = (k, i, v) => set((p) => ({ ...p, [k]: i === null ? v : { ...p[k], [i]: v } }));
  const done = !!a.stop, S = useMemo(() => score(x, a), [x, a]);
  if (!a.start) return <div className="gate"><button className="ghost" onClick={back}>חזרה למבדקים</button><h2>{x.title}</h2><p>{x.level}. תאריך הדוח: {x.date}. השעון סופר 80 דקות, ואפשר להמשיך גם אחריהן.</p>
    <ul><li>לקרוא את כל החלקים לפני שמתחילים.</li><li>לעבוד באקסל: לכל טבלה יש כפתור העתקה.</li><li>מותר להשתמש ב<a href="#recon">מחשבונים</a> ובכל כלי AI, ולרשום זאת בהצהרה בסוף.</li></ul>
    <button onClick={() => set({ start: Date.now() })}>התחלת המבדק</button></div>;
  const mark = (ok) => <span className={ok ? "yes" : "no"}>{ok ? "נכון" : "לא נכון"}</span>;
  return <div className="exam">
    <div className="top"><button className="ghost" onClick={back}>חזרה</button><b>{x.title}</b><Clock start={a.start} stop={a.stop} />
      {!done ? <button onClick={() => { put("stop", null, Date.now()); scrollTo(0, 0); }}>סיום ובדיקה</button> : <button className="ghost" onClick={() => set({})}>מבדק מחדש</button>}</div>
    {done && <section className="result"><h2><span dir="ltr">{Math.round(S.total)}</span> מתוך 100</h2><p>חלק מהניקוד הוא סימון עצמי: עבור על התשובות הפתוחות וסמן מה הופיע אצלך, והציון יתעדכן.</p>
      {PARTS.map(([k, t, m]) => <div className="meter" key={k}><span>{t}</span><i><b style={{ width: (S[k] / m) * 100 + "%" }} /></i><span dir="ltr">{Math.round(S[k])} / {m}</span></div>)}</section>}

    <section><h2>חלק 1: התאמה <small>40 נקודות</small></h2><p>חשבון לדוגמה, נכון ל-{x.date}. סווג כל שורה וכתוב את סיבת השורש.</p>
      <Copy text={reconText(x)}>העתקת כל חלק ההתאמה</Copy><small className="note"> תאריך הדוח, הבנק, הספרים והתנועות יחד, עם שמות. מתאים להדבקה בכלי AI.</small>
      <h3>דוח הבנק</h3><Table rows={x.rows.map((r) => r.bank).filter(Boolean)} /><Copy text={table(x, "bank")}>העתקת דוח הבנק</Copy>
      <h3>ספרי המשרד</h3><Table rows={x.rows.map((r) => r.book).filter(Boolean)} /><Copy text={table(x, "book")}>העתקת הספרים</Copy>
      <h3>תנועות רלוונטיות</h3><div className="scroll"><table className="data"><tbody>{x.moves.split("\n").map((l, i) => <tr key={i}>{l.split("\t").map((c, j) => i ? <td key={j} dir="auto">{c}</td> : <th key={j}>{c}</th>)}</tr>)}</tbody></table></div><Copy text={x.moves}>העתקת התנועות</Copy>
      <h3>התשובות שלך</h3>
      {x.rows.map((r, i) => { const ok = a.type?.[i] === r.key[0]; return <div className="ans" key={i}><b dir="auto">{(r.bank || r.book)[0]}</b>
        <Field label="סיווג"><select disabled={done} value={a.type?.[i] || ""} onChange={(e) => put("type", i, e.target.value)}><option value="">בחירה</option>{TYPES.map((t) => <option key={t} value={t}>{KIND[t]}</option>)}</select></Field>
        <Field label="סיבת שורש"><textarea rows={2} readOnly={done} value={a.root?.[i] || ""} onChange={(e) => put("root", i, e.target.value)} /></Field>
        {done && <div className="key"><p>{mark(ok)} <Tag t={r.key[0]} /> {r.key[1]}</p><label className="chk"><input type="checkbox" checked={!!a.rootOk?.[i]} onChange={(e) => put("rootOk", i, e.target.checked)} />סיבת השורש שלי הייתה נכונה</label></div>}</div>; })}
    </section>

    <section><h2>חלק 2: תשואה וסיווג <small>30 נקודות</small></h2>
      <p>שווי פתיחה ב-{x.ret.d0}: <bdi>{f(x.ret.v0)}</bdi> דולר. שווי סיום ב-{x.ret.d1}: <bdi>{f(x.ret.v1)}</bdi> דולר. סווג כל תנועה וחשב TWR ו-MWR לתקופה, לא שנתי.</p>
      {x.ret.flows.map((r, i) => <div className="ans flow" key={i}><span>{r[0]}</span><b>{r[1]}</b><span dir="ltr">{f(r[2], 0)}</span><small>{r[3] ? <>שווי לפני: <bdi>{f(r[3])}</bdi></> : r[4] ? "שווי ביום הזה לא ידוע" : ""}</small>
        <select aria-label={"סיווג " + r[1]} disabled={done} value={a.ext?.[i] || ""} onChange={(e) => put("ext", i, e.target.value)}><option value="">בחירה</option><option value="ext">חיצוני</option><option value="int">פנימי</option></select>
        {done && <p className="key">{mark(a.ext?.[i] === (r[4] ? "ext" : "int"))} {r[4] ? "חיצוני" : "פנימי"}: {r[5]}.</p>}</div>)}
      <Copy text={["תאריך\tתיאור\tסכום\tשווי לפני", ...x.ret.flows.map((r) => [r[0], r[1], cell(r[2]), cell(r[3])].join("\t"))].join("\n")}>העתקת התנועות</Copy>
      <div className="grid"><Input label="TWR, באחוזים" inputMode="decimal" readOnly={done} value={a.twr || ""} onChange={(v) => put("twr", null, v)} /><Input label="MWR לתקופה, באחוזים" inputMode="decimal" readOnly={done} value={a.mwr || ""} onChange={(v) => put("mwr", null, v)} /></div>
      {done && <div className="key"><p>TWR: <b dir="ltr">{E.pct(S.R.twr)}</b>. MWR לתקופה: <b dir="ltr">{E.pct(S.R.mwr)}</b> (IRR שנתי <span dir="ltr">{E.pct(S.R.irr)}</span>).</p>
        <ul>{S.R.steps.map((s, i) => <li key={i}>{E.dmy(s.from)} עד {E.dmy(s.to)}: <bdi dir="ltr">{f(s.start)} → {f(s.end)} = {E.pct(s.r)}</bdi>{s.dietz ? ", לפי Modified Dietz כי חסר שווי ביום התזרים" : ""}</li>)}</ul></div>}
      <h3>סיווג לאפיקים</h3>
      {x.cls.map((c, i) => <div className="ans cls" key={i}><b dir="auto">{c[0]}</b><select aria-label={"אפיק " + c[0]} disabled={done} value={a.cls?.[i] || ""} onChange={(e) => put("cls", i, e.target.value)}><option value="">בחירה</option>{CLASSES.map((k) => <option key={k}>{k}</option>)}</select>
        {done && <p className="key">{mark(c[1].includes(a.cls?.[i]))} {c[1].join(" או ")}. {c[2]}</p>}</div>)}
    </section>

    <section><h2>חלק 3: ביקורת על פלט AI <small>18 נקודות</small></h2><p>כלי AI כתב את המשפטים האלה. אילו מהם שגויים?</p>
      {x.ai.map((c, i) => <div className="ans cls" key={i}><span>{c[0]}</span><select aria-label={"משפט " + (i + 1)} disabled={done} value={a.ai?.[i] || ""} onChange={(e) => put("ai", i, e.target.value)}><option value="">בחירה</option><option value="good">נכון</option><option value="bad">שגוי</option></select>
        {done && <p className="key">{mark(a.ai?.[i] === (c[1] ? "bad" : "good"))} המשפט {c[1] ? "שגוי" : "נכון"}. {c[1] && c[2]}</p>}</div>)}
      <h3>שיקול דעת</h3><Open {...{ a, put, done }} k="priv" item={x.privacy} /></section>

    <section><h2>חלק 4: תקשורת <small>12 נקודות</small></h2><Open {...{ a, put, done }} k="msg" item={x.msg} />
      <h3>ערוך את המייל לאנגלית מקצועית</h3><blockquote dir="ltr">{x.eng[0]}</blockquote><Open {...{ a, put, done }} k="eng" dir="ltr" item={["הגרסה שלך", x.eng[1], x.eng[2]]} /></section>
    <section><h2>הצהרת AI</h2><Field label="באיזה חלק, באיזה כלי, לאיזו מטרה, ומה בדקת אחריו"><textarea rows={4} value={a.decl || ""} onChange={(e) => put("decl", null, e.target.value)} /></Field></section>
    {!done && <button onClick={() => { put("stop", null, Date.now()); scrollTo(0, 0); }}>סיום ובדיקה</button>}
  </div>;
}

const sub = () => { const t = location.hash.split("/")[1]; return t === "mix" || t === "terms" || QUIZZES[t] || EXTRA[t] ? t : null; };
export function Exams() {
  const [id, set] = useState(null), [topic, setTopic] = useState(sub);
  useEffect(() => { const f = () => { setTopic(sub()); set(null); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { scrollTo(0, 0); }, [id, topic]);
  if (topic) return <Quiz key={topic} id={topic} />;
  if (id) return <Exam x={EXAMS.find((e) => e.id === id)} back={() => set(null)} />;
  return <><h1>מבדקי תרגול</h1><p className="lead">קודם מבדק קצר לכל נושא, אחר כך חזרה מעורבת, ובסוף שלושה מבדקים מלאים.</p>
    <Topics />
    <section><h2>מבדקים מלאים</h2><p>התאמה, תשואה וסיווג, ביקורת AI ותקשורת, ב-80 דקות.</p>
    <div className="tiles">{EXAMS.map((x) => { let a = {}; try { a = JSON.parse(localStorage.getItem("ops.exam." + x.id)) || {}; } catch { /* no saved exam */ }
      return <button key={x.id} onClick={() => set(x.id)}><b>{x.title}</b><span>{x.level}</span><em>{a.stop ? `ציון ${Math.round(score(x, a).total)}` : a.start ? "באמצע" : "טרם התחלת"}</em></button>; })}</div>
    <p className="note">כל הניירות, הלקוחות והמחירים מומצאים.</p></section>
    <Enrichment /></>;
}
