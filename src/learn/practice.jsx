import { useState } from "react";
import { CLASSES, TERMS, classify } from "../data.js";
import * as E from "../engine.js";
import { Input, Select, useSaved } from "../ui.jsx";
import { DRILLS } from "./drills.js";
import { EXAMS } from "./exams.js";

export function Drills() {
  const [k, setK] = useState("all"), pick = (k) => { const d = k === "all" ? DRILLS[Math.floor(Math.random() * DRILLS.length)] : DRILLS.find((x) => x.name === k); return { ...d.make(), name: d.name }; };
  const [q, setQ] = useState(() => pick("all")), [v, setV] = useState(""), [res, setRes] = useState(null), [s, setS] = useSaved("drills", { ok: 0, n: 0 });
  const next = (kk = k) => { setQ(pick(kk)); setV(""); setRes(null); };
  const check = (e) => { e.preventDefault(); if (res !== null) return next(); if (!v.trim()) return;
    const ok = typeof q.a === "string" ? E.date(v) === E.date(q.a) : Math.abs(E.num(v) - q.a) <= q.tol; setRes(ok); setS({ ok: s.ok + ok, n: s.n + 1 }); };
  return <><h1>תרגילים קצרים</h1><p className="lead">מספרים חדשים בכל פעם. עד עכשיו {s.ok} נכונות מתוך {s.n}.</p>
    <div className="grid"><Select label="נושא" value={k} onChange={(x) => { setK(x); next(x); }} options={[["all", "מעורב"], ...DRILLS.map((d) => [d.name, d.name])]} /></div>
    <form className="drill" onSubmit={check}><h2>{q.name}</h2><p className="ask">{q.q}</p><Input id="drill" words={typeof q.a === "string"} label={"התשובה" + (q.unit ? `, ${q.unit}` : "")} value={v} onChange={setV} readOnly={res !== null} autoComplete="off" />
      <div aria-live="polite">{res !== null && <p><b className={res ? "yes" : "no"}>{res ? "נכון." : `לא. התשובה: ${typeof q.a === "string" ? q.a : E.fmt(q.a)}.`}</b> {q.why}</p>}</div>
      <button>{res === null ? "בדיקה" : "התרגיל הבא"}</button> {res === null && <button type="button" className="ghost" onClick={() => next()}>דילוג</button>}</form></>;
}
const ITEMS = [...new Map([...EXAMS.flatMap((x) => x.cls), ...["VanEck Gold Miners ETF", "Investment Grade Corporate Bond ETF", "Silver Trust", "Preferred Stock 6% Series B", "Ethereum ETF", "Reverse Convertible on Nvidia", "Infrastructure Fund II L.P.", "Nasdaq 100 UCITS ETF", "קרן כספית שקלית", "תל בונד 60", "Volkswagen International Finance 3.5% 2030"].map((n) => { const c = classify(n); return [n, c.sure === "yes" ? [c.cls] : [...new Set([c.cls, "לא ודאי"])], c.why]; })].map((c) => [c[0], c])).values()];
export function Cards() {
  const [mode, setMode] = useState("terms"), [i, setI] = useState(() => Math.floor(Math.random() * TERMS.length)), [show, setShow] = useState(null), [known, setKnown] = useSaved("cards", {});
  const list = mode === "terms" ? TERMS : ITEMS, c = list[i % list.length];
  const go = (skip) => { let j = i, t = 0; do { j = Math.floor(Math.random() * list.length); } while ((j === i || (mode === "terms" && { ...known, ...skip }[list[j][0]])) && ++t < 200); setI(j); setShow(null); };
  return <><h1>כרטיסים</h1><p className="lead">מונחים באנגלית וסיווג נכסים. מונחים שסימנת כידועים לא חוזרים ({Object.values(known).filter(Boolean).length} מתוך {TERMS.length}).</p>
    <div className="seg" role="group" aria-label="סוג כרטיס"><button aria-pressed={mode === "terms"} onClick={() => { setMode("terms"); setShow(null); }}>מונחים</button><button aria-pressed={mode === "cls"} onClick={() => { setMode("cls"); setShow(null); }}>סיווג נכסים</button></div>
    <div className="card" aria-live="polite"><h2 dir="auto">{c[0]}</h2>
      {mode === "terms" ? (show ? <><p><b>{c[1]}</b></p><p>{c[2]}</p><div className="bar"><button onClick={() => { setKnown({ ...known, [c[0]]: true }); go({ [c[0]]: true }); }}>ידעתי</button><button className="ghost" onClick={() => go()}>עוד פעם</button></div></> : <button onClick={() => setShow("x")}>הצגת התשובה</button>)
        : <><div className="bar">{CLASSES.map((k) => <button key={k} className="ghost" disabled={!!show} onClick={() => setShow(k)}>{k}</button>)}</div>{show && <><p><b className={c[1].includes(show) ? "yes" : "no"}>{c[1].includes(show) ? "נכון" : "לא נכון"}: {c[1].join(" או ")}.</b> {c[2]}</p><button onClick={() => go()}>הבא</button></>}</>}</div>
    {mode === "terms" && <button className="ghost" onClick={() => setKnown({})}>איפוס המונחים הידועים</button>}</>;
}
