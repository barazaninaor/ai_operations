import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Corporate, Moves, Recon, Settle, TaxFx } from "./part1.jsx";
import { Bond, Classify, Returns } from "./part2.jsx";
import { Declare, Message, Privacy, Review } from "./part3.jsx";
import { Rates } from "./rates.jsx";
import { BOND_PAGES, BondIndex, QUICK } from "./quick.jsx";
import { Skill } from "./skill.jsx";
import { Study } from "./learn/articles.jsx";
import { Topics } from "./learn/topics.jsx";
import { Glossary } from "./learn/glossary.jsx";
import { Exams } from "./learn/exam.jsx";
import { Cards, Drills } from "./learn/practice.jsx";
import { Gate } from "./gate.jsx";
import "./styles.css";

const NAME = "תפעול השקעות";
const LEARN = [["study", "חומר הלימוד", Study], ["topics", "תקציר הנושאים", Topics], ["terms", "מושגים", Glossary], ["exams", "מבדקים", Exams], ["drills", "תרגילים", Drills], ["cards", "כרטיסים", Cards]];
const CALC = [
  ["התאמה", [["recon", "החזקות", Recon], ["moves", "תנועות ומזומן", Moves], ["settle", "תאריך סליקה", Settle], QUICK["q-cash"]]],
  ["מניות, מס ומט״ח", [["corporate", "פעולות תאגידיות", Corporate], ["tax", "מס, מט״ח ואגורות", TaxFx], QUICK["q-shares"], QUICK["q-tax"], QUICK["q-fx"]]],
  ["אג״ח", [["bonds", "כל החישובים", BondIndex], ...BOND_PAGES, ["rates", "שינוי בריבית", Rates], ["bond", "אג״ח מלאה", Bond]]],
  ["תשואה וסיווג", [["returns", "תשואה עם תנועות", Returns], QUICK["q-returns"], ["classify", "סיווג נכסים", Classify]]],
  ["שווי וקרנות", [QUICK["q-value"], QUICK["q-funds"]]],
  ["AI ותקשורת", [["review", "בדיקת טקסט", Review], ["privacy", "סודיות", Privacy], ["skill", "סקיל להורדה", Skill], ["message", "ניסוח הודעות", Message], ["declare", "הצהרת שימוש", Declare]]],
];
function Home() {
  const Box = ([t, items]) => <section key={t}><h2>{t}</h2><ul>{items.map(([k, x]) => <li key={k}><a href={"#" + k}>{x}</a></li>)}</ul></section>;
  return <div className="home"><h1>{NAME}</h1><p className="lead">חומר לימוד מאפס, מושגים ותרגול, ולצידם מחשבונים שמראים כל שלב בדרך לתשובה.</p>
    <div className="bar"><a className="btn" href="#study">לחומר הלימוד</a><a className="btn plain" href="#recon">למחשבונים</a></div>
    <div className="boxes">{[["לימוד ותרגול", LEARN], ...CALC].map(Box)}</div></div>;
}
const HOME = ["", NAME, Home], ALL = [HOME, ...LEARN, ...CALC.flatMap(([, x]) => x)];
// Addresses of pages that were split into smaller ones
const OLD = { "q-bonds": "bonds", "q-accrued": "bonds", "q-events": "q-shares" };
const at = () => { const k = location.hash.slice(1).split("/")[0]; return ALL.find((x) => x[0] === (OLD[k] ?? k)) || HOME; };
const leave = () => { if (!confirm("למחוק את כל הנתונים והתשובות שנשמרו באתר, ולצאת?")) return; Object.keys(localStorage).filter((k) => k.startsWith("ops.") || k === "gate").forEach((k) => localStorage.removeItem(k)); location.reload(); };

function App() {
  const [page, set] = useState(at), [open, setOpen] = useState(false);
  useEffect(() => { const f = () => { set(at()); setOpen(false); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { scrollTo(0, 0); }, [page]);
  const Page = page[2], area = CALC.find(([, x]) => x.includes(page)), cur = (on) => (on ? "page" : undefined);
  return <>
    <nav className="navbar" aria-label="ראשי">
      <a className="brand" href="#"><img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" />{NAME}</a>
      <button type="button" className="toggle" aria-expanded={open} aria-label="תפריט" onClick={() => setOpen(!open)}><i /><i /><i /></button>
      <div className={"groups" + (open ? " open" : "")} onClick={(e) => e.target.closest("a") && setOpen(false)}>
        <div role="group" aria-label="לימוד"><span>לימוד</span><div>{LEARN.map((x) => <a key={x[0]} href={"#" + x[0]} aria-current={cur(x === page)}>{x[1]}</a>)}</div></div>
        <div role="group" aria-label="מחשבונים"><span>מחשבונים</span><div>{CALC.map(([t, x]) => <a key={t} href={"#" + x[0][0]} aria-current={cur(area?.[0] === t)}>{t}</a>)}</div></div>
      </div></nav>
    <main key={page[0]}>{area && <div className="chips" role="navigation" aria-label={area[0]}>{area[1].map((x) => <a key={x[0]} href={"#" + x[0]} aria-current={cur(x === page)}>{x[1]}</a>)}</div>}<Page /></main>
    <footer><b>{NAME}</b><button type="button" className="link" onClick={leave}>מחיקת הכול ויציאה</button></footer>
  </>;
}
const HASH = "85a3d31b907b35d299769196dbff42e5f4c67903b688572cdb3738f8486754f1";
async function open(code) {
  const t = new TextEncoder(), key = await crypto.subtle.importKey("raw", t.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: t.encode("ai-operations"), iterations: 300000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("") === HASH;
}
createRoot(document.getElementById("root")).render(<StrictMode><Gate title={NAME} open={open}><App /></Gate></StrictMode>);
