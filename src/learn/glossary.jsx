import { useState } from "react";
import { TERMS } from "../data.js";
import { COLUMNS, EXTRA_TERMS, GROUPS, MOVES } from "./glossary.js";
import { Extra, Input } from "../ui.jsx";

const say = (t) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "en-US"; u.rate = 0.85; speechSynthesis.speak(u); };
const has = (row, q) => row.join(" ").toLowerCase().includes(q.trim().toLowerCase());
const En = ({ children }) => <bdi dir="ltr" lang="en">{children}</bdi>;

function Term({ row: [en, plain, line, he, art], hide }) {
  const [open, set] = useState(false), t = TERMS.find((x) => x[0] === en), on = !hide || open;
  return <article className="term"><h3><En>{en}</En>{on && <>: {t[1]}</>}{EXTRA_TERMS.includes(en) && <> <Extra /></>}</h3>
    {on && <p>{plain}</p>}
    <blockquote dir="ltr" lang="en">{line}</blockquote>
    {on ? <p><b>בעברית:</b> {he}</p> : <button className="ghost" onClick={() => set(true)}>הצגת ההסבר</button>}
    <p className="links">{"speechSynthesis" in window && <button className="link" aria-label={"השמעת " + en} onClick={() => say(en.replace(/ \(.*/, ""))}>השמעה</button>}{on && art && <a href={"#study/" + art}>למאמר המלא</a>}</p></article>;
}
const Tb = ({ head, rows, hide }) => <div className="scroll"><table className="wrap"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <Row key={r[0]} r={r} hide={hide} />)}</tbody></table></div>;
function Row({ r, hide }) {
  const [open, set] = useState(false);
  return <tr><td><b><En>{r[0]}</En></b></td>{hide && !open ? <td colSpan={r.length - 1}><button className="link" onClick={() => set(true)}>הצגה</button></td> : r.slice(1).map((c) => <td key={c}>{c}</td>)}</tr>;
}
export function Glossary() {
  const [q, set] = useState(""), [hide, setHide] = useState(false), k = hide ? "h" : "s";
  const groups = GROUPS.map(([g, l]) => [g, l.filter((r) => has([...r, TERMS.find((x) => x[0] === r[0])[1]], q))]).filter(([, l]) => l.length);
  const cols = COLUMNS.filter((r) => has(r, q)), moves = MOVES.filter((r) => has(r, q));
  return <><h1>מושגים</h1><p className="lead">המונחים וכותרות העמודות בדוחות הם באנגלית. לכל מונח יש הסבר פשוט, ושורה כמו שהיא נראית במסמך של בנק. אחרי הקריאה אפשר לעבור ל<a href="#exams/terms">מבדק מושגים</a>.</p>
    <div className="grid"><Input label="חיפוש בעברית או באנגלית" type="search" value={q} onChange={set} /></div>
    <div className="seg" role="group" aria-label="תצוגה"><button aria-pressed={!hide} onClick={() => setHide(false)}>עם הסברים</button><button aria-pressed={hide} onClick={() => setHide(true)}>לתרגל: להסתיר את העברית</button></div>
    {hide && <p>קרא את האנגלית, אמור בקול מה זה אומר, ורק אז פתח.</p>}
    {groups.map(([g, l]) => <section key={g}><h2>{g}</h2><div className="fit">{l.map((r) => <Term key={k + r[0]} row={r} hide={hide} />)}</div></section>)}
    {cols.length > 0 && <section><h2>כותרות עמודות בדוח הבנק</h2><Tb key={k} head={["באנגלית", "בעברית", "מה זה אומר"]} rows={cols} hide={hide} /></section>}
    {moves.length > 0 && <section><h2>תיאורי תנועות בחשבון</h2><Tb key={k} head={["באנגלית", "בעברית", "מזומן"]} rows={moves} hide={hide} /></section>}
    <div aria-live="polite">{!groups.length && !cols.length && !moves.length && <p>לא נמצא מונח כזה. אפשר לנסות מילה אחת בלבד.</p>}</div>
    <p className="next"><a href="#exams/terms">למבדק מושגים</a></p></>;
}
