import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Corporate, Moves, Recon, Settle, TaxFx } from "./part1.jsx";
import { Bond, Classify, Returns } from "./part2.jsx";
import { Declare, Glossary, Message, Privacy, Review } from "./part3.jsx";
import { Rates } from "./rates.jsx";
import { QUICK } from "./quick.jsx";
import { Skill } from "./skill.jsx";
import { Gate } from "./gate.jsx";
import "./styles.css";

const NAV = [
  ["התאמה", [["recon", "החזקות", Recon], ["moves", "תנועות ומזומן", Moves], ["corporate", "פעולות תאגידיות", Corporate], ["settle", "תאריך סליקה", Settle], ["tax", "מס, מט״ח ואגורות", TaxFx]]],
  ["תשואה וסיווג", [["returns", "תשואת תיק", Returns], ["classify", "סיווג נכסים", Classify]]],
  ["אג״ח", [["rates", "שינוי בריבית", Rates], ["bond", "אג״ח ומח״מ", Bond]]],
  ["חישובים קצרים", QUICK],
  ["ביקורת AI", [["review", "בדיקת טקסט", Review], ["privacy", "סודיות", Privacy], ["skill", "סקיל להורדה", Skill]]],
  ["תקשורת", [["message", "ניסוח הודעות", Message], ["terms", "מונחים", Glossary]]],
  ["סיום", [["declare", "הצהרת שימוש", Declare]]],
];
const ALL = NAV.flatMap(([, x]) => x);
const at = () => ALL.find(([k]) => k === location.hash.slice(1)) || ALL[0];

function App() {
  const [page, set] = useState(at);
  useEffect(() => { const f = () => { set(at()); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { document.querySelector("nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); scrollTo(0, 0); }, [page]);
  const Page = page[2];
  return <>
    <nav aria-label="מחשבונים"><h1>מחשבוני תפעול השקעות</h1>
      <div className="groups">{NAV.map(([g, items]) => <div key={g}><h2>{g}</h2>{items.map(([k, t]) => <a key={k} href={"#" + k} aria-current={k === page[0] ? "page" : undefined}>{t}</a>)}</div>)}
        <button type="button" className="link out" onClick={() => { Object.keys(localStorage).filter((k) => k.startsWith("ops.") || k === "gate").forEach((k) => localStorage.removeItem(k)); location.reload(); }}>מחיקת הכול ויציאה</button></div></nav>
    <main key={page[0]}><Page /></main>
  </>;
}
const HASH = "85a3d31b907b35d299769196dbff42e5f4c67903b688572cdb3738f8486754f1";
async function open(code) {
  const t = new TextEncoder(), key = await crypto.subtle.importKey("raw", t.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: t.encode("ai-operations"), iterations: 300000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("") === HASH;
}
createRoot(document.getElementById("root")).render(<StrictMode><Gate title="מחשבוני תפעול השקעות" open={open}><App /></Gate></StrictMode>);
